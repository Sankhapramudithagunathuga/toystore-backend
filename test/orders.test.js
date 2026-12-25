import { describe, expect, it } from "vitest";
import { parseOrder } from "../src/orders.js";

const customer = { name: "Ada", email: "ada@example.com", address: "1 Toy Street" };
const item = { productId: "robot", finish: "cobalt", quantity: 1 };

describe("parseOrder", () => {
  it("accepts a good order and trims the text", () => {
    const order = parseOrder({ customer: { ...customer, name: "  Ada " }, items: [item] });
    expect(order).toEqual({ customer, items: [item] });
  });

  it.each([
    ["no body", undefined, "Name is required"],
    ["no name", { customer: { ...customer, name: " " }, items: [item] }, "Name is required"],
    ["a long address", { customer: { ...customer, address: "x".repeat(501) }, items: [item] }, "Address is too long"],
    ["a null character", { customer: { ...customer, name: "A\0da" }, items: [item] }, "Name is not valid"],
    ["a bad email", { customer: { ...customer, email: "ada" }, items: [item] }, "Email is not valid"],
    ["no items", { customer, items: [] }, "The cart is empty"],
    ["items that are not a list", { customer, items: "robot" }, "The cart is empty"],
    ["too many lines", { customer, items: Array(51).fill(item) }, "The cart has too many lines"],
    ["an empty line", { customer, items: [null] }, "Product is required"],
    ["an unknown finish", { customer, items: [{ ...item, finish: "gold" }] }, "Finish is not valid"],
    ["quantity 0", { customer, items: [{ ...item, quantity: 0 }] }, "Quantity must be between 1 and 10"],
    ["quantity 11", { customer, items: [{ ...item, quantity: 11 }] }, "Quantity must be between 1 and 10"],
    ["quantity 1.5", { customer, items: [{ ...item, quantity: 1.5 }] }, "Quantity must be between 1 and 10"],
    ["the same line twice", { customer, items: [item, item] }, "The same toy and finish is listed twice"],
  ])("rejects %s", (_, body, message) => {
    expect(() => parseOrder(body)).toThrow(message);
  });
});
