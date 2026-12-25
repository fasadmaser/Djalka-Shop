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
import { calculate, rowsFor } from "./amounts.js";
test("Спецификация: округление, запас и неизвестные значения", () => {
  let g = { price: 120, dims: [2000, 100, 150] };
  assert.equal(calculate(g, 10, 1, 10).cost, 720);
  assert.equal(calculate(g, 6, 0, 0).cost, 720);
  assert.equal(calculate({ ...g, surface: true }, 2.5, 2, 10).cost, 330);
  assert.equal(calculate({ ...g, price: 0 }, 10, 0, 0).cost, null);
  assert.equal(calculate({ ...g, dims: [] }, 10, 1, 0).amount, null);
  assert.equal(calculate(g, 3, 2, 0).amount, null);
  let p = { spec: { reserve: 0, lines: [{ id: 0, qty: 2, u: 1 }] } };
  assert.deepEqual(
    rowsFor(p, { rows: [{ id: 0, length: 4 }] }, [g]).map((r) => r.cost),
    [240, 120],
  );
  assert.equal(rowsFor(p, { rows: [] }, [g]).length, 1);
});
