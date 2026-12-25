import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { localDb } from "../scripts/local-db.js";
import { createApp } from "../src/app.js";
import { connect, setUpDatabase } from "../src/db.js";

// CI sets TEST_DATABASE_URL to a real PostgreSQL. On a laptop we use the local one.
const url = process.env.TEST_DATABASE_URL;
const customer = { name: "Ada", email: "ada@example.com", address: "1 Toy Street" };
let db;
let api;

beforeAll(async () => {
  db = url ? connect(url) : localDb();
  await setUpDatabase(db);
  api = request(createApp(db, { version: "abc123", corsOrigin: "http://shop.test" }));
});

beforeEach(() => db.query("DELETE FROM orders"));
afterAll(() => db.close());

const countOrders = async () => (await db.query("SELECT id FROM orders")).rows.length;

describe("health", () => {
  it("shows the running version", async () => {
    const res = await api.get("/health").expect(200);
    expect(res.body).toEqual({ status: "ok", version: "abc123" });
  });

  it("is ready when the database answers", () => api.get("/ready").expect(200));

  it("is not ready when the database is down, but is still healthy", async () => {
    const broken = request(createApp({ query: () => Promise.reject(new Error("down")) }));
    await broken.get("/ready").expect(503);
    await broken.get("/health").expect(200);
  });
});

describe("products", () => {
  it("returns the 9 toys in order, in the shape the shop needs", async () => {
    const res = await api.get("/products").expect(200);
    expect(res.body).toHaveLength(9);
    expect(res.body[0]).toEqual({
      id: "robot",
      name: "Marching Robot",
      category: "Wind-ups",
      priceCents: 3400,
      finish: "cobalt",
      blurb: "Walks, swings its arms and turns at the table edge.",
    });
  });

  it("does not duplicate toys when the setup runs again", async () => {
    await Promise.all([setUpDatabase(db), setUpDatabase(db)]);
    const res = await api.get("/products");
    expect(res.body).toHaveLength(9);
  });

  it("allows the shop's address to call the API", async () => {
    const res = await api.get("/products");
    expect(res.headers["access-control-allow-origin"]).toBe("http://shop.test");
  });
});

describe("orders", () => {
  it("saves an order with prices from the database", async () => {
    const res = await api
      .post("/orders")
      .send({
        customer,
        items: [
          { productId: "robot", finish: "red", quantity: 2, priceCents: 1 },
          { productId: "yoyo", finish: "steel", quantity: 1 },
        ],
      })
      .expect(201);

    expect(res.body).toEqual({ id: expect.stringMatching(/^TOY-[A-Z2-9]{8}$/), totalCents: 8400 });
    const saved = await db.query("SELECT customer_name, total_cents FROM orders WHERE id = $1", [res.body.id]);
    expect(saved.rows).toEqual([{ customer_name: "Ada", total_cents: 8400 }]);
    const items = await db.query("SELECT product_id FROM order_items WHERE order_id = $1", [res.body.id]);
    expect(items.rows).toHaveLength(2);
  });

  it("rejects a toy that does not exist and saves nothing", async () => {
    const res = await api
      .post("/orders")
      .send({ customer, items: [{ productId: "unicorn", finish: "red", quantity: 1 }] })
      .expect(400);
    expect(res.body).toEqual({ error: "Product not found" });
    expect(await countOrders()).toBe(0);
  });

  it("undoes the whole order when one part fails", async () => {
    const work = db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO orders (id, customer_name, customer_email, customer_address, total_cents)
         VALUES ('TOY-TEST', 'a', 'b', 'c', 1)`,
      );
      throw new Error("stop");
    });
    await expect(work).rejects.toThrow("stop");
    expect(await countOrders()).toBe(0);
  });

  it("rejects an empty order and broken JSON", async () => {
    await api.post("/orders").expect(400);
    await api.post("/orders").set("Content-Type", "application/json").send("{oops").expect(400);
  });
});

describe("errors", () => {
  it("returns 404 for an unknown address", () => api.get("/nothing").expect(404));

  it("hides the details of a server error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = request(createApp({ query: () => Promise.reject(new Error("secret host")) }));
    const res = await broken.get("/products").expect(500);
    expect(res.body).toEqual({ error: "Something went wrong" });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
