import { setTimeout as sleep } from "node:timers/promises";
import { connect, setUpDatabase } from "./db.js";
import { startServer } from "./server.js";

const ATTEMPTS = 10;

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const db = connect(process.env.DATABASE_URL);

// The database can start later than the app, so try a few times.
for (let attempt = 1; ; attempt++) {
  try {
    await setUpDatabase(db);
    break;
  } catch (error) {
    console.error(`Database setup failed (${attempt}/${ATTEMPTS}): ${error.message || error.code}`);
    if (attempt === ATTEMPTS) process.exit(1);
    await sleep(2000);
  }
}

startServer(db);
