import { PGlite } from "@electric-sql/pglite";

// A small Postgres that runs inside Node, for local work without Docker.
export function localDb() {
  const lite = new PGlite();
  return {
    query: (text, params) => lite.query(text, params),
    exec: (sql) => lite.exec(sql),
    transaction: (work) => lite.transaction(work),
    close: () => lite.close(),
  };
}
