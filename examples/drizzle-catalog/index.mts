// A batch is a sealed snapshot with its own empty Typesense collection.
// Authorize every request and check. Only the separate worker can write to search.
import { and, eq, gt } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { boolean, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";

type DB = Pick<NodePgDatabase, "select" | "update">;
type Key = { owner: string; batch: string };
type Book = {
  title: string; authors: string[]; publication_year: number;
  average_rating: number; image_url: string; ratings_count: number;
};
export type ImportPage = (
  collection: string, books: (Book & { id: string })[],
  options: { action: "upsert"; return_id: true; dirty_values: "reject" },
  control: { abortSignal: AbortSignal },
) => Promise<{ success: boolean; id?: string }[]>;

const batches = pgTable("catalog_batches", {
  batch: uuid("batch").primaryKey(),
  owner: text("owner").notNull(),
  requested: boolean("requested").notNull(),
  after: integer("after_id").notNull(),
  done: boolean("done").notNull(),
});
const books = pgTable("catalog_books", {
  batch: uuid("batch").notNull(),
  id: integer("id").notNull(),
  document: jsonb("document").$type<Book>().notNull(),
});
const match = ({ owner, batch }: Key) => and(eq(batches.owner, owner), eq(batches.batch, batch));

export async function requestIndex(db: DB, key: Key) {
  const [saved] = await db.update(batches).set({ requested: true })
    .where(and(match(key), eq(batches.requested, false))).returning({ batch: batches.batch });
  if (!saved) throw new Error("Check the original batch before proceeding.");
  return saved;
}

export async function checkIndex(db: DB, key: Key) {
  const [row] = await db.select().from(batches).where(match(key));
  if (!row) return { status: "missing" } as const;
  const status = !row.requested ? "ready" : row.done ? "indexed" : "pending";
  return { status, batch: row.batch, after: row.after } as const;
}

// Run in a separate process, without an open transaction. Each call handles at most one page.
export async function indexPage(db: DB, request: Key, send: ImportPage) {
  const key = { ...request };
  const current = await checkIndex(db, key);
  if (current.status !== "pending") return current;
  const { batch, after } = current;
  const limit = 100;
  const rows = await db.select().from(books)
    .where(and(eq(books.batch, batch), gt(books.id, after))).orderBy(books.id).limit(limit);

  if (rows.length) {
    const documents = rows.map(row => ({ ...row.document, id: String(row.id) }));
    const replies = await send("books_" + batch, documents,
      { action: "upsert", return_id: true, dirty_values: "reject" },
      { abortSignal: AbortSignal.timeout(30_000) });
    if (replies.length !== rows.length || rows.some(({ id }, i) =>
      replies[i]?.success !== true || replies[i]?.id !== String(id))) {
      throw new Error("Incomplete import. Keep the last saved page.");
    }
  }

  const next = rows.at(-1)?.id ?? after;
  const done = rows.length < limit;
  const [saved] = await db.update(batches).set({ after: next, done })
    .where(and(match(key), eq(batches.after, after), eq(batches.done, false)))
    .returning({ batch: batches.batch });
  if (!saved) throw new Error("The checkpoint changed. Read it again.");
  return { status: done ? "indexed" : "pending", batch, after: next } as const;
}
