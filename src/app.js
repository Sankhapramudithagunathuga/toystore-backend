import cors from "cors";
import express from "express";
import { createOrder, parseOrder } from "./orders.js";

export function createApp(db, { version = "dev", corsOrigin } = {}) {
  const app = express();
  app.disable("x-powered-by");
  if (corsOrigin) app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: "50kb" }));

  // Is the app running? It does not check the database.
  app.get("/health", (req, res) => {
    res.json({ status: "ok", version });
  });

  // Can the app serve customers? It needs the database for that.
  app.get("/ready", async (req, res) => {
    try {
      await db.query("SELECT 1");
      res.json({ status: "ready" });
    } catch {
      res.status(503).json({ status: "database unavailable" });
    }
  });

  app.get("/products", async (req, res) => {
    const { rows } = await db.query(
      `SELECT id, name, category, price_cents AS "priceCents", finish, blurb
       FROM products ORDER BY position`,
    );
    res.json(rows);
  });

  app.post("/orders", async (req, res) => {
    const order = await createOrder(db, parseOrder(req.body));
    res.status(201).json(order);
  });

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Express needs all four arguments to see this as the error handler.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    const status = error.status ?? 500;
    if (status >= 500) console.error(`${req.method} ${req.path} failed:`, error.message);
    res.status(status).json({ error: status >= 500 ? "Something went wrong" : error.message });
  });

  return app;
}
