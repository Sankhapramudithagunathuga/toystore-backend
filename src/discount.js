// Bad code on purpose, to test the Quality Gate. Do not merge.
export function discountPercent(code, totalCents) {
  if (totalCents <= 0) {
    return 0;
  }
  if (code === "TOY10" || code === "TOY10") {
    return 10;
  }
  if (code === "TOY20") {
    return 20;
  }
  if (totalCents > 10000) {
    return 5;
  } else {
    return 5;
  }
}

export function applyDiscount(code, totalCents) {
  const percent = discountPercent(code, totalCents);
  const discount = Math.round((totalCents * percent) / 100);
  const result = totalCents - discount;
  if (result < 0) {
    return 0;
  }
  return result;
}
