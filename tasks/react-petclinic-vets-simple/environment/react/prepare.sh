#!/bin/bash
# Replace only the UI of the pinned Angular/Quarkus starter. Keep its assets,
# use cases, database, Maven build and browser tests.
set -euo pipefail
starter=$(cd "$(dirname "$0")" && pwd)
cd "${1:?checkout directory required}"
test -f frontend/angular.json
mv frontend/public public
rm -rf frontend
cp -R "$starter/frontend" frontend
mv public frontend/
sed -i '/frontend\/.angular/d' .gitignore

# The pinned project prescribes a specific frontend in its requirements and
# development guide. Keep the same guide and feature boundaries for React.
sed -i '/^- \*\*One page per use case/,/^- \*\*The form enforces/{
  /^- \*\*The form enforces/!d
}' docs/architecture/development.md
sed -i '/^- \*\*The form enforces/i\
- Route each page inside the shell in App.tsx using React Router. Keep the header and Main menu visible.\
- Use function components, hooks, fetch and plain CSS. Keep form validation in the form.
' docs/architecture/development.md
sed -i '/^- \*\*Angular conventions/,$d' docs/architecture/adr/ADR-002-*.md
sed -i -e 's/Angular SPA (standalone components, signals)/React SPA (function components, hooks)/g' \
    -e 's/22\.2 /19.2 /g' -e 's/Angular 22/React 19/g' -e 's/Angular/React/g' \
    -e 's/an React/a React/g' -e 's/An React/A React/g' \
    -e 's|frontend/src/app|frontend/src|g' -e 's/app\.ts`/App.tsx`/g' \
    -e 's/\.spec\.ts/.spec.tsx/g' -e 's/ng test/npm test/g' -e 's/localhost:4200/localhost:5173/g' \
    -e 's/`@if`/conditional rendering/g' -e 's/signals/state/g' \
    -e 's/routerLink/NavLink/g' -e 's/router.navigate/navigate/g' \
    -e 's/`Validators.maxLength(n)`/a length check/g' -e 's/`maxlength`/`maxLength`/g' \
    -e 's/reactive form/form/g' -e 's/`\*\*` route/`*` route/g' \
    -e '/Vitest through/s/5\.0 /4.0 /' \
    README.md CLAUDE.md docs/requirements.md docs/architecture/*.md docs/architecture/adr/*.md
