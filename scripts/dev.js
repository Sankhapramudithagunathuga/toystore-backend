import { setUpDatabase } from "../src/db.js";
import { startServer } from "../src/server.js";
import { localDb } from "./local-db.js";

process.env.CORS_ORIGIN ??= "http://localhost:5173";

const db = localDb();
await setUpDatabase(db);
console.log("Using a temporary local database. Orders are lost when you stop.");
startServer(db);
