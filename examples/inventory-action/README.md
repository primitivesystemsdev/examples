# Check an inventory report from GitHub Actions

Use this [composite action](action.yml) to check a revision of the [inventory report](../../jobs/inventory-report.ts) against a known result. A workflow can submit the calculation, hand off its run ID and end. Another job can check that ID without running the calculation again.

The example simulates 100,000 months from seed 41. At 300 units on hand, 49,415 months run out of stock. The total shortfall is 1,319,085 units. The summary CSV is 64 bytes. Keep this development check separate from customer reports. The workflow handles synthetic data only.

## Preview with no account

Use Node 24.20+ on the 24.x line. From this directory, run

```sh
node index.mjs
node --test index.test.mjs
```

Preview computes the expected CSV locally. The tests use simulated HTTP responses. Neither command installs anything or contacts a service. Expect `preview`, `verified=false` and the SHA-256 `1141a7182acad08bed39b618d16870c765cfc764646566bd74faa973498106d2`.

To add a step to a Linux job with Node set up, review [the pinned action](https://github.com/primitivesystemsdev/examples/tree/831e186d7794eb85492916e523040f644c25b8f8/examples/inventory-action) and add this step. No checkout of your application is required.

```yaml
- uses: primitivesystemsdev/examples/examples/inventory-action@831e186d7794eb85492916e523040f644c25b8f8
```

For a complete manual workflow, copy [caller.yml](caller.yml) to `.github/workflows/inventory.yml` after reviewing the three pinned references. Leave **mode** on **preview**. GitHub downloads the action and sets up Node. The preview step needs no key.

## Check a deployed version

Hosted submission can spend Primitive credit. Review your project budget, the [limits](https://primitivesystems.dev/limits) and the deployed [job settings](../../jobs/inventory-report.json) first. The action expects two attempts of up to 1,800 seconds each. It does not deploy the job, create an account or add credit.

1. Use an existing authorized project with the reviewed `inventory-report` version active. Set repository variables `INVENTORY_TARGET` to `workspaceId/projectId/environment` and `INVENTORY_VERSION` to the approved version ID. The environment is `development` or `production`.
2. Configure [protected environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) for the trusted main branch. Require review before submission. Give `inventory-submit` the environment secret `INVENTORY_SUBMIT_KEY` with only `read,run` scopes. Give `inventory-read` a separate `INVENTORY_READ_KEY` with only `read`. Keep credentials out of inputs to manual dispatch, source and logs. Use preview alone if your repository cannot protect these secrets.
3. Select **submit** on main only when a launch is approved. The action checks the target, key scopes and active version before one POST. Activation can change between checking and submitting. On an unexpected receipt, reconcile the accepted run in Primitive before doing anything else.
4. The caller passes `needs.submit.outputs.run-id` to the read job. A read checks the target and one run. On success it selects the returned artifact ID, checks its name, type, expiry, size and digest, then compares the downloaded bytes to the expected CSV. It never uploads the CSV to GitHub.

A green workflow can mean the report is still pending. Open the run summary. **Inventory request accepted** means the submission returned a receipt. Only **Inventory report verified** means the downloaded CSV matched. **Inventory report pending** means the check finished before the calculation. It will not poll again.

A pending read returns the current `status` with `verified=false` and stops. **Gate dependent work on `verified == 'true'`.** Each HTTP request has a 10-second deadline. To check again later, save the trusted ID as the `SAVED_INVENTORY_RUN` variable in the `inventory-read` environment and dispatch **read**. Preserve the original target, version and stock. The optional `stock` input accepts integers from 0 through 10000. Use the same value in all steps.

The action exposes `run-id`, `status`, `verified` and the expected `sha256`. Job outputs carry the ID within one workflow. For later runs, keep the receipt with your release record. Only use synthetic run IDs suitable for everyone who can see the workflow. The ID can appear in the read job log. Turning on **show-receipt** also prints it in the submit summary so you can copy it later. Leaving it off keeps it out of the summary. The read job runs either way after a successful submit. Never expose private customer data or use a run ID as authorization.

## If the response is lost

The submission key uses the repository ID and GitHub workflow run ID. Use one submission per workflow run. [Re-running that workflow](https://docs.github.com/en/actions/reference/workflows-and-actions/variables) preserves the ID. A fresh dispatch creates a new key and can start another billable job.

Check the original request first. If the key or input is uncertain, the target changed, or a first execution would no longer be acceptable, stop. Only rerun the same approved submission if a first execution is still safe. With a saved receipt use **read**. See [recovery after a lost response](https://github.com/primitivesystemsdev/typescript-sdk#what-can-i-do-after-a-lost-response).
