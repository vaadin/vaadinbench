"""Opt-in workaround for harbor-framework/harbor#3029. Run after uv sync."""

import argparse
import hashlib
import os
import stat
import tempfile
from importlib.metadata import distribution
from pathlib import Path

CONFIG = "harbor/environments/docker/harbor-docker-egress-control-sidecar/gost.yaml"
STOCK = "78c18e58efbc7c8e226cb311e2a4cf3863d5a2f3e54b3bf15a0ea4b885345290"
PATCHED = "b8c13e2751fe689e4fe809a0983fb5101b9c802f4bbcc25adc7ebca65e5e6839"
SETTING = b"        readTimeout: 120s\n"


def configure(path: Path, action: str) -> None:
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if digest not in (STOCK, PATCHED):
        raise SystemExit(f"Unrecognized GOST configuration, review {path}")
    patched = digest == PATCHED
    if action == "check":
        if not patched:
            raise SystemExit(f"Stock 15s default in {path}")
    elif patched != (action == "apply"):
        anchor = b"        sniffing: true\n"
        updated = data.replace(SETTING, b"") if patched else data.replace(anchor, anchor + SETTING)
        # uv may hard-link installed files to its cache. Replace only this entry.
        # Keep temporary files outside the hashed Docker context.
        with tempfile.NamedTemporaryFile(dir=path.parent.parent, delete=False) as tmp:
            name = Path(tmp.name)
            try:
                tmp.write(updated)
                tmp.close()
                name.chmod(stat.S_IMODE(path.stat().st_mode))
                os.replace(name, path)
            finally:
                name.unlink(missing_ok=True)
    print(f"{path} — {'120s' if action != 'restore' else 'stock default'}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["check", "apply", "restore"])
    args = parser.parse_args()
    harbor = distribution("harbor")
    if harbor.version != "0.28.0":
        raise SystemExit(f"Review upstream timeout handling for Harbor {harbor.version}")
    config = Path(harbor.locate_file(CONFIG)).resolve()
    venv = Path(__file__).resolve().parents[1] / ".venv"
    if not config.is_relative_to(venv.resolve()):
        raise SystemExit("Run with this workspace's .venv/bin/python")
    configure(config, args.action)
