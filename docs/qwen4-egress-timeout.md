# Slow response headers in Harbor’s Docker egress sidecar

Harbor 0.28.0 routes controlled Docker egress through a GOST sidecar. When an
OpenAI-compatible endpoint takes more than 15 seconds to send HTTP response
headers, GOST can close the connection. In the Qwen 4 benchmark, GOST logged
`read response … i/o timeout`, OpenCode reported `ECONNRESET`, and LiteLLM
recorded `499 ClientDisconnected` in the affected request metadata.

The GOST `red` handler defaults `readTimeout` to 15 seconds. The HTTP sniffer
applies the deadline while reading upstream response headers and clears it
before forwarding the response body. The separate `sniffing.timeout` setting
controls initial protocol detection. [GOST handler configuration][metadata] ·
[GOST HTTP sniffer][sniffer] · [Harbor issue #3029][harbor-issue]

## Opt in for a benchmark run

From the VaadinBench root, sync the pinned environment and apply the helper
before starting new trials. Let any active batch drain first so the change is
recorded at a clear batch boundary.

```sh
uv sync --locked
.venv/bin/python scripts/harbor-gost-timeout.py apply
.venv/bin/python scripts/harbor-gost-timeout.py check
```

Continue only if `check` reports `120s`. The helper requires Harbor 0.28.0 and
checks the exact packaged config before setting `handler.metadata.readTimeout`
to `120s`. It replaces the copy in the workspace’s `.venv` atomically so a
hard-linked uv cache file keeps its original contents. Reapply after recreating
the environment. Use `UV_NO_SYNC=1` for the benchmark launch to keep the
checked environment in use.

Harbor hashes the sidecar build context. The edited config selects a new image,
which Harbor builds if needed when it starts a controlled Docker trial. Existing
containers keep the configuration baked into their image. The setting applies to
new controlled Docker trials launched from this environment. Verify it in the
new sidecar with `docker exec <sidecar-id> grep readTimeout /opt/egress-sidecar/gost.yaml`.

To restore the stock setting for future trials, let the current batch drain and
run `.venv/bin/python scripts/harbor-gost-timeout.py restore`.

## Isolated verification

A delayed-header HTTP server was tested in an internal Docker network with
Harbor’s sidecar and an IP allowlist. The test made zero model calls. The sidecar
used GOST 3.3.0 with `go-gost/x` v0.10.9.

| Test | Stock | `readTimeout: 120s` |
|---|---|---|
| Immediate response headers | HTTP 200 | HTTP 200 |
| Response headers after 18 s | Connection closed at 15.001 s | HTTP 200 at 18.002 s |
| Immediate headers and an 18 s gap between body bytes | HTTP 200, both bytes received | HTTP 200, both bytes received |
| Request to an unlisted IP | Blocked, zero hits | Blocked, zero hits |
| Response headers after 125 s | — | Connection closed at 120.002 s |

An upstream stall longer than 120 seconds can still produce a connection reset.

[metadata]: https://github.com/go-gost/x/blob/v0.10.9/handler/redirect/tcp/metadata.go#L37-L40
[sniffer]: https://github.com/go-gost/x/blob/v0.10.9/internal/util/sniffing/sniffer_http.go#L186-L216
[harbor-issue]: https://github.com/harbor-framework/harbor/issues/3029
