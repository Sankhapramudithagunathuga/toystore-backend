import { readFile } from "node:fs/promises";
import pg from "pg";

// Any number will do, as long as every copy of the app uses the same one.
const SETUP_LOCK = 727001;

// The app only needs these four functions, so tests can use another Postgres.
export function connect(connectionString) {
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 5000 });
  // Without this, losing an idle connection would crash the app.
  pool.on("error", (error) => console.error("Database connection lost:", error.message));

  return {
    query: (text, params) => pool.query(text, params),
    exec: (sql) => pool.query(sql),
    async transaction(work) {
      const client = await pool.connect();
      let broken;
      try {
        await client.query("BEGIN");
        const result = await work({
          query: (text, params) => client.query(text, params),
          exec: (sql) => client.query(sql),
        });
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK").catch((rollbackError) => {
          broken = rollbackError;
        });
        throw error;
      } finally {
        client.release(broken);
      }
    },
    close: () => pool.end(),
  };
}

// Creates the tables and the toys. The lock stops two copies doing it together.
export async function setUpDatabase(db) {
  const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  await db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock($1)", [SETUP_LOCK]);
    await tx.exec(schema);
  });
}
