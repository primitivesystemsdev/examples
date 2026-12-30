# Resume a CSV after row 1,000

[Open the example](https://primitivesystemsdev.github.io/examples/fastapi/resume/) and choose **Download CSV**. The last part drops and the live reading changes to 25 mm. Choose **Resume download**, then **Save CSV** within a minute. The last row should still end in `,9`. Each part arrived once.

Start over. This time, revoke access after the interruption and try resuming. No save link should appear.

**Have Docker?** [Run the Compose example](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-csv-worker-c264b811) with FastAPI and a temporary PostgreSQL database. This is a separate export. Drop the save reply, restart the API and start a worker. It should still build all 1,001 rows. If you already tried a save, [check that request](../../../python/postgres_reports/readings/compose/README.md) in the same project first.

The page uses the [FastAPI download control](../../../python/postgres_reports/readings/download.mjs) and [CSV reader](../../../python/postgres_reports/readings/read-csv.mjs) with [synthetic responses](../export-demo.mjs). The page generates the sample in memory. There’s no database on this page. To run a worker against a disposable PostgreSQL database, [get the source ZIP and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-readings-169bbb16).

## Build the page

From the repository root on Node 24.24 or later on 24.x, use a fresh output path.

```sh
node --test worker-pilot/fastapi/export-demo.test.mjs worker-pilot/fastapi/resume/page.test.mjs
( set -C && node worker-pilot/fastapi/resume/build.mjs > resume.html )
```

The tests run the built module with a small DOM test double and check the CSV digest. Serve the HTML over HTTPS or on localhost in a browser with Web Crypto. It needs no package install or connection to a worker.
