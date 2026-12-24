export const types = ["Окно", "Дверь", "Балкон", "Ступени", "Колонна"];
export const sides = ["Спереди", "Справа", "Сзади", "Слева"];
export function element(type, x = 0, y = 0, side = 0) {
  let [w, h, d] = [
    [1.65, 1.8, 0.12],
    [1.45, 2.5, 0.16],
    [3, 1, 1.1],
    [2.5, 0.36, 1.2],
    [0.44, 3, 0.44],
  ][type];
  return { type, x, y, w, h, d, side, selected: true };
}
export function house(empty = false) {
  let parts = [];
  if (!empty) {
    for (let i = 0; i < 4; i++)
      for (let f = 0; f < 2; f++)
        for (let x of i % 2 ? [-2, 2] : [-3.65, 0, 3.65]) {
          let door = !i && !x && !f;
          parts.push(element(door ? 1 : 0, x, door ? 0.35 : 0.85 + 3.2 * f, i));
        }
    parts.push(element(3), element(2, 0, 3.42));
  }
  return {
    w: 12,
    l: 9,
    h: 3.2,
    f: empty ? 1 : 2,
    roof: 0,
    color: "#394455",
    wall: "#f2dfbf",
    walls: [],
    parts,
    bands: [],
    edges: [],
    ...(!empty && { frames: true }),
  };
}
export function area(m, i) {
  return Math.max(
    0,
    (i % 2 ? m.l : m.w) * m.h * m.f -
      m.parts
        .filter((p) => p.side === i && p.type < 2)
        .reduce((s, p) => s + p.w * p.h, 0),
  );
}
export function bill(m, goods, p) {
  let lines = new Map();
  function add(id, qty = 0, length = 0, surface = 0) {
    if (id == null) return;
    let line = lines.get(id) || { id, qty: 0, length: 0, surface: 0 };
    line.qty += qty;
    line.length += length;
    line.surface += surface;
    lines.set(id, line);
  }
  sides.forEach((s, i) => add(m.walls[i], 0, 0, area(m, i)));
  for (let a of m.parts) {
    add(a.id, 1);
    if (a.trim)
      add(
        a.trim.id,
        0,
        a.trim.sill
          ? a.w + 2 * a.trim.size
          : 2 * a.h + (a.type ? 1 : 2) * (a.w + 2 * a.trim.size),
      );
  }
  for (let b of m.bands) add(b.id, 0, 2 * (m.w + m.l) + 4 * b.depth);
  for (let b of m.edges) add(b.id, 0, 4 * m.h * m.f);
  let rows = [...lines.values()].map((r) => {
    let g = goods[r.id],
      base = r.qty || r.surface || r.length,
      raw = base * (1 + p.reserve / 100);
    let amount = r.length
      ? Math.ceil((raw * 1000) / (g.dims[0] || 1000))
      : r.qty
        ? Math.ceil(raw)
        : Math.ceil(raw * 100) / 100;
    return {
      ...r,
      amount,
      g,
      cost: g.price * amount,
      labor: base * (g.rate ?? p.rate),
    };
  });
  let sum = (k) => rows.reduce((s, r) => s + r[k], 0),
    materials = sum("cost"),
    labor = sum("labor");
  return {
    rows,
    materials,
    labor,
    total:
      (materials * (1 + p.extra / 100) + labor) * (1 - p.discount / 100) +
      p.delivery,
  };
}
