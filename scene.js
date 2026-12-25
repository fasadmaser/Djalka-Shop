import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { sides } from "./model";
export function texture(g) {
  let c = document.createElement("canvas");
  c.width = c.height = 512;
  let ctx = c.getContext("2d"),
    stone = g?.cat === "Камень",
    brick = g?.cat === "Клинкерная плитка";
  ctx.fillStyle = brick || stone ? "#c9bfb1" : "white";
  ctx.fillRect(0, 0, 512, 512);
  let seed = 123,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (stone || brick)
    for (let y = 0; y < 512; y += stone ? 64 : 32)
      for (let x = -128; x < 512; x += 128) {
        ctx.fillStyle = g.color;
        let a = x + ((y / (stone ? 64 : 32)) % 2) * 64;
        ctx.fillRect(a, y, 124, stone ? 60 : 28);
        ctx.fillStyle = "rgba(0,0,0," + rand() * 0.28 + ")";
        ctx.fillRect(a, y, 124, stone ? 60 : 28);
      }
  for (let i = 0; i < 60000; i++) {
    ctx.fillStyle = rand() < 0.5 ? "#00000012" : "#ffffff21";
    ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }
  return c;
}
let renderer, env;
export function view(el, m, goods, opt, pick) {
  let H = m.h * m.f,
    W = m.w,
    L = m.l,
    R = Math.max(W, L, H) * 1.74,
    night = opt.night;
  renderer ??= new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  let r = renderer,
    c = r.domElement;
  el.prepend(c);
  r.setPixelRatio(opt.low ? 1 : Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = !opt.low;
  r.shadowMap.type = T.PCFShadowMap;
  let scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.05, 500),
    ctrl = new OrbitControls(camera, c);
  if (!env && !opt.low) {
    let pm = new T.PMREMGenerator(r),
      room = new RoomEnvironment();
    env = pm.fromScene(room).texture;
    room.dispose();
    pm.dispose();
  }
  scene.environment = opt.low ? null : env;
  scene.environmentIntensity = night ? 0.18 : 0.48;
  scene.background = new T.Color(night ? 0x22334d : 0xc9e2f5);
  scene.fog = new T.Fog(scene.background, 28, 90);
  scene.add(
    new T.HemisphereLight(
      night ? 0x98baff : 0xffffff,
      0xcebba8,
      night ? 0.56 : 1.28,
    ),
  );
  let sun = new T.DirectionalLight(
    night ? 0xffbe81 : 0xfff1dd,
    night ? 1 : 1.82,
  );
  sun.position.set(-15, night ? 6 : 23, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -R,
    right: R,
    top: R,
    bottom: -R,
    far: 120,
  });
  sun.shadow.normalBias = 0.018;
  scene.add(sun);
  let cube = new T.BoxGeometry(),
    mats = new Map(),
    white = "#fff7e6",
    black = "#263440";
  function mesh(parent, geo, x, y, z, col) {
    if (typeof col === "string") {
      if (!mats.has(col))
        mats.set(col, new T.MeshStandardMaterial({ color: col }));
      col = mats.get(col);
    }
    let a = new T.Mesh(geo, col);
    a.position.set(x, y, z);
    parent.add(a);
    a.castShadow = a.receiveShadow = true;
    return a;
  }
  function box(parent, x, y, z, w, h, d, col) {
    let a = mesh(parent, cube, x, y, z, col);
    a.scale.set(w, h, d);
    return a;
  }
  box(scene, 0, -0.11, 0, 240, 0.2, 240, "#98af85");
  box(scene, 0, -0.05, 0, W + 4, 0.1, L + 4, "#c6c5bc");
  box(scene, 0, -0.045, L / 2 + 8, 3, 0.1, 14, "#dedad0");
  for (let i = 0; i < 70; i++) {
    let a = i * 2.4,
      t = R * 0.78 + (i % 9);
    if (Math.cos(a) > 0.95) continue;
    let tree = mesh(
      scene,
      new T.IcosahedronGeometry(1, 1),
      t * Math.sin(a),
      1.2,
      t * Math.cos(a),
      ["#527959", "#6b8958", "#406c56"][i % 3],
    );
    tree.scale.set(1, 1 + (i % 6) * 0.54, 1);
  }
  let glass = new T.MeshStandardMaterial({
    color: night ? "#ffd496" : "#65839b",
    metalness: 0.65,
    roughness: 0.13,
    emissive: night ? 0xff9838 : 0x101a24,
  });
  for (let i = 0; i < 4; i++) {
    let g = new T.Group(),
      w = i % 2 ? L : W,
      z = (i % 2 ? W : L) / 2;
    scene.add(g);
    g.rotation.y = (i * Math.PI) / 2;
    g.translateZ(z);
    let wall = goods[m.walls[i]],
      map = new T.CanvasTexture(texture(wall));
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(w / 1.5, H / 1.5);
    map.colorSpace = T.SRGBColorSpace;
    box(
      g,
      0,
      H / 2,
      -0.12,
      w,
      H,
      0.24,
      new T.MeshStandardMaterial({
        map,
        color:
          wall?.color &&
          wall.cat !== "Камень" &&
          wall.cat !== "Клинкерная плитка"
            ? wall.color
            : wall
              ? "white"
              : m.wall,
      }),
    );
    if (m.walls[i] != null) g.children.at(-1).userData.item = m.walls[i];
    box(g, 0, 0.16, 0.02, w + 0.08, 0.32, 0.1, "#737471");
    function profile(x, y, len, vertical, b) {
      let { size: s, depth: d, color: k } = b;
      for (let [f, q, o] of [
        [1, 0.48, 0],
        [0.7, 0.78, 0],
        [0.18, 1, 0.32],
        [0.12, 0.96, -0.41],
      ]) {
        box(
          g,
          x + (vertical ? o * s : 0),
          y + (vertical ? 0 : o * s),
          (d * q) / 2 + 0.011,
          vertical ? s * f : len,
          vertical ? len : s * f,
          d * q,
          k,
        ).userData.item = b.id;
      }
    }
    for (let b of m.bands)
      profile(0, H - b.size / 2 + b.offset, w + 2 * b.depth, false, b);
    for (let b of m.edges)
      for (let n of [-1, 1]) profile((n * (w - b.size)) / 2, H / 2, H, true, b);
    if (m.frames) {
      for (let f = 1; f <= m.f; f++)
        profile(0, f * m.h - 0.09, w + 0.25, false, {
          size: 0.18,
          depth: 0.13,
          color: white,
        });
    }
    m.parts.forEach((p, index) => {
      if (p.side !== i) return;
      let { x, y, w, h, d, type } = p,
        Y = y + h / 2,
        k = p.color || white;
      let group = new T.Group();
      g.add(group);
      group.userData.index = index;
      group.userData.item = p.id;
      let add = (X, A, Z, B, C, D, K) =>
        box(group, x + X, y + A, Z, B, C, D, K);
      if (type < 2) {
        add(0, h / 2, d / 2, w, h, d, black);
        add(0, h / 2, d, w * 0.91, h * 0.93, 0.025, type ? "#704737" : glass);
        add(0, h / 2, d + 0.025, 0.055, h, 0.04, black);
        add(0, h * 0.71, d + 0.03, w, 0.058, 0.045, black);
        if (type) add(0.12, h * 0.43, d + 0.07, 0.04, 0.48, 0.06, white);
        let b =
          p.trim ||
          (m.frames ? { size: 0.13, depth: 0.18, color: white } : null);
        if (b) {
          let s = b.size;
          if (!b.sill) {
            for (let n of [-1, 1])
              profile(x + (n * (w + s)) / 2, Y, h, true, b);
            profile(x, y + h + s / 2, w + 2 * s, false, b);
          }
          if (!type || b.sill) profile(x, y - s / 2, w + 2 * s, false, b);
        }
      } else if (type === 2) {
        add(0, 0.08, d / 2, w, 0.16, d, k);
        add(0, h, d, w, 0.07, 0.07, black);
        for (let j = 0; j <= 16; j++)
          add(w * (j / 16 - 0.5), h / 2, d, 0.035, h, 0.035, black);
        for (let n of [-1, 1])
          add((n * w) / 2, h, d / 2, 0.055, 0.06, d, black);
      } else if (type === 3) {
        for (let j = 1; j <= 3; j++)
          add(
            0,
            (h * j) / 6,
            (d * (4 - j)) / 6,
            w,
            (h * j) / 3,
            (d * (4 - j)) / 3,
            k,
          );
      } else {
        mesh(
          group,
          new T.CylinderGeometry(w * 0.39, w * 0.45, h, 20),
          x,
          Y,
          d / 2,
          k,
        );
        for (let n of [0.05, 0.95]) add(0, h * n, d / 2, w, h * 0.1, d, k);
      }
    });
  }
  box(scene, 0, H, 0, W + 0.66, 0.2, L + 0.66, m.color);
  if (m.roof !== 2) {
    let a = W / 2 + 0.4,
      b = L / 2 + 0.4,
      u = m.roof === 1 ? a : Math.max(0.15, a - b * 0.68),
      h = Math.min(W, L) * 0.29;
    let v = [
        [-a, 0, b],
        [a, 0, b],
        [a, 0, -b],
        [-a, 0, -b],
        [-u, h, 0],
        [u, h, 0],
      ],
      geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [0, 1, 5, 0, 5, 4, 1, 2, 5, 2, 3, 4, 2, 4, 5, 3, 0, 4].flatMap(
          (i) => v[i],
        ),
        3,
      ),
    );
    geo.computeVertexNormals();
    mesh(scene, geo, 0, H + 0.09, 0, m.color);
  }
  ctrl.maxPolarAngle = Math.PI * 0.499;
  ctrl.minDistance = 1;
  ctrl.maxDistance = 140;
  function angle(n) {
    ctrl.target.set(0, H * 0.48, 0);
    let t = n < 0 ? 0.52 : (n * Math.PI) / 2,
      dist = R * Math.max(1, (1 / camera.aspect) * 0.93);
    camera.position.set(
      Math.sin(t) * dist,
      n === 4 ? dist : n < 0 ? H * 0.48 + dist * 0.29 : H * 0.48,
      Math.cos(t) * dist,
    );
    if (n === 4) camera.position.set(0, dist, 0.001);
    ctrl.maxPolarAngle = n === 5 ? Math.PI / 2 + 0.001 : Math.PI * 0.499;
    ctrl.minPolarAngle = n === 5 ? Math.PI / 2 : 0;
    ctrl.enablePan = n !== 5;
    if (n === 5 || n === 6) {
      camera.position.set(0, n === 5 ? 1.65 : H + 8, L / 2 + 9);
      ctrl.target.y = n === 5 ? 1.65 : H / 2;
      ctrl.autoRotate = true;
    } else ctrl.autoRotate = false;
    ctrl.update();
    draw();
  }
  function draw() {
    r.render(scene, camera);
  }
  let resize = () => {
    camera.aspect = el.clientWidth / el.clientHeight;
    camera.updateProjectionMatrix();
    r.setSize(el.clientWidth, el.clientHeight);
    draw();
  };
  resize();
  angle(-1);
  if (opt.pose) {
    camera.position.fromArray(opt.pose[0]);
    ctrl.target.fromArray(opt.pose[1]);
    ctrl.update();
    draw();
  }
  let ro = new ResizeObserver(resize);
  ro.observe(el);
  ctrl.addEventListener("change", draw);
  let raf,
    then = performance.now();
  function loop(now) {
    if (ctrl.autoRotate) ctrl.update((now - then) / 1000);
    then = now;
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  let start;
  c.onpointerdown = (e) => (start = [e.clientX, e.clientY]);
  c.onclick = (e) => {
    if (!start || Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 5)
      return;
    let ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: (e.offsetX / c.clientWidth) * 2 - 1,
        y: 1 - (e.offsetY / c.clientHeight) * 2,
      },
      camera,
    );
    let o = ray.intersectObjects(scene.children)[0]?.object;
    while (o && o.userData.index == null) o = o.parent;
    if (o) pick(o.userData.index);
  };
  return {
    model: m,
    capture() {
      const old = r.getSize(new T.Vector2()),
        ratio = r.getPixelRatio(),
        aspect = camera.aspect;
      try {
        camera.position.sub(ctrl.target).multiplyScalar(1.23).add(ctrl.target);
        camera.aspect = 1;
        camera.updateProjectionMatrix();
        r.setPixelRatio(1);
        r.setSize(1440, 1440, false);
        draw();
        const points = [],
          front = new Map();
        scene.traverse((o) => {
          if (
            o.userData.item == null ||
            points.some((t) => t.id === o.userData.item)
          )
            return;
          let center = new T.Box3().setFromObject(o).getCenter(new T.Vector3());
          let projected = center.clone().project(camera);
          let normal = new T.Vector3(0, 0, 1).transformDirection(o.matrixWorld);
          let score = normal.dot(
            camera.position.clone().sub(center).normalize(),
          );
          if (
            score > 0 &&
            (!front.has(o.userData.item) ||
              front.get(o.userData.item).score < score)
          )
            front.set(o.userData.item, {
              score,
              id: o.userData.item,
              x: (projected.x + 1) / 2,
              y: (1 - projected.y) / 2,
            });
          let ray = new T.Raycaster(
            camera.position,
            center.clone().sub(camera.position).normalize(),
          );
          let hit = ray.intersectObjects(scene.children)[0]?.object;
          for (; hit; hit = hit.parent)
            if (hit.userData.item === o.userData.item) {
              points.push({
                id: o.userData.item,
                x: (projected.x + 1) / 2,
                y: (1 - projected.y) / 2,
              });
              break;
            }
        });
        for (let t of front.values())
          if (!points.some((a) => a.id === t.id)) points.push(t);
        return { src: c.toDataURL("image/jpeg", 0.95), points };
      } finally {
        camera.position
          .sub(ctrl.target)
          .multiplyScalar(1 / 1.23)
          .add(ctrl.target);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        r.setPixelRatio(ratio);
        r.setSize(old.x, old.y);
        draw();
      }
    },
    angle,
    ctrl,
    c,
    pose: () => [camera.position.toArray(), ctrl.target.toArray()],
    stop() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ctrl.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      c.remove();
    },
  };
}
