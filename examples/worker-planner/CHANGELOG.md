# Worker Planner changelog

## 1.10.1

- For a serverless report, the `compare_hosted` answer now explains what to save before returning 202. If you lost a reply, check the original request before starting a trial. For a new trial, review the function and its imports, then ask separately before running code.
- The [TypeScript checklist](README.md#check-a-typescript-report-you-already-have) explains why the two checks can pass in a read-only app while `--run-trusted` fails. Run the trial in a writable development checkout. It creates a temporary queue inside the app package.
