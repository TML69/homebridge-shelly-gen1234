# Chore: update package.json

This change updates package.json on the feature branch `fix/full-config-normalization-and-cleanup`.

What changed:
- Added `peerDependencies.homebridge` to encourage correct host version.
- Added `devDependencies` useful for TypeScript development and linting.
- Added `scripts.lint`, `scripts.test`, and `scripts.build`.
- Added `files` to include dist/, config.schema.json and README.md in published package.
- Added `repository`, `bugs` and `homepage` metadata.

This commit is intentionally limited to package.json only.
