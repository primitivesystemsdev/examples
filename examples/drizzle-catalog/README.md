# Resume a Typesense book import after losing the reply

The first 100 books are indexed. Typesense accepts the last two and the connection drops. How do you finish without starting again?

For a **frozen public catalog**, give the approved batch its own collection. Save the last confirmed book ID in PostgreSQL. A separate Node process can upsert the same two documents with the same IDs after a restart. The web request only records approval.

For ongoing edits and deletes, use the [Typesense Drizzle sync example](https://github.com/typesense/code-samples/tree/9e71b86eddcfbc9dd32740f2ec84d32b92c666a5/typesense-node-drizzle-full-text-search). Keep its workers off the new collection. For a read-only report over live rows, see [Drizzle reports](../drizzle-report/README.md).

## Try the lost reply

From the examples repository root on macOS or Linux with Node 24.24.0 or 26.15.1 and npm 11, run the test in an empty folder. Drizzle builds the SQL. The test simulates PostgreSQL and Typesense replies.

```sh
trial="$(mktemp -d /tmp/drizzle-catalog.XXXXXXXX)" &&
cp examples/drizzle-catalog/index.mts examples/drizzle-catalog/index.test.mjs \
  examples/drizzle-catalog/client.test.mts "$trial/" &&
cd "$trial" &&
printf '%s\n' '{"name":"catalog-demo","private":true,"type":"module"}' > package.json &&
npm install --workspaces=false --ignore-scripts --save-exact drizzle-orm@0.45.4 pg@8.23.1 &&
node --test index.test.mjs
```

Expect three passing tests. The first sends 100 books, then two, then the same two again. The index ends with 102 documents. The others cover incomplete replies and a worker that finishes late.

## Optional check with the Typesense client

In the same temporary directory, run the [client test](client.test.mts). It opens a temporary HTTP server on `127.0.0.1` and simulates PostgreSQL. You need no running database, Typesense account or API key.

```sh
npm install --workspaces=false --ignore-scripts --save-exact typesense@3.3.0 &&
node --test client.test.mts
```

Expect one passing test. The server rejects one book in a 200 response. The next attempt loses its reply. The worker keeps the checkpoint at 100 and resends books 101 and 102 with identical IDs and content. After the final checkpoint commits, the database reply also goes missing. Reading the saved batch finds all 102 indexed without another import.

## Connect an existing app

Start with the [guide's books table](https://typesense.org/docs/guide/node-drizzle-search-api.html) on a disposable PostgreSQL 17 database. Run [snapshot.sql](snapshot.sql) once as a separate loader. It freezes active books and the six public fields from the sample. The demo assumes one public catalog. For a private or shared catalog, scope the source query and search access to the authorized account first.

Give each snapshot a new server-generated UUID and an empty collection named `books_<uuid>` using the [books schema](https://github.com/typesense/code-samples/blob/9e71b86eddcfbc9dd32740f2ec84d32b92c666a5/typesense-node-drizzle-full-text-search/src/search/collections.ts). Keep the snapshot rows, owner and collection fixed. Reserve writes to that collection for this worker. Never reuse the UUID or point an old batch at a live collection.

Use [index.mts](index.mts) with Drizzle's node-postgres driver on the primary. Authorize every approval and status read. Get `owner` from the signed-in account and the batch ID from the reviewed snapshot.

- Call `await requestIndex(db, key)` with `key = { owner, batch }`. Return 202 only after commit. The app needs SELECT on `catalog_batches` and UPDATE on its `requested` column.
- Lost the reply? Call `await checkIndex(db, key)` with the original key. On `ready` or `missing`, check the account, database and batch. A commit could still be in flight. Repeat only the read.
- Run the following in a separate process for the approved key. Use autocommit. The worker needs SELECT on both catalog tables and UPDATE on `after_id` and `done`. Keep the Typesense write key here.

```ts
import { indexPage, type ImportPage } from "./index.mts";

const send: ImportPage = (collection, books, options, control) =>
  typesenseClient.collections(collection).documents().import(books, options, control);

let state;
do {
  state = await indexPage(db, key, send);
} while (state.status === "pending");
if (state.status !== "indexed") throw new Error("Check the original batch.");
```

The adapter targets typesense-js 3.3.0. An [import can return HTTP 200 with rejected documents](https://typesense.org/docs/30.2/api/documents.html#returning-the-id-of-the-imported-documents). The client throws `ImportError` for a rejected row. The worker also checks for one success and the matching ID for every book before saving progress.

On failure, stop and call `checkIndex(db, key)` again. A checkpoint write may have committed even if its reply was lost. For a transient error, restart the worker with the same pending key after a delay. Cap retries. For invalid data, prepare a corrected snapshot and a fresh collection. Keep errors containing documents private. `indexed` confirms imports only. Verify the collection before switching search traffic.
