export const units = ["шт.", "пог. м", "м²"];
const up = (n, k = 1) => Math.ceil(n * k - 1e-8) / k;
export function calculate(g, qty, u, reserve) {
  const [length, width] = g.dims,
    base = u === 0 ? 0 : u === 1 ? 1 : 2;
  let n = qty * (1 + reserve / 100),
    orderUnit = g.surface ? 2 : 0;
  let amount = null;
  if (base === orderUnit) amount = up(n, g.surface ? 100 : 1);
  else if (base === 1 && length && !g.surface) amount = up((n * 1000) / length);
  else if (base === 0 && g.surface && length && width)
    amount = up((n * length * width) / 1e6, 100);
  else if (base === 2 && !g.surface && length && width && g.cat === "Панели")
    amount = up((n * 1e6) / (length * width));
  return {
    amount,
    orderUnit,
    cost:
      g.price > 0 && amount !== null
        ? Math.round(g.price * amount * 100) / 100
        : null,
  };
}
export function rowsFor(p, b, goods) {
  const s = p.spec;
  let source = b.rows.flatMap((r) =>
    [r.qty, r.length, r.surface]
      .map((qty, u) => ({ id: r.id, u, qty, model: true }))
      .filter((x) => x.qty > 0),
  );
  return [...source, ...s.lines].map((line, i) => {
    let g = goods[line.id];
    return {
      ...line,
      g,
      no: i + 1,
      ...calculate(g, line.qty, line.u, s.reserve),
    };
  });
}
