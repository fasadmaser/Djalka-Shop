import { leaveSpec, specification, mountSpec, addLine } from "./spec";
import "./spec.css";
import { get, set } from "idb-keyval";
import { Capacitor } from "@capacitor/core";
import { house, element, types, sides, area, bill } from "./model";
import { view, texture } from "./scene";
import data from "./catalog.json";
import {
  createIcons,
  LayoutDashboard,
  Box,
  Images,
  BookOpen,
  Calculator,
  Warehouse,
  Wallet,
  FolderOpen,
  Plus,
  Moon,
  Sun,
  ArrowRight,
  Undo2,
  Redo2,
  Maximize,
  Camera,
  Video,
  Heart,
  Trash2,
  Settings2,
  ChevronRight,
  Save,
  Layers,
  House,
  Download,
  Share2,
} from "lucide";
const icons = {
  LayoutDashboard,
  Box,
  Images,
  BookOpen,
  Calculator,
  Warehouse,
  Wallet,
  FolderOpen,
  Plus,
  Moon,
  Sun,
  ArrowRight,
  Undo2,
  Redo2,
  Maximize,
  Camera,
  Video,
  Heart,
  Trash2,
  Settings2,
  ChevronRight,
  Save,
  Layers,
  House,
  Download,
  Share2,
};
const pages = [
    "Главная",
    "Конструктор 3D",
    "Каталог",
    "По фотографии",
    "Объекты",
    "Смета",
    "Склад",
    "Финансы",
    "Спецификация фасада",
  ],
  symbols = [
    "layout-dashboard",
    "box",
    "book-open",
    "images",
    "folder-open",
    "calculator",
    "warehouse",
    "wallet",
    "layers",
  ];
const cats = [
  "Штукатурка",
  "Камень",
  "Клинкерная плитка",
  "Карнизы",
  "Молдинги",
  "Пилястры",
  "Колонны",
  "Русты",
  "Подоконники",
  "Прочий декор",
];
const project = (empty) => ({
  name: empty ? "Новый объект" : "Дом у озера",
  m: house(empty),
  reserve: 5,
  rate: 0,
  delivery: 0,
  discount: 0,
  extra: 0,
  stage: 0,
  variants: [],
  money: [],
  photos: [],
});
function product(g, i) {
  if (g.slug?.startsWith("ostija")) {
    g.cat = "Камень";
    g.dims = [290, 49, 17];
    g.note = "Толщина 17–20 мм";
  }
  if (g.slug === "md-155") g.dims = [0, 150, 0];
  if (g.slug === "md-330") g.dims = [1000, 0, 150];
  if (g.cat === "Фасадный декор") g.cat = "Карнизы";
  g.surface = cats.slice(0, 3).includes(g.cat);
  g.color =
    g.color ||
    (!g.surface
      ? "#fff8e9"
      : g.cat === cats[0]
        ? "#ead9bd"
        : g.cat === cats[1]
          ? "#ab9681"
          : ["#c28b68", "#af6246", "#bfa692", "#8a5847", "#dbc0a5"][i % 5]);
  return g;
}
let db = (await get("facade1")) || {
  projects: [project(false)],
  at: 0,
  goods: [
    ...data,
    ...[0, 1, 6, 7, 8].map((n) => ({
      cat: cats[n],
      name: cats[n] + " · базовая позиция",
      price: 0,
      sku: "PRO-" + n,
      dims: [],
    })),
  ].map(product),
  stock: [],
};
db.low ??= navigator.deviceMemory <= 4;
let goods = db.goods,
  p,
  m,
  b,
  page = 0,
  scene,
  pose,
  undo = [],
  redo = [],
  tab = 0,
  part = 0,
  filter = "",
  query = "",
  favorite = false,
  card = -1,
  target = 0,
  wall = 4,
  photo = 0,
  mark = 0,
  points = [],
  before = false,
  chosen = 0,
  actions = [],
  root = document.querySelector("#root");
let pendingFocus = false;
root.addEventListener(
  "pointerdown",
  (e) => {
    pendingFocus = !!e.target.closest("button,input,select");
  },
  true,
);
window.addEventListener("pointerup", () => {
  pendingFocus = false;
});
const save = () =>
  set("facade1", db).catch(() =>
    alert("Не удалось сохранить данные. Проверьте свободное место."),
  );
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const num = (n) => +n.toFixed(2),
  rub = (n) => num(n).toLocaleString("ru") + " ₽",
  icon = (n) => '<i data-lucide="' + n + '"></i>';
