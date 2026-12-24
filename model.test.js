import test from "node:test";
import assert from "node:assert/strict";
import { house, element, bill, area } from "./model.js";
import data from "./catalog.json" with { type: "json" };
test("source coverage", () => {
  assert.equal(data.length, 243);
  assert.equal(new Set(data.map((g) => g.slug)).size, 243);
  assert.equal(data.filter((g) => !g.price).length, 14);
});
test("finish and opening removal", () => {
  let m = house(true),
    goods = [
      { price: 100, dims: [] },
      { price: 200, dims: [1000] },
    ],
    p = { reserve: 10, rate: 20, extra: 0, delivery: 50, discount: 0 };
  m.w = 10;
  m.h = 3;
  m.walls = [0];
  m.parts = [{ ...element(0), w: 2, h: 2, trim: { id: 1, size: 0.1 } }];
  assert.equal(area(m, 0), 26);
  let b = bill(m, goods, p);
  assert.equal(b.rows[1].amount, 10);
  assert.equal(b.total, 2860 + 2000 + 20 * 34.4 + 50);
  m.parts = [];
  assert.equal(bill(m, goods, p).total, 3950);
});
