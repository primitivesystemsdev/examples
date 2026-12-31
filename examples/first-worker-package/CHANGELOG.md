# Changelog

## [0.86.0]

- Check a TypeScript report before you start a worker. In OpenCode or Worker Planner 1.10.0, ask for `exampleFor: "typescript_function"`. The checklist now works when the app and worker share a private disk.
- [Try the seven facts](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#check-an-existing-typescript-function) for a small, non-sensitive function. The tool returns commands to review. Keep your files and sample on your machine.

## [0.85.2]

- Added the `pi-extension` and `pi-skill` npm keywords and a `pi.video` link to the Pi listing metadata.
- To try your own function, [time it on synthetic input](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue), then [check whether two reports can finish on time](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#can-two-customers-run-this-report-at-once).
- Use `pi install --local` to keep the extension and skills in one trusted project. Plain `pi install` changes your personal settings.

## [0.85.1]

- Corrected the permission checks that run before saving to a group-writable directory.
