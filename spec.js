import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { units, rowsFor } from "./amounts";
import media from "./media.json";
const native = Capacitor.isNativePlatform(),
  cache = new Map();
let state, lastShot;
function init(p) {
  return (p.spec ??= {
    lines: [],
    reserve: p.reserve,
    prices: true,
    view: 0,
    marks: {},
    images: {},
  });
}
export function addLine(p, goods, id) {
  let g = goods[id];
  init(p).lines.push({ id, qty: 1, u: g.surface ? 2 : 0 });
}
const format = (n) =>
  Number(n.toFixed(3)).toLocaleString("ru-RU", { maximumFractionDigits: 3 });
const money = (n) => (n === null ? "По запросу" : format(n) + " ₽");
function original(g, s) {
  let item = media[g.slug];
  let path = item?.urls[s.images[g.slug] || 0] || g.img;
  return (
    g.photo || (path ? "https://mirdecora.pro/wp-content/uploads/" + path : "")
  );
}
async function loadOriginal(url) {
  if (!url || url.startsWith("data:")) return url;
  if (cache.has(url)) return cache.get(url);
  if (!native) return url;
  try {
    let r = await CapacitorHttp.get({
      url,
      responseType: "arraybuffer",
      connectTimeout: 7000,
      readTimeout: 12000,
    });
    if (r.status === 200 && typeof r.data === "string") {
      let src =
        "data:image/" +
        (url.endsWith("png") ? "png" : url.endsWith("webp") ? "webp" : "jpeg") +
        ";base64," +
        r.data;
      if (cache.size > 24) cache.delete(cache.keys().next().value);
      cache.set(url, src);
      return src;
    }
  } catch {}
  return url;
}
export function specification(ctx) {
  let {
      p,
      b,
      goods,
      render,
      go,
      btn,
      act,
      esc,
      select,
      upload,
      details,
      addProject,
    } = ctx,
    s = init(p),
    rows = rowsFor(p, b, goods);
  let shotKey = JSON.stringify([
    s.view,
    p.m,
    ctx.night,
    ctx.low,
    p.m.walls.map((id) => goods[id]?.color),
  ]);
  state = { ...ctx, s, rows, shotKey };
  let choose = 0;
  function change(f) {
    return (x) => {
      f(x);
      render();
    };
  }
  function input(t, value, cb, min = 0, max = 1e7, step = "any") {
    return (
      "<label>" +
      t +
      '<input type="number" step="' +
      step +
      '" min="' +
      min +
      '" max="' +
      max +
      '" value="' +
      value +
      '" ' +
      act(change((e) => cb(Math.min(max, Math.max(min, +e.value))))) +
      "></label>"
    );
  }
  let manual = 0;
  let cards = rows
    .map((r) => {
      let g = r.g,
        i = r.model ? -1 : manual++,
        line = s.lines[i];
      let urls = media[g.slug]?.urls;
      return (
        '<div class="sp-line"><b>' +
        r.no +
        "</b><div><strong>" +
        esc(g.name) +
        "</strong><p>" +
        esc(g.sku) +
        " · " +
        (r.model ? "Из 3D" : "Вручную") +
        "</p></div>" +
        (r.model
          ? "<div>" + format(r.qty) + " " + units[r.u] + "</div>"
          : input(
              "Объём",
              r.qty,
              (v) => (line.qty = r.u === 0 ? Math.ceil(v) : v),
              0.001,
              1e7,
              r.u === 0 ? 1 : "any",
            ) +
            select(
              "Единица",
              units,
              r.u,
              change((i) => {
                line.u = i;
                if (!i) line.qty = Math.ceil(line.qty);
              }),
            )) +
        "<div><small>Заказать</small><br>" +
        (r.amount === null
          ? "Нужны данные"
          : format(r.amount) + " " + units[r.orderUnit]) +
        (s.prices ? " · " + money(r.cost) : "") +
        "</div>" +
        btn("Карточка", () => details(r.id), "book-open") +
        (r.model
          ? btn("Изменить в 3D", () => go(1))
          : btn(
              "Убрать",
              change(() => s.lines.splice(i, 1)),
              "trash-2",
            )) +
        (urls?.length > 1 && !g.photo
          ? select(
              "Снимок",
              urls.map((_, j) => "Фото " + (j + 1)),
              s.images[g.slug] || 0,
              change((j) => (s.images[g.slug] = j)),
            )
          : "") +
        (r.amount === null
          ? "<p>Пересчёт недоступен. Проверьте размер и единицу продажи (" +
            units[r.orderUnit] +
            ").</p>"
          : "") +
        "</div>"
      );
    })
    .join("");
  let choices = [
    "3D · перспектива",
    "3D · передний фасад",
    "3D · справа",
    "3D · сзади",
    "3D · слева",
    ...p.photos.map((_, i) => "Фото объекта " + (i + 1)),
    ...p.variants.map((_, i) => "Вариант " + (i + 1)),
  ];
  if (s.view >= choices.length) s.view = 0;
  return (
    '<div class="sp"><section><small>МИР ФАСАДА　 /　 КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ</small><div class="row"><h2>' +
    esc(p.name) +
    "</h2>" +
    btn("Новый объект", addProject, "plus") +
    '</div><div class="grid">' +
    ["name", "client", "address"]
      .map(
        (k, i) =>
          "<label>" +
          ["Проект", "Заказчик", "Адрес"][i] +
          '<input value="' +
          esc(p[k]) +
          '" ' +
          act(change((e) => (p[k] = e.value))) +
          "></label>",
      )
      .join("") +
    input("Запас, %", s.reserve, (v) => (s.reserve = v), 0, 1000) +
    '</div><div class="bar"><input id="sp-search" placeholder="Название или артикул">' +
    select(
      "Материал",
      goods.map((g) => g.sku + " · " + g.name),
      0,
      (i) => (choose = i),
    ).replace("<select", '<select id="sp-choice"') +
    btn(
      "Добавить позицию",
      change(() => addLine(p, goods, choose)),
      "plus",
      "primary",
    ) +
    btn("В редактор 3D", () => go(1), "box") +
    "</div>" +
    (cards ||
      "<p>Добавьте материал или назначьте его в 3D. Товары из модели появятся здесь автоматически.</p>") +
    '</section><section><div class="bar">' +
    select(
      "Изображение фасада",
      choices,
      s.view,
      change((i) => (s.view = i)),
    ) +
    upload((src) => {
      p.photos.push({ src, marks: [] });
      s.view = p.photos.length + 4;
    }) +
    btn(
      s.prices ? "Скрыть цены" : "Показать цены",
      change(() => (s.prices = !s.prices)),
      "calculator",
    ) +
    "</div>" +
    (rows.length
      ? '<div class="bar">' +
        select(
          "Поставить номер на изображении",
          ["Выберите позицию", ...rows.map((r) => r.no + " · " + r.g.name)],
          0,
          (i) => (state.place = i),
        ) +
        btn(
          "Сбросить метки",
          change(() => (s.marks = {})),
        ) +
        "</div><p>Номера видимых материалов из 3D ставятся автоматически. Для ручной привязки выберите позицию и коснитесь фасада. На снимках и сохранённых вариантах метки расставляются вручную. Расчёт относится к текущей модели.</p>"
      : "") +
    '<div id="sp-preview"></div><div class="bar">' +
    (rows.length
      ? btn("PDF", () => exportPages("pdf"), "download", "primary") +
        btn("JPG", () => exportPages("jpg"), "download") +
        btn("Поделиться", () => exportPages("share"), "share-2") +
        (!native ? btn("Печать с оригиналами", () => window.print()) : "")
      : "") +
    '</div><p id="sp-status" role="status">' +
    (!native
      ? "Для PDF с оригиналами поставщика выберите печать и сохранение в PDF. В файлы прямого экспорта можно включить собственные фото из карточек. "
      : "") +
    "Используйте изображения с разрешения правообладателя.</p></section>" +
    (s.view < 5 && lastShot?.key !== shotKey ? '<div id="stage"></div>' : "") +
    "</div>"
  );
}
function diagram(g) {
  let [l, w, h] = g.dims,
    vertical = g.surface ? w : h,
    horizontal = g.surface ? l : w;
  let v = g.note?.includes("17–20") ? "17–20" : h;
  let dims = [l, w, v].map((d) => d || "—").join(" × ");
  return (
    '<div class="sp-dim"><svg viewBox="0 0 180 170" xmlns="http://www.w3.org/2000/svg"><g stroke="#28493b" fill="none" stroke-width="1.7"><rect x="49" y="46" width="104" height="97" fill="#eff3ed"/><path d="M49 40V24M153 40V24M49 31H153M43 46H23M43 143H23M31 46V143"/></g><g font-size="16" text-anchor="middle" fill="#143a2d"><text x="101" y="21">' +
    (horizontal || "—") +
    ' мм</text><text transform="translate(21 95) rotate(-90)">' +
    (vertical || "—") +
    ' мм</text></g></svg><small>Схема габаритов</small></div><div class="sp-size">Д × Ш × ' +
    (g.surface ? "Т" : "В") +
    "　" +
    dims +
    " мм</div>"
  );
}
function markKey(s, r) {
  return [s.view, r.id, r.model ? "model" : r.no, r.u].join("-");
}
function sheet(st, part, index, count, shot) {
  const { s, p, esc, rows } = st;
  let sum = rows.reduce((n, r) => n + (r.cost ?? 0), 0),
    missing = rows.some((r) => r.cost === null);
  let marks = [],
    seen = new Set();
  for (let r of part) {
    let custom = s.marks[markKey(s, r)],
      pt =
        custom ||
        (r.model && shot.points.find((t) => t.id === r.id && !seen.has(t.id)));
    if (!pt) continue;
    let { x, y } = pt;
    seen.add(r.id);
    let tx = Math.max(0.06, Math.min(0.94, x)),
      ty = Math.max(0.06, Math.min(0.94, y));
    for (
      let n = 0;
      n < 10 && marks.some((a) => Math.hypot(a.tx - tx, a.ty - ty) < 0.11);
      n++
    )
      ty = ty > 0.82 ? 0.1 : ty + 0.12;
    marks.push({ x, y, tx, ty, n: r.no });
  }
  let labels = marks
    .map(
      ({ x, y, tx, ty, n }) =>
        '<svg xmlns="http://www.w3.org/2000/svg" width="396" height="396" viewBox="0 0 400 400"><path stroke="white" stroke-width="3" d="M' +
        x * 400 +
        " " +
        y * 400 +
        "L" +
        tx * 400 +
        " " +
        ty * 400 +
        '"/><circle cx="' +
        tx * 400 +
        '" cy="' +
        ty * 400 +
        '" r="18" stroke="white" stroke-width="2" fill="#103f30"/><text x="' +
        tx * 400 +
        '" y="' +
        (ty * 400 + 7) +
        '" text-anchor="middle" fill="white" font-size="20">' +
        n +
        "</text></svg>",
    )
    .join("");
  let totals = units
    .map((u, i) => {
      let n = rows.reduce((a, r) => a + (r.u === i ? r.qty : 0), 0);
      return n ? format(n) + " " + u : "";
    })
    .filter(Boolean)
    .join("　");
  return (
    '<div class="sp-sheet"><div class="sp-title"><div><small>МИР ФАСАДА　 /　 PRO</small><h2>Спецификация фасада</h2></div><div>' +
    esc(p.name) +
    "<br>" +
    esc(p.client) +
    "<br>" +
    esc(p.address) +
    '</div></div><div class="sp-columns"><div><h3>Вид и характеристики элементов</h3>' +
    part
      .map((r) => {
        let g = r.g,
          item = media[g.slug];
        return (
          '<div class="sp-product"><b>' +
          r.no +
          "</b>" +
          diagram(g) +
          '<div class="sp-text"><strong>' +
          esc(g.name) +
          "</strong><div>" +
          esc(
            g.sku.startsWith("#") ? "ID каталога " + g.sku : "Артикул " + g.sku,
          ) +
          "</div><p>" +
          esc(item?.material || g.cat) +
          "</p>" +
          (s.prices
            ? "<strong>" +
              (g.price
                ? money(g.price) + " / " + units[r.orderUnit]
                : "Цена по запросу") +
              "</strong>"
            : "") +
          '</div><div class="sp-img" data-photo="' +
          r.no +
          '">Фото не добавлено</div></div>'
        );
      })
      .join("") +
    '</div><div><div class="sp-shot">' +
    (shot.src ? '<img src="' + shot.src + '">' : "Загрузите фото фасада") +
    labels +
    '</div><h3>Количество по объекту</h3><div class="sp-head">№　　 Объём　　　 К заказу' +
    (s.prices ? "　　 Сумма" : "") +
    "</div>" +
    part
      .map(
        (r) =>
          '<div class="sp-qty"><b>' +
          r.no +
          "</b><span>" +
          format(r.qty) +
          " " +
          units[r.u] +
          "</span><span>" +
          (r.amount === null
            ? "Уточнить"
            : format(r.amount) + " " + units[r.orderUnit]) +
          "</span>" +
          (s.prices ? "<span>" + money(r.cost) + "</span>" : "") +
          "</div>",
      )
      .join("") +
    '<div class="sp-total">По всему объекту · запас ' +
    format(s.reserve) +
    "%<h2>" +
    totals +
    "</h2>" +
    (s.prices
      ? "<div>" +
        (missing ? "По известным ценам" : "Стоимость материалов") +
        "</div><h2>" +
        money(sum) +
        "</h2>"
      : "") +
    '</div></div></div><div class="sp-foot">Размеры в мм · «—» нет данных · Схемы без масштаба · Объём до запаса · Визуализация приблизительная <b>' +
    index +
    " / " +
    count +
    "</b></div></div>"
  );
}
export function mountSpec(scene) {
  let st = state,
    { p, s, rows } = st,
    preview = document.querySelector("#sp-preview"),
    search = document.querySelector("#sp-search"),
    choice = document.querySelector("#sp-choice");
  search.oninput = () => {
    let first = -1;
    for (let op of choice.options) {
      op.hidden = !op.text.toLowerCase().includes(search.value.toLowerCase());
      if (!op.hidden && first < 0) first = op.index;
    }
    choice.selectedIndex = first;
    choice.closest(".bar").querySelector(".primary").disabled = first < 0;
    if (first >= 0)
      choice.dispatchEvent(new Event("change", { bubbles: true }));
  };
  let shot = { points: [] };
  if (scene) {
    scene.angle(s.view - 1);
    shot = scene.capture();
    lastShot = { key: st.shotKey, shot };
  } else if (s.view < 5 && lastShot?.key === st.shotKey) shot = lastShot.shot;
  else if (s.view >= 5)
    shot.src = [...p.photos, ...p.variants][s.view - 5]?.src;
  let count = Math.max(1, Math.ceil(rows.length / 4));
  preview.innerHTML = Array.from(
    { length: count },
    (_, i) =>
      '<div class="sp-page">' +
      sheet(st, rows.slice(4 * i, 4 * i + 4), i + 1, count, shot) +
      "</div>",
  ).join("");
  let fit = () => {
    let scale = preview.clientWidth / 1100;
    for (let el of preview.children) {
      el.style.height = scale * 1280 + "px";
      el.firstChild.style.transform = "scale(" + scale + ")";
    }
  };
  fit();
  let resize = new ResizeObserver(fit);
  resize.observe(preview);
  st.disconnect = () => resize.disconnect();
  preview.querySelectorAll(".sp-shot").forEach(
    (el) =>
      (el.onclick = (e) => {
        let r = rows[st.place - 1];
        if (!r) return;
        let rect = el.getBoundingClientRect();
        s.marks[markKey(s, r)] = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        };
        st.render();
      }),
  );
  st.ready = Promise.all(
    Array.from(preview.querySelectorAll("[data-photo]"), async (el) => {
      let r = rows[+el.dataset.photo - 1],
        url = original(r.g, s);
      if (!url) return;
      el.textContent = "Загружается…";
      let src = await loadOriginal(url),
        img = new Image();
      img.referrerPolicy = "no-referrer";
      img.src = src;
      try {
        await img.decode();
        el.replaceChildren(img);
      } catch {
        el.textContent = "Изображение недоступно";
      }
    }),
  );
}
export function leaveSpec() {
  state?.disconnect?.();
}
async function exportPages(mode) {
  let st = state,
    status = document.querySelector("#sp-status");
  if (st.busy) return;
  st.busy = true;
  status.textContent = "Подготовка документа…";
  try {
    let [{ default: capture }, { jsPDF }] = await Promise.all([
      import("html2canvas"),
      import("jspdf"),
    ]);
    await st.ready;
    if (state !== st || !status.isConnected) return;
    let pages = [...document.querySelectorAll(".sp-sheet")],
      pdf = new jsPDF({ unit: "mm", format: [210, 244.36] }),
      images = [];
    let omitted = false;
    for (let [i, page] of pages.entries()) {
      let clone = page.cloneNode(true);
      clone.style.cssText = "position:fixed;top:0;left:-1200px;transform:none";
      for (let img of clone.querySelectorAll(".sp-img img"))
        if (!img.src.startsWith("data:")) {
          img.parentNode.textContent = "Фото в каталоге";
          omitted = true;
        }
      document.querySelector(".sp").append(clone);
      try {
        await Promise.all(
          [...clone.querySelectorAll("img")].map((img) => img.decode()),
        );
        let canvas = await capture(clone, {
          scale: 2,
          backgroundColor: "#fff",
          logging: false,
          windowWidth: 1200,
        });
        let data = canvas.toDataURL("image/jpeg", 0.97);
        if (mode === "jpg")
          images.push(
            await new Promise((resolve) =>
              canvas.toBlob(resolve, "image/jpeg", 0.97),
            ),
          );
        else {
          if (i) pdf.addPage();
          pdf.addImage(data, "JPEG", 0, 0, 210, 244.36);
        }
        canvas.width = 1;
      } finally {
        clone.remove();
      }
    }
    if (mode === "jpg") {
      if (images.length === 1) await st.download(images[0], "Facade.jpg");
      else {
        let { zipSync } = await import("fflate"),
          entries = {};
        for (let [i, blob] of images.entries())
          entries["Facade-" + (i + 1) + ".jpg"] = new Uint8Array(
            await blob.arrayBuffer(),
          );
        await st.download(
          new Blob([zipSync(entries, { level: 0 })], {
            type: "application/zip",
          }),
          "Facade-JPG.zip",
        );
      }
    } else {
      let blob = pdf.output("blob");
      if (
        mode === "share" &&
        !native &&
        navigator.canShare?.({
          files: [new File([blob], "Facade.pdf", { type: "application/pdf" })],
        })
      ) {
        status.innerHTML =
          '<button class="primary">Отправить готовый PDF</button>';
        status.firstChild.onclick = () => st.download(blob, "Facade.pdf", true);
        return;
      }
      await st.download(blob, "Facade.pdf", mode === "share");
    }
    status.textContent =
      (omitted
        ? "Внешние фотографии исключены из файла. Для PDF с оригиналами используйте печать. "
        : "") +
      (mode === "share" && !native
        ? "Браузер не поддерживает отправку файлов. PDF скачан."
        : "Документ сформирован.");
  } catch (e) {
    status.textContent = "Ошибка экспорта: " + e.message;
  } finally {
    st.busy = false;
  }
}
