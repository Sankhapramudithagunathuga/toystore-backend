import { randomInt } from "node:crypto";

const FINISHES = ["red", "cobalt", "brass", "emerald", "violet", "steel"];
const MAX_QUANTITY = 10;
const MAX_LINES = 50;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_LETTERS = "ABCDEFGHJKMNPQRSTVWXYZ23456789"; // no 0/O or 1/I/L

export class InvalidOrder extends Error {
  status = 400;
}

function text(value, label, maxLength) {
  const clean = typeof value === "string" ? value.trim() : "";
  if (!clean) throw new InvalidOrder(`${label} is required`);
  if (clean.length > maxLength) throw new InvalidOrder(`${label} is too long`);
  if (clean.includes("\0")) throw new InvalidOrder(`${label} is not valid`);
  return clean;
}

export function parseOrder(body) {
  const customer = {
    name: text(body?.customer?.name, "Name", 100),
    email: text(body?.customer?.email, "Email", 254),
    address: text(body?.customer?.address, "Address", 500),
  };
  if (!EMAIL.test(customer.email)) throw new InvalidOrder("Email is not valid");

  if (!Array.isArray(body.items) || body.items.length === 0) throw new InvalidOrder("The cart is empty");
  if (body.items.length > MAX_LINES) throw new InvalidOrder("The cart has too many lines");

  const seen = new Set();
  const items = body.items.map((item) => {
    const productId = text(item?.productId, "Product", 50);
    const { finish, quantity } = item;
    if (!FINISHES.includes(finish)) throw new InvalidOrder("Finish is not valid");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new InvalidOrder(`Quantity must be between 1 and ${MAX_QUANTITY}`);
    }
    const key = `${productId}:${finish}`;
    if (seen.has(key)) throw new InvalidOrder("The same toy and finish is listed twice");
    seen.add(key);
    return { productId, finish, quantity };
  });

  return { customer, items };
}

const newOrderId = () =>
  `TOY-${Array.from({ length: 8 }, () => ID_LETTERS[randomInt(ID_LETTERS.length)]).join("")}`;

// Prices always come from the database, never from the browser.
export async function createOrder(db, { customer, items }) {
  return db.transaction(async (tx) => {
    const { rows } = await tx.query("SELECT id, price_cents FROM products WHERE id = ANY($1)", [
      items.map((item) => item.productId),
    ]);
    const prices = new Map(rows.map((row) => [row.id, row.price_cents]));
    if (items.some((item) => !prices.has(item.productId))) throw new InvalidOrder("Product not found");

    const id = newOrderId();
    const totalCents = items.reduce((sum, item) => sum + item.quantity * prices.get(item.productId), 0);

    await tx.query(
      `INSERT INTO orders (id, customer_name, customer_email, customer_address, total_cents)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, customer.name, customer.email, customer.address, totalCents],
    );
    for (const item of items) {
      await tx.query(
        `INSERT INTO order_items (order_id, product_id, finish, quantity, price_cents)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, item.productId, item.finish, item.quantity, prices.get(item.productId)],
      );
    }
    return { id, totalCents };
  });
}