const act = (f) => 'data-a="' + (actions.push(f) - 1) + '"';
function btn(t, f, i = "", cls = "") {
  return (
    '<button class="' +
    cls +
    '" title="' +
    esc(t) +
    '" ' +
    act(f) +
    ">" +
    (i ? icon(i) : "") +
    esc(t) +
    "</button>"
  );
}
const primary = (t, f, i) => btn(t, f, i, "primary");
function select(label, values, val, cb) {
  return (
    "<label>" +
    label +
    "<select " +
    act((e) => cb(+e.value)) +
    ">" +
    values
      .map(
        (s, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === val ? "selected" : "") +
          ">" +
          esc(s) +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function field(
  label,
  obj,
  key,
  min = 0,
  max = 1e7,
  kind = "number",
  model = false,
) {
  return (
    "<label>" +
    label +
    '<input type="' +
    kind +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="any" value="' +
    esc(obj[key]) +
    '" ' +
    act((e) => {
      let v =
        kind === "number" ? Math.max(min, Math.min(max, +e.value)) : e.value;
      if (pendingFocus) {
        if (model) {
          undo.push(JSON.stringify(m));
          redo = [];
        }
        obj[key] = v;
        save();
        b = bill(m, goods, p);
        return;
      }
      let f = () => (obj[key] = v);
      model ? edit(f) : (f(), render());
    }) +
    "></label>"
  );
}
const dim = (t, o, k, a = 0.05, z = 50) => field(t, o, k, a, z, "number", true),
  color = (o, k) => field("Цвет", o, k, 0, 0, "color", true),
  txt = (t, o, k) => field(t, o, k, 0, 0, "text");
function dispatch(e) {
  let el = e.target.closest("[data-a]");
  if (el && (e.type === "click") === (el.tagName === "BUTTON"))
    actions[el.dataset.a](el);
}
root.onclick = root.onchange = dispatch;
function edit(f) {
  undo.push(JSON.stringify(m));
  if (undo.length > 60) undo.shift();
  redo = [];
  f();
  render();
}
function history(a, c) {
  if (!a.length) return;
  c.push(JSON.stringify(m));
  p.m = JSON.parse(a.pop());
  render();
}
function go(i) {
  points = [];
  page = i;
  pose = null;
  card = -1;
  render();
  window.scrollTo(0, 0);
}
function openProject(i) {
  db.at = i;
  part = photo = tab = 0;
  points = [];
  undo = [];
  redo = [];
  go(page === 8 ? 8 : 1);
}
function snapshot() {
  return scene?.c.toDataURL("image/jpeg", 0.88);
}
function stage() {
  return '<div id="stage"></div>';
}
function home() {
  return (
    '<div class="hero">' +
    stage() +
    '<div class="heroText"><small>ТЕКУЩИЙ ПРОЕКТ</small><h1>' +
    esc(p.name) +
    "</h1><p>" +
    m.w +
    " × " +
    m.l +
    " м　 ·　 Этажей " +
    m.f +
    "　 ·　 " +
    num(sides.reduce((s, _, i) => s + area(m, i), 0)) +
    " м² стен</p>" +
    primary("Открыть в 3D", () => go(1), "box") +
    '</div></div><div class="row"><h2>Рабочее пространство</h2>' +
    btn("Новый объект", addProject, "plus") +
    '</div><div class="tiles">' +
    [
      "Параметры дома и отделка",
      goods.length + " позиций",
      "Разметка и примерка",
      db.projects.length + " в работе",
      rub(b.total),
      "Остатки и резерв",
      "Платежи и прибыль",
      "Материалы и предложение",
    ]
      .map(
        (s, i) =>
          "<button " +
          act(() => go(i + 1)) +
          "><em>" +
          icon(symbols[i + 1]) +
          "</em><div><strong>" +
          pages[i + 1] +
          "</strong><p>" +
          s +
          "</p></div>" +
          icon("chevron-right") +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function addProject() {
  db.projects.push(project(true));
  openProject(db.projects.length - 1);
}
function tools() {
  return (
    '<div class="bar">' +
    btn("Назад", () => history(undo, redo), "undo-2") +
    btn("Вперёд", () => history(redo, undo), "redo-2") +
    btn(
      db.night ? "День" : "Вечер",
      () => {
        db.night = !db.night;
        render();
      },
      db.night ? "sun" : "moon",
    ) +
    btn("Кадр", () => download(dataBlob(snapshot()), "house.jpg"), "camera") +
    (window.MediaRecorder &&
    HTMLCanvasElement.prototype.captureStream &&
    !Capacitor.isNativePlatform()
      ? btn("Облёт", video, "video")
      : "") +
    (document.fullscreenEnabled
      ? btn(
          "Экран",
          () =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.querySelector(".viewer").requestFullscreen(),
          "maximize",
        )
      : "") +
    "</div>"
  );
}
function dataBlob(s) {
  return new Blob(
    [Uint8Array.from(atob(s.split(",")[1]), (x) => x.charCodeAt(0))],
    { type: s.split(";")[0].slice(5) },
  );
}
async function download(blob, name, share = false) {
  try {
    if (Capacitor.isNativePlatform()) {
      let { Filesystem, Directory } = await import("@capacitor/filesystem"),
        { Share } = await import("@capacitor/share"),
        reader = new FileReader();
      reader.onload = async () => {
        let { uri } = await Filesystem.writeFile({
          path: name,
          data: reader.result.split(",")[1],
          directory: Directory.Cache,
        });
        await Share.share({ files: [uri] }).catch(() => {});
      };
      reader.readAsDataURL(blob);
      return;
    }
    let files = [new File([blob], name, { type: blob.type })];
    if (share && navigator.canShare?.({ files }))
      return await navigator.share({ files });
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } catch (e) {
    if (e.name !== "AbortError") alert(e.message);
  }
}
function video(el) {
  let s = scene,
    stream = s.c.captureStream(25),
    rec = new MediaRecorder(stream),
    chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    download(
      new Blob(chunks, { type: rec.mimeType }),
      rec.mimeType.includes("mp4") ? "house.mp4" : "house.webm",
    );
  };
  s.ctrl.autoRotateSpeed = 5;
  s.ctrl.autoRotate = true;
  rec.start();
  el.disabled = true;
  el.textContent = "Запись 12 с";
  setTimeout(() => {
    rec.stop();
    s.ctrl.autoRotate = false;
    s.ctrl.autoRotateSpeed = 2;
    el.disabled = false;
    el.textContent = "Облёт";
  }, 12000);
}
function builder() {
  return (
    '<div class="builder"><div class="viewer">' +
    stage() +
    tools() +
    btn("Спецификация фасада", () => go(8), "layers") +
    '<div class="bar">' +
    select(
      "Обзор",
      ["Перспектива", ...sides, "Сверху", "Прогулка", "Дрон"],
      0,
      (i) => scene.angle(i - 1),
    ) +
    select("Графика", ["Высокая", "Экономная"], +!!db.low, (i) => {
      db.low = !!i;
      render();
    }) +
    '</div><p>Потяните для вращения · Два пальца для масштаба и сдвига · Касание для выбора</p></div><section><div class="bar">' +
    ["Дом", "Элементы", "Отделка", "Варианты"]
      .map((t, i) =>
        btn(
          t,
          () => {
            tab = i;
            render();
          },
          "",
          tab === i ? "active" : "",
        ),
      )
      .join("") +
    "</div>" +
    panel() +
    "</section></div>"
  );
}
function panel() {
  if (tab === 0)
    return (
      '<h3>Габариты дома</h3><div class="grid">' +
      dim("Ширина, м", m, "w", 2) +
      dim("Длина, м", m, "l", 2) +
      dim("Этаж, м", m, "h", 2, 8) +
      select("Этажей", [1, 2, 3, 4, 5], m.f - 1, (i) =>
        edit(() => (m.f = i + 1)),
      ) +
      '</div><h3>Крыша</h3><div class="grid">' +
      select("Форма", ["Вальмовая", "Двускатная", "Плоская"], m.roof, (i) =>
        edit(() => (m.roof = i)),
      ) +
      color(m, "color") +
      "</div><h3>Стены без покрытия</h3>" +
      color(m, "wall") +
      btn(m.frames ? "Убрать базовые рамки" : "Добавить базовые рамки", () =>
        edit(() => (m.frames = !m.frames)),
      ) +
      "<p>Базовые рамки и конструктивные элементы в смету не включаются.</p>" +
      primary("Выбрать отделку", () => go(2), "book-open")
    );
  if (tab === 1) {
    part = Math.max(0, Math.min(part, m.parts.length - 1));
    let a = m.parts[part];
    return (
      '<h3>Добавить</h3><div class="bar">' +
      types
        .map((t, i) =>
          btn(
            t,
            () =>
              edit(
                () =>
                  (part =
                    m.parts.push(
                      element(i, 0, i === 0 ? 0.8 : i === 2 ? 3 : 0),
                    ) - 1),
              ),
            "plus",
          ),
        )
        .join("") +
      "</div>" +
      (a
        ? "<hr>" +
          select(
            "Элемент",
            m.parts.map(
              (a, i) => types[a.type] + " " + (i + 1) + " · " + sides[a.side],
            ),
            part,
            (i) => {
              part = i;
              render();
            },
          ) +
          select("Сторона", sides, a.side, (i) => edit(() => (a.side = i))) +
          '<div class="grid">' +
          dim("От центра, м", a, "x", -25) +
          dim("От земли, м", a, "y", 0) +
          dim("Ширина, м", a, "w") +
          dim("Высота, м", a, "h") +
          dim("Глубина, м", a, "d") +
          (a.type > 1 ? color(a, "color") : "") +
          "</div>" +
          (a.type === 0
            ? btn(a.selected ? "✓ В группе окон" : "Включить в группу", () =>
                edit(() => (a.selected = !a.selected)),
              )
            : "") +
          btn("Удалить", () => edit(() => m.parts.splice(part, 1)), "trash-2") +
          (a.trim ? trim(a.trim, () => delete a.trim) : "")
        : "")
    );
  }
  if (tab === 2)
    return (
      primary("Применить из каталога", () => go(2), "plus") +
      "<p>Объёмные профили и текстуры приблизительные. Размеры в метрах.</p>" +
      sides
        .map((s, i) =>
          m.walls[i] != null
            ? btn(
                s + " · " + goods[m.walls[i]].name,
                () => edit(() => (m.walls[i] = null)),
                "trash-2",
              )
            : "",
        )
        .join("") +
      ["bands", "edges"]
        .map((k) =>
          m[k].map((a, i) => trim(a, () => m[k].splice(i, 1))).join(""),
        )
        .join("") +
      m.parts
        .map((a, i) =>
          a.trim
            ? btn(
                types[a.type] + " " + (i + 1) + " · " + goods[a.trim.id].name,
                () => {
                  part = i;
                  tab = 1;
                  render();
                },
              )
            : "",
        )
        .join("") +
      "<hr>" +
      btn("Смета · " + rub(b.total), () => go(5), "calculator")
    );
  return (
    "<h3>Сравнение отделки</h3>" +
    primary(
      "Сохранить вариант",
      () => {
        p.variants.push({
          m: structuredClone(m),
          src: snapshot(),
          total: b.total,
        });
        render();
      },
      "save",
    ) +
    p.variants
      .map(
        (v, i) =>
          '<img src="' +
          v.src +
          '">' +
          btn("Вариант " + (i + 1) + " · " + rub(v.total), () =>
            edit(() => (p.m = structuredClone(v.m))),
          ) +
          btn(
            "Удалить",
            () => {
              p.variants.splice(i, 1);
              render();
            },
            "trash-2",
          ),
      )
      .join("")
  );
}
function trim(a, remove) {
  return (
    "<h3>" +
    esc(goods[a.id].name) +
    ' ≈</h3><div class="grid">' +
    dim("Высота профиля", a, "size", 0.01, 2) +
    dim("Вынос", a, "depth", 0.01, 2) +
    color(a, "color") +
    (a.offset != null ? dim("Сдвиг", a, "offset", -30, 10) : "") +
    "</div>" +
    btn("Снять", () => edit(remove), "trash-2")
  );
}
function preview(g) {
  if (g.photo) return '<img src="' + g.photo + '">';
  if (g.surface)
    return (
      '<div class="sample" style="background:' +
      g.color +
      '">' +
      (g.cat === cats[0] ? "" : "<div></div>") +
      "</div>"
    );
  let h = Math.min(65, 20 + (g.dims[2] || 120) / 6);
  return (
    '<svg viewBox="0 0 220 125" class="sample"><g transform="translate(22 45) skewY(-12)"><path fill="#fffdf3" d="M0 0L45 16H178L133 0Z"/><path fill="#e1dfd4" d="M45 16H178v' +
    h +
    'H45Z"/><path fill="#b5b4ac" d="M0 0L45 16v' +
    h +
    "L0 " +
    h +
    'Z"/><path stroke="#bdbab1" stroke-width="4" d="M45 23H178M45 ' +
    (h + 8) +
    'H178"/></g></svg>'
  );
}
const unit = (g) => (g.surface ? "м²" : "шт.");
function catalog() {
  if (card >= 0) return detail(goods[card]);
  let options = ["Все категории", ...cats];
  return (
    '<div class="bar"><input id="search" placeholder="Поиск по названию или артикулу" value="' +
    esc(query) +
    '">' +
    select("", options, Math.max(0, options.indexOf(filter)), (i) => {
      filter = i ? options[i] : "";
      render();
    }) +
    btn(
      "Избранное",
      () => {
        favorite = !favorite;
        render();
      },
      "heart",
      favorite ? "active" : "",
    ) +
    primary(
      "Свой товар",
      () => {
        let name = prompt("Название товара");
        if (!name) return;
        card =
          goods.push(
            product(
              {
                name,
                cat: filter || cats[4],
                price: 0,
                sku: "М-" + goods.length,
                dims: [],
                custom: true,
              },
              0,
            ),
          ) - 1;
        render();
      },
      "plus",
    ) +
    '</div><div class="cards">' +
    goods
      .map((g, i) =>
        (filter && filter !== g.cat) || (favorite && !g.fav)
          ? ""
          : '<section data-find="' +
            esc(g.name + " " + g.sku) +
            '"><button class="product" ' +
            act(() => {
              card = i;
              target =
                g.cat === cats[3]
                  ? 3
                  : g.cat === cats[7]
                    ? 4
                    : g.cat === cats[6]
                      ? 5
                      : 0;
              render();
              scrollTo(0, 0);
            }) +
            ">" +
            preview(g) +
            "<small>" +
            esc(g.cat) +
            "</small><strong>" +
            esc(g.name) +
            "</strong>" +
            (g.price ? rub(g.price) + " / " + unit(g) : "По запросу") +
            "</button>" +
            btn(
              g.fav ? "В избранном" : "Добавить",
              () => {
                g.fav = !g.fav;
                render();
              },
              "heart",
              g.fav ? "active" : "",
            ) +
            "</section>",
      )
      .join("") +
    "</div>"
  );
}
function upload(cb) {
  return (
    '<label>Добавить своё фото<input type=file accept="image/*" ' +
    act(async (e) => {
      if (!e.files[0]) return;
      let image = await createImageBitmap(e.files[0]),
        c = document.createElement("canvas"),
        s = Math.min(1, 1500 / image.width, 1500 / image.height);
      c.width = image.width * s;
      c.height = image.height * s;
      c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
      cb(c.toDataURL("image/jpeg", 0.88));
      render();
    }) +
    "></label>"
  );
}
function detail(g) {
  return (
    btn("← Каталог", () => {
      card = -1;
      render();
    }) +
    '<section class="detail"><div>' +
    preview(g) +
    "<p>Условная визуализация · " +
    esc(g.sku) +
    " " +
    (g.sku.startsWith("#") ? "(ID источника)" : "") +
    "</p>" +
    (g.slug
      ? '<a target="_blank" rel="noreferrer" href="https://mirdecora.pro/product/' +
        g.slug +
        '/">Фото и характеристики на Мир Декора ↗</a><p><a target="_blank" rel="noreferrer" href="https://mirdecora.pro/wp-content/uploads/' +
        esc(g.img) +
        '">Открыть фото ↗</a></p>'
      : "") +
    upload((src) => (g.photo = src)) +
    "</div><div><h2>" +
    esc(g.name) +
    "</h2>" +
    (g.custom
      ? txt("Артикул", g, "sku") +
        select("Категория", cats, cats.indexOf(g.cat), (i) => {
          g.cat = cats[i];
          product(g, card);
          render();
        })
      : g.cat) +
    "<p>" +
    esc(g.note) +
    '</p><div class="grid">' +
    ["Длина", "Ширина", "Высота / толщина"]
      .map((t, i) => field(t + ", мм", g.dims, i))
      .join("") +
    field("Цена, ₽ / " + unit(g), g, "price") +
    field(
      "Монтаж, ₽ / " + (g.surface ? "м²" : g.cat === "Колонны" ? "шт." : "м"),
      g,
      "rate",
    ) +
    field("Цвет модели", g, "color", 0, 0, "color") +
    "</div><p>Нулевые размеры не указаны. Для расчёта профиля без длины принято 1000 мм.</p>" +
    (g.surface
      ? select("Стена", [...sides, "Все стены"], wall, (i) => {
          wall = i;
          render();
        })
      : select(
          "Расположение",
          [
            "Группа окон",
            "Все двери",
            "Текущий проём № " + (part + 1),
            "Под крышей",
            "Углы",
            "Новая колонна",
          ],
          target,
          (i) => {
            target = i;
            render();
          },
        )) +
    primary("Применить на фасаде", () => apply(g), "box") +
    btn(
      "В спецификацию",
      () => {
        addLine(p, goods, card);
        go(8);
      },
      "layers",
    ) +
    btn(
      "На фото",
      () => {
        chosen = card;
        go(3);
      },
      "images",
    ) +
    "</div></section>"
  );
}
function apply(g) {
  let id = card,
    a = {
      id,
      size: (g.dims[2] || 140) / 1000,
      depth: (g.dims[1] || 90) / 1000,
      color: g.color,
      sill: g.cat === cats[8],
    };
  let list = m.parts.filter((x, i) =>
    target === 0
      ? x.type === 0 && x.selected
      : target === 1
        ? x.type === 1
        : i === part && x.type < 2,
  );
  if (!g.surface && target < 3 && !list.length)
    return alert("Добавьте и выберите нужные проёмы в разделе «Элементы»");
  tab = 2;
  page = 1;
  card = -1;
  edit(() => {
    if (g.surface)
      sides.forEach((s, i) => {
        if (wall === 4 || wall === i) m.walls[i] = id;
      });
    else if (target === 3) m.bands = [{ ...a, offset: 0 }];
    else if (target === 4) m.edges = [a];
    else if (target === 5) {
      part =
        m.parts.push({
          ...element(4),
          id,
          color: g.color,
          h: (g.dims[0] || 3000) / 1000,
          w: (g.dims[1] || 440) / 1000,
        }) - 1;
      tab = 1;
    } else list.forEach((x) => (x.trim = { ...a }));
  });
}
function projects() {
  return (
    primary("Новый объект", addProject, "plus") +
    '<div class="cards">' +
    db.projects
      .map(
        (q, i) =>
          "<section><h3>" +
          esc(q.name) +
          "</h3><p>" +
          esc(q.client) +
          " · " +
          esc(q.address) +
          "</p>" +
          btn("Открыть", () => openProject(i), "box") +
          btn("Данные", () => {
            openProject(i);
            go(4);
          }) +
          "</section>",
      )
      .join("") +
    "</div><section><h2>Карточка · " +
    esc(p.name) +
    '</h2><div class="grid">' +
    txt("Объект", p, "name") +
    txt("Заказчик", p, "client") +
    txt("Телефон", p, "phone") +
    txt("Адрес", p, "address") +
    select(
      "Этап",
      ["Замеры", "Проектирование", "Согласование", "Монтаж", "Сдан"],
      p.stage,
      (i) => {
        p.stage = i;
        render();
      },
    ) +
    "</div>" +
    btn("Фотографии · " + p.photos.length, () => go(3), "images") +
    "</section>"
  );
}
function estimate() {
  let msg = encodeURIComponent(
    "МИР ФАСАДА PRO • " +
      p.name +
      "\n" +
      b.rows
        .map(
          (r) =>
            r.g.sku +
            " × " +
            r.amount +
            " " +
            unit(r.g) +
            " — " +
            (r.g.price ? rub(r.cost) : "по запросу"),
        )
        .join("\n") +
      "\nПредварительная сумма по известным ценам с монтажом и доставкой " +
      rub(b.total),
  );
  return (
    '<section><div class="grid">' +
    [
      "Запас, %",
      "Монтаж, ₽ за м / м² / шт.",
      "Доставка, ₽",
      "Скидка, %",
      "Наценка материалов, %",
    ]
      .map((t, i) =>
        field(
          t,
          p,
          ["reserve", "rate", "delivery", "discount", "extra"][i],
          0,
          i === 3 ? 100 : 1e7,
        ),
      )
      .join("") +
    "</div>" +
    primary("PDF", () => pdf(false), "download") +
    btn("Поделиться PDF", () => pdf(true), "share-2") +
    '<p>Текст сметы　<a target="_blank" rel="noreferrer" href="https://wa.me/?text=' +
    msg +
    '">WhatsApp</a>　<a target="_blank" rel="noreferrer" href="https://t.me/share/url?url=%20&text=' +
    msg +
    '">Telegram</a></p><p>В меню отправки выберите WhatsApp или Telegram. Если браузер не поддерживает отправку файлов, PDF будет скачан.</p></section><section id="paper"><h2>МИР ФАСАДА PRO · ' +
    esc(p.name) +
    "</h2><p>" +
    esc(p.client) +
    "　" +
    esc(p.address) +
    "</p>" +
    stage() +
    "<h3>Материалы · запас " +
    p.reserve +
    "%</h3>" +
    b.rows
      .map(
        (r) =>
          "<article>" +
          preview(r.g) +
          "<div>" +
          esc(r.g.name) +
          " · " +
          esc(r.g.sku) +
          "<p>" +
          num(r.surface) +
          " м² · " +
          num(r.length) +
          " пог. м · " +
          r.amount +
          " " +
          unit(r.g) +
          " × " +
          (r.g.price ? rub(r.g.price) : "по запросу") +
          " · монтаж " +
          rub(r.labor) +
          "</p></div><b>" +
          rub(r.cost) +
          "</b></article>",
      )
      .join("") +
    "<p>Материалы " +
    rub(b.materials) +
    "　 Наценка " +
    p.extra +
    "%　 Монтаж " +
    rub(b.labor) +
    "　 Скидка " +
    p.discount +
    "%　 Доставка " +
    rub(p.delivery) +
    "</p><h2>Итого " +
    rub(b.total) +
    "</h2>" +
    (b.rows.some((r) => !r.g.price)
      ? "<b>Неполная сумма · уточните цены по запросу</b>"
      : "") +
    "<p>Предварительный расчёт отделки. Проверьте замеры, пересечения проёмов и раскрой. Визуализация приблизительная.</p></section>"
  );
}
async function pdf(share) {
  try {
    let [{ jsPDF }, { default: capture }] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);
    let doc = new jsPDF(),
      paper = document.querySelector("#paper"),
      y = 10;
    for (let el of paper.children) {
      let c =
          el.id === "stage"
            ? scene.c
            : await capture(el, { scale: 2, backgroundColor: "#ffffff" }),
        h = (c.height / c.width) * 186;
      if (y + h > 282) {
        doc.addPage();
        y = 10;
      }
      doc.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", 12, y, 186, h);
      y += h + 4;
    }
    await download(doc.output("blob"), "smeta.pdf", share);
  } catch (e) {
    alert(e.message);
  }
}
const moves = ["Приход", "Расход", "Резерв", "Снять резерв"],
  payments = ["Аванс", "Оплата", "Расход", "Рабочим"];
let entry = { kind: 0, count: 1 },
  pay = { kind: 0, count: 0 };
function balance(id) {
  let all = db.stock.filter((x) => x.id === id),
    sum = (a) => a.reduce((s, x) => s + x.count * (x.kind % 2 ? -1 : 1), 0);
  return [
    sum(all.filter((x) => x.kind < 2)),
    sum(all.filter((x) => x.kind >= 2)),
    sum(all.filter((x) => x.kind >= 2 && x.project === db.at)),
  ];
}
function ledger(stock) {
  let e = stock ? entry : pay,
    list = stock ? db.stock : p.money,
    options = stock ? moves : payments;
  let amount = (i) =>
      list.filter((x) => x.kind === i).reduce((s, x) => s + x.count, 0),
    income = amount(0) + amount(1),
    expense = amount(2) + amount(3);
  function add() {
    if (!e.count) return alert("Введите количество или сумму");
    if (stock) {
      let [a, r, mine] = balance(chosen);
      if (
        ((e.kind === 1 || e.kind === 2) && e.count > a - r) ||
        (e.kind === 3 && e.count > mine)
      )
        return alert("Недостаточно доступного остатка или резерва объекта");
    }
    list.unshift({
      ...e,
      id: chosen,
      project: db.at,
      date: new Date().toLocaleDateString("ru"),
    });
    render();
  }
  return (
    "<section>" +
    (stock
      ? select(
          "Товар",
          goods.map((g) => g.name),
          chosen,
          (i) => {
            chosen = i;
            render();
          },
        ) +
        "<p>На складе / резерв / из него на объект　" +
        balance(chosen).map(num).join(" / ") +
        "</p>"
      : "<h2>Прибыль по платежам " +
        rub(income - expense) +
        "</h2><p>Получено " +
        rub(income) +
        " · Расходы " +
        rub(expense) +
        " · К оплате по смете " +
        rub(b.total - income) +
        "</p>") +
    '<div class="grid">' +
    select("Операция", options, e.kind, (i) => {
      e.kind = i;
      render();
    }) +
    field(
      stock ? "Количество, " + unit(goods[chosen]) : "Сумма, ₽",
      e,
      "count",
    ) +
    txt("Комментарий", e, "note") +
    "</div>" +
    primary("Провести", add, "plus") +
    "</section><section><h3>История операций</h3>" +
    list
      .map(
        (x) =>
          "<article>" +
          x.date +
          " · " +
          options[x.kind] +
          " · " +
          esc(
            stock
              ? goods[x.id].name + " / " + db.projects[x.project].name
              : p.name,
          ) +
          " · " +
          esc(x.note) +
          "<b>" +
          (stock ? x.count : rub(x.count)) +
          "</b></article>",
      )
      .join("") +
    "</section>"
  );
}
function photos() {
  let f = p.photos[photo];
  return (
    "<section>" +
    upload((src) => {
      photo = p.photos.push({ src, marks: [] }) - 1;
      points = [];
      before = false;
    }) +
    (f
      ? '<div class="grid">' +
        select(
          "Снимок",
          p.photos.map((_, i) => "Фото " + (i + 1)),
          photo,
          (i) => {
            photo = i;
            points = [];
            render();
          },
        ) +
        select("Область", ["Стена", "Окно", "Дверь"], mark, (i) => {
          mark = i;
          points = [];
          render();
        }) +
        select(
          "Материал или профиль",
          goods.map((g) => g.name),
          chosen,
          (i) => {
            chosen = i;
            render();
          },
        ) +
        "</div><p>Поставьте четыре точки по часовой стрелке от верхнего левого угла. Сначала стены, затем проёмы. Выбрано " +
        points.length +
        ' / 4.</p><canvas id="photo"></canvas>' +
        btn(before ? "После" : "До", () => {
          before = !before;
          render();
        }) +
        btn("Отменить точку или область", () => {
          if (points.length) points.pop();
          else f.marks.pop();
          render();
        }) +
        primary("Создать приближённую модель", () => reconstruct(f), "box") +
        "<p>Для нового объекта будут использованы размеры текущего дома и проёмы первой размеченной стены. Глубина по фото не определяется.</p>"
      : "") +
    "</section>"
  );
}
function transform(q, reverse = false) {
  let [[x, y], [a, b], [c, d], [e, f]] = q,
    A = a - c,
    B = e - c,
    C = x - a + c - e,
    D = b - d,
    E = f - d,
    F = y - b + d - f,
    det = A * E - B * D;
  let g = (C * E - B * F) / det,
    h = (A * F - C * D) / det,
    u = a - x + g * a,
    v = e - x + h * e,
    w = b - y + g * b,
    z = f - y + h * f;
  return (i, j) => {
    if (!reverse)
      return [
        (u * i + v * j + x) / (g * i + h * j + 1),
        (w * i + z * j + y) / (g * i + h * j + 1),
      ];
    let l = u - i * g,
      k = v - i * h,
      n = w - j * g,
      r = z - j * h;
    return [
      ((i - x) * r - (j - y) * k) / (l * r - k * n),
      ((j - y) * l - (i - x) * n) / (l * r - k * n),
    ];
  };
}
function reconstruct(f) {
  let wall = f.marks.find((a) => !a.type);
  if (!wall) return alert("Сначала разметьте стену");
  let q = project(true);
  q.name = p.name + " ≈ по фото";
  Object.assign(q.m, { w: m.w, l: m.l, f: m.f, h: m.h });
  if (goods[wall.id].surface) q.m.walls[0] = wall.id;
  let inv = transform(wall.points, true);
  for (let a of f.marks.filter((x) => x.type)) {
    let [[x, y], , [r, t]] = a.points.map((v) => inv(...v));
    if (!(x >= 0 && y >= 0 && r <= 1 && t <= 1 && r > x && t > y)) continue;
    let el = element(
      a.type - 1,
      ((x + r) / 2 - 0.5) * m.w,
      (1 - t) * m.h * m.f,
    );
    el.w = (r - x) * m.w;
    el.h = (t - y) * m.h * m.f;
    if (!goods[a.id].surface)
      el.trim = { id: a.id, size: 0.14, depth: 0.1, color: goods[a.id].color };
    q.m.parts.push(el);
  }
  q.photos = [structuredClone(f)];
  db.projects.push(q);
  openProject(db.projects.length - 1);
}
function paint(c) {
  let f = p.photos[photo],
    im = new Image();
  im.onload = () => {
    c.width = im.width;
    c.height = im.height;
    let ctx = c.getContext("2d");
    ctx.drawImage(im, 0, 0);
    if (before) return;
    for (let a of f.marks) {
      let g = goods[a.id],
        map = transform(a.points),
        path = new Path2D();
      a.points.forEach(([x, y]) => path.lineTo(x, y));
      path.closePath();
      ctx.save();
      ctx.clip(path);
      if (a.type) {
        ctx.drawImage(im, 0, 0);
        ctx.lineWidth = c.width * 0.019;
        ctx.strokeStyle = g.color;
        ctx.stroke(path);
        ctx.lineWidth = c.width * 0.004;
        ctx.strokeStyle = "#0005";
        ctx.stroke(path);
      } else {
        let tile = texture(g);
        ctx.globalAlpha = 0.73;
        for (let y = 0; y < 240; y++) {
          let [x1, y1] = map(0, y / 240),
            [x2, y2] = map(1, y / 240),
            [x3, y3] = map(0, (y + 1) / 240);
          ctx.setTransform(
            (x2 - x1) / 1536,
            (y2 - y1) / 1536,
            x3 - x1,
            y3 - y1,
            x1,
            y1,
          );
          for (let i = 0; i < 3; i++)
            ctx.drawImage(tile, 0, (y % 120) * 4, 512, 4, 512 * i, 0, 512, 1.8);
        }
        if (g.cat === cats[0]) {
          ctx.resetTransform();
          ctx.fillStyle = g.color;
          ctx.fill(path);
        }
      }
      ctx.restore();
    }
    for (let [x, y] of points) {
      ctx.beginPath();
      ctx.arc(x, y, c.width * 0.009, 0, 7);
      ctx.fillStyle = "#ff6938";
      ctx.fill();
    }
  };
  im.src = f.src;
  c.onclick = (e) => {
    if (before) return;
    points.push([
      (e.offsetX * c.width) / c.clientWidth,
      (e.offsetY * c.height) / c.clientHeight,
    ]);
    if (points.length === 4) {
      let check = transform(points)(0.5, 0.5);
      if (check.every(Number.isFinite))
        f.marks.push({ type: mark, points, id: chosen });
      else alert("Повторите разметку четырёх углов");
      points = [];
    }
    render();
  };
}
function render() {
  leaveSpec();
  if (scene) {
    if (page === 1 && document.querySelector(".builder") && scene.model === m)
      pose = scene.pose();
    scene.stop();
    scene = null;
  }
  actions = [];
  p = db.projects[db.at];
  m = p.m;
  b = bill(m, goods, p);
  document.body.classList.toggle("dark", !!db.dark);
  root.innerHTML =
    '<aside><div class="logo"><svg width="37" height="40" viewBox="0 0 40 40"><path fill="#48dfbe" d="M1 34V14L19 3V34H13V14L7 18V34Z M22 3L39 14V34H33V18L28 15V34H22Z"/></svg><strong>МИР ФАСАДА <small>PRO</small></strong></div><nav>' +
    pages
      .map((t, i) =>
        btn(t, () => go(i), symbols[i], i === page ? "active" : ""),
      )
      .join("") +
    "</nav><footer>Данные на устройстве</footer></aside><main><header><h2>" +
    pages[page] +
    "</h2>" +
    select(
      "",
      db.projects.map((x) => x.name),
      db.at,
      (i) => openProject(i),
    ) +
    btn(
      db.dark ? "Светлая" : "Тёмная",
      () => {
        db.dark = !db.dark;
        render();
      },
      db.dark ? "sun" : "moon",
    ) +
    '</header><div class="content">' +
    [
      home,
      builder,
      catalog,
      photos,
      projects,
      estimate,
      () => ledger(true),
      () => ledger(false),
      () =>
        specification({
          p,
          b,
          goods,
          night: db.night,
          low: db.low,
          render,
          save,
          go,
          btn,
          act,
          esc,
          select,
          download,
          upload,
          addProject,
          details: (i) => {
            page = 2;
            card = i;
            render();
            scrollTo(0, 0);
          },
        }),
    ][page]() +
    "</div></main>";
  createIcons({ icons });
  document
    .querySelector("nav .active")
    ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  let el = document.querySelector("#stage");
  if (el)
    try {
      scene = view(
        el,
        m,
        goods,
        {
          night: db.night,
          low: db.low ?? navigator.deviceMemory <= 4,
          pose: page === 1 ? pose : null,
        },
        (i) => {
          if (page === 1) {
            part = i;
            tab = 1;
            render();
          }
        },
      );
    } catch (e) {
      console.error(e);
      el.textContent =
        "Не удалось запустить WebGL 2. Проверьте аппаратное ускорение.";
    }
  if (page === 8) mountSpec(scene);
  let search = document.querySelector("#search");
  if (search) {
    search.oninput = () => {
      query = search.value;
      document
        .querySelectorAll("[data-find]")
        .forEach(
          (x) =>
            (x.hidden = !x.dataset.find
              .toLowerCase()
              .includes(query.toLowerCase())),
        );
    };
    search.oninput();
  }
  if (document.querySelector("#photo")) paint(document.querySelector("#photo"));
  save();
}
render();
if (import.meta.env.PROD && !Capacitor.isNativePlatform())
  navigator.serviceWorker?.register("./sw.js");
