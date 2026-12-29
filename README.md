# demo-flows

Shared **Field desk** demo UI flows (Fanny Flow Format 1.0) used by:

- the Flutter demo ([fannyflows/fanny](https://github.com/fannyflows/fanny) example app “Field desk”)
- the web demo ([fannyflows/fanny-web](https://github.com/fannyflows/fanny-web))

This repository is the single source of truth. The demo apps pin a tagged
release and copy the catalogs at build time — they do not edit flows here
indirectly.

## Layout

| Path | Contents |
| --- | --- |
| `field-desk/*.json` | One catalog file per flow (22 files) |
| `field-desk/index.json` | Manifest: file name, flow id, display name, sha256 |
| `docs/portability.md` | Locator allow/deny rules for Flutter + web |
| `vendor/schema/1.0.json` | Pinned Format 1.0 JSON Schema |

## Pin and sync a version

Prefer a **tagged** release (semver `vX.Y.Z`):

```bash
# Full tree for that tag
curl -L -o demo-flows.tar.gz \
  https://github.com/fannyflows/demo-flows/archive/refs/tags/v1.0.0.tar.gz

# Or a single catalog from the tag
curl -L -o sign_in.json \
  https://raw.githubusercontent.com/fannyflows/demo-flows/v1.0.0/field-desk/sign_in.json
```

After release, the same files are also served at:

`https://fannyflows.dev/flows/field-desk/v1/<file>.json`

Use `field-desk/index.json` to discover filenames and verify sha256 hashes.

## Contributing

1. Open a PR against `main` with flow or tooling changes.
2. CI validates every catalog against Format 1.0, runs the portability lint,
   and checks that `field-desk/index.json` matches the files on disk.
3. After merge, a maintainer cuts a tag `vX.Y.Z` and notes it in
   `CHANGELOG.md`.

Local checks:

```bash
npm ci
npm run manifest   # refresh field-desk/index.json after adding/changing flows
npm run ci
```

Flows must stay portable across Flutter and web. See
[docs/portability.md](docs/portability.md) for the exact locator allow/deny
list.
