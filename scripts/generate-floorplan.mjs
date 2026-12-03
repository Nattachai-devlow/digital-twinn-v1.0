// scripts/generate-floorplan.mjs
//
// สร้างแบบ drawing (floor plan 2D สไตล์ AutoCAD) จากโมเดลบ้านจริงใน
// src/components/overview/floorPlanData.js แล้ว export เป็น
//   - public/SmartHome_FloorPlan_A3.dxf  (เปิดใน AutoCAD ได้)
//   - public/SmartHome_FloorPlan_A3.svg  (ดูในเบราว์เซอร์)
//   - public/SmartHome_FloorPlan_A3.pdf  (พิมพ์ได้)
//
// รันด้วย: node scripts/generate-floorplan.mjs
//
// หมายเหตุ: ผัง/ห้อง/ผนัง/ประตู/หน้าต่าง/เฟอร์นิเจอร์ทั้งหมดอ้างอิงจาก
// floorPlanData.js + furniture.jsx เพื่อให้ drawing ตรงกับ model 3D

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");
const PUBLIC = path.join(ROOT, "public");

// ---------------------------------------------------------------------------
// 1) โหลดข้อมูลโมเดลจาก floorPlanData.js (ES module -> script ธรรมดา)
// ---------------------------------------------------------------------------
const dataPath = path.join(
  ROOT,
  "src",
  "components",
  "overview",
  "floorPlanData.js",
);
const rawSource = fs.readFileSync(dataPath, "utf8");
const plainSource = rawSource.replace(/\bexport\s+/g, "");
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  `${plainSource}\n;globalThis.__MODEL__ = { GRID, ROOMS, WALL, OPENINGS, ROOM_TYPES, roomBounds };`,
  sandbox,
);
const { GRID, ROOMS, WALL, OPENINGS, ROOM_TYPES, roomBounds } =
  sandbox.__MODEL__;

// ---------------------------------------------------------------------------
// 2) ตั้งค่าแผ่น Drawing (A3 landscape, 1:50)
// ---------------------------------------------------------------------------
const PAGE_W = 420; // mm
const PAGE_H = 297; // mm
const MM_PER_M = 20; // 1 m = 20 mm  -> scale 1:50

const PX0 = 45; // page X ของขอบบ้านด้านซ้าย
const PY0 = 58; // page Y ของขอบบ้านด้านบน (เหนือ)
const XMIN = -(GRID.cols * GRID.cell) / 2;
const ZMIN = -(GRID.rows * GRID.cell) / 2;

const sx = (x) => PX0 + (x - XMIN) * MM_PER_M;
const sy = (z) => PY0 + (z - ZMIN) * MM_PER_M;

const T = WALL.thickness;
const T_PAGE = T * MM_PER_M;
const DOOR = { width: 0.95 };

const HOUSE_W_MM = GRID.cols * GRID.cell * MM_PER_M; // 210
const HOUSE_D_MM = GRID.rows * GRID.cell * MM_PER_M; // 180

const COLOR = {
  wall: "#121212",
  door: "#2f2f2f",
  window: "#3b6ea5",
  furniture: "#a9afb7",
  furnitureFill: "#f4f5f7",
  furnitureText: "#6d747d",
  text: "#111111",
  dim: "#565656",
  border: "#202020",
  titleLine: "#202020",
  north: "#111111",
};

// ---------------------------------------------------------------------------
// 3) Primitive buffer (ทุกอย่างเป็นพิกัด page mm, y ลง)
// ---------------------------------------------------------------------------
const prims = [];
const addRect = (x1, y1, x2, y2, opts = {}) => {
  if (x1 > x2) [x1, x2] = [x2, x1];
  if (y1 > y2) [y1, y2] = [y2, y1];
  prims.push({ type: "rect", x1, y1, x2, y2, ...opts });
};
const addLine = (x1, y1, x2, y2, opts = {}) =>
  prims.push({ type: "line", x1, y1, x2, y2, ...opts });
const addPoly = (pts, opts = {}) => prims.push({ type: "poly", pts, ...opts });
const addCircle = (x, y, r, opts = {}) =>
  prims.push({ type: "circle", x, y, r, ...opts });
const addText = (x, y, text, opts = {}) =>
  prims.push({ type: "text", x, y, text, ...opts });

// ---------------------------------------------------------------------------
// 4) ตารางห้อง (grid) + openings
// ---------------------------------------------------------------------------
const grid = Array.from({ length: GRID.rows }, () =>
  Array(GRID.cols).fill(null),
);
ROOMS.forEach((room) => {
  for (let r = room.row; r < room.row + room.rows; r += 1) {
    for (let c = room.col; c < room.col + room.cols; c += 1) {
      if (grid[r] && c < GRID.cols) grid[r][c] = room.id;
    }
  }
});

const openings = new Map();
["doors", "windows", "open"].forEach((kind) => {
  OPENINGS[kind].forEach((o) => openings.set(`${o.o}-${o.line}-${o.cell}`, kind));
});

const roomKind = (id) => ROOMS.find((r) => r.id === id)?.type ?? null;

// ---------------------------------------------------------------------------
// 5) ผนัง + ประตู + หน้าต่าง
// ---------------------------------------------------------------------------
function doorSwingH(r, c) {
  const above = r > 0 ? grid[r - 1][c] : null;
  const below = r < GRID.rows ? grid[r][c] : null;
  const aK = above ? roomKind(above) : null;
  const bK = below ? roomKind(below) : null;
  let dir = -1; // -1 = ขึ้น (เหนือ, -z), +1 = ลง (ใต้, +z)
  if (above && !below) dir = -1;
  else if (below && !above) dir = 1;
  else if (aK === "hallway" && bK !== "hallway") dir = 1;
  else if (bK === "hallway" && aK !== "hallway") dir = -1;
  return dir;
}

function doorSwingV(c, r) {
  const left = c > 0 ? grid[r][c - 1] : null;
  const right = c < GRID.cols ? grid[r][c] : null;
  const lK = left ? roomKind(left) : null;
  const rK = right ? roomKind(right) : null;
  let dir = -1; // -1 = ซ้าย (-x), +1 = ขวา (+x)
  if (left && !right) dir = -1;
  else if (right && !left) dir = 1;
  else if (lK === "hallway" && rK !== "hallway") dir = 1;
  else if (rK === "hallway" && lK !== "hallway") dir = -1;
  return dir;
}

function arcPoints(center, radius, a0, a1, steps = 18) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = a0 + ((a1 - a0) * i) / steps;
    pts.push([center.x + Math.cos(t) * radius, center.y + Math.sin(t) * radius]);
  }
  return pts;
}

function processHLine(r, c0, c1) {
  const zLine = ZMIN + r * GRID.cell;
  const yTop = sy(zLine - T / 2);
  const yBot = sy(zLine + T / 2);
  const ext = T_PAGE / 2;

  for (let c = c0; c <= c1; c += 1) {
    const kind = openings.get(`h-${r}-${c}`) ?? null;
    const px1 = sx(XMIN + c * GRID.cell);
    const px2 = sx(XMIN + (c + 1) * GRID.cell);
    const cxP = (px1 + px2) / 2;
    const a = c === c0 ? px1 - ext : px1;
    const b = c === c1 ? px2 + ext : px2;

    if (kind === "open") continue;

    if (kind === "door") {
      const dw = Math.min(DOOR.width, GRID.cell - 0.3) * MM_PER_M;
      const g1 = cxP - dw / 2;
      const g2 = cxP + dw / 2;
      if (g1 > a) addRect(a, yTop, g1, yBot, { layer: "WALL", fill: COLOR.wall });
      if (b > g2) addRect(g2, yTop, b, yBot, { layer: "WALL", fill: COLOR.wall });

      const dir = doorSwingH(r, c);
      const zLineP = (yTop + yBot) / 2;
      const hinge = { x: g1, y: zLineP };
      const openTip = { x: g1, y: zLineP + dir * dw };
      const closedTip = { x: g2, y: zLineP };
      addLine(hinge.x, hinge.y, openTip.x, openTip.y, {
        layer: "DOOR",
        color: COLOR.door,
        lw: 0.22,
      });
      const a0 = Math.atan2(closedTip.y - hinge.y, closedTip.x - hinge.x);
      const a1 = Math.atan2(openTip.y - hinge.y, openTip.x - hinge.x);
      addPoly(arcPoints(hinge, dw, a0, a1), {
        layer: "DOOR",
        color: COLOR.door,
        lw: 0.16,
      });
      continue;
    }

    if (kind === "window") {
      const winW = Math.max(0.4, GRID.cell - 0.5) * MM_PER_M;
      const g1 = cxP - winW / 2;
      const g2 = cxP + winW / 2;
      if (g1 > a) addRect(a, yTop, g1, yBot, { layer: "WALL", fill: COLOR.wall });
      if (b > g2) addRect(g2, yTop, b, yBot, { layer: "WALL", fill: COLOR.wall });
      [yTop, (yTop + yBot) / 2, yBot].forEach((yy) =>
        addLine(g1, yy, g2, yy, {
          layer: "WINDOW",
          color: COLOR.window,
          lw: 0.18,
        }),
      );
      continue;
    }

    addRect(a, yTop, b, yBot, { layer: "WALL", fill: COLOR.wall });
  }
}

function processVLine(c, r0, r1) {
  const xLine = XMIN + c * GRID.cell;
  const x1 = sx(xLine - T / 2);
  const x2 = sx(xLine + T / 2);
  const ext = T_PAGE / 2;

  for (let r = r0; r <= r1; r += 1) {
    const kind = openings.get(`v-${c}-${r}`) ?? null;
    const py1 = sy(ZMIN + r * GRID.cell);
    const py2 = sy(ZMIN + (r + 1) * GRID.cell);
    const cyP = (py1 + py2) / 2;
    const a = r === r0 ? py1 - ext : py1;
    const b = r === r1 ? py2 + ext : py2;

    if (kind === "open") continue;

    if (kind === "door") {
      const dw = Math.min(DOOR.width, GRID.cell - 0.3) * MM_PER_M;
      const g1 = cyP - dw / 2;
      const g2 = cyP + dw / 2;
      if (g1 > a) addRect(x1, a, x2, g1, { layer: "WALL", fill: COLOR.wall });
      if (b > g2) addRect(x1, g2, x2, b, { layer: "WALL", fill: COLOR.wall });

      const dir = doorSwingV(c, r);
      const xLineP = (x1 + x2) / 2;
      const hinge = { x: xLineP, y: g1 };
      const openTip = { x: xLineP + dir * dw, y: g1 };
      const closedTip = { x: xLineP, y: g2 };
      addLine(hinge.x, hinge.y, openTip.x, openTip.y, {
        layer: "DOOR",
        color: COLOR.door,
        lw: 0.22,
      });
      const a0 = Math.atan2(closedTip.y - hinge.y, closedTip.x - hinge.x);
      const a1 = Math.atan2(openTip.y - hinge.y, openTip.x - hinge.x);
      addPoly(arcPoints(hinge, dw, a0, a1), {
        layer: "DOOR",
        color: COLOR.door,
        lw: 0.16,
      });
      continue;
    }

    if (kind === "window") {
      const winW = Math.max(0.4, GRID.cell - 0.5) * MM_PER_M;
      const g1 = cyP - winW / 2;
      const g2 = cyP + winW / 2;
      if (g1 > a) addRect(x1, a, x2, g1, { layer: "WALL", fill: COLOR.wall });
      if (b > g2) addRect(x1, g2, x2, b, { layer: "WALL", fill: COLOR.wall });
      [x1, (x1 + x2) / 2, x2].forEach((xx) =>
        addLine(xx, g1, xx, g2, {
          layer: "WINDOW",
          color: COLOR.window,
          lw: 0.18,
        }),
      );
      continue;
    }

    addRect(x1, a, x2, b, { layer: "WALL", fill: COLOR.wall });
  }
}

// horizontal walls
for (let r = 0; r <= GRID.rows; r += 1) {
  let c = 0;
  while (c < GRID.cols) {
    const isBoundary =
      (r > 0 ? grid[r - 1][c] : null) !== (r < GRID.rows ? grid[r][c] : null);
    if (!isBoundary) {
      c += 1;
      continue;
    }
    const c0 = c;
    while (c < GRID.cols) {
      const b =
        (r > 0 ? grid[r - 1][c] : null) !== (r < GRID.rows ? grid[r][c] : null);
      if (!b) break;
      c += 1;
    }
    processHLine(r, c0, c - 1);
  }
}

// vertical walls
for (let c = 0; c <= GRID.cols; c += 1) {
  let r = 0;
  while (r < GRID.rows) {
    const isBoundary =
      (c > 0 ? grid[r][c - 1] : null) !== (c < GRID.cols ? grid[r][c] : null);
    if (!isBoundary) {
      r += 1;
      continue;
    }
    const r0 = r;
    while (r < GRID.rows) {
      const b =
        (c > 0 ? grid[r][c - 1] : null) !== (c < GRID.cols ? grid[r][c] : null);
      if (!b) break;
      r += 1;
    }
    processVLine(c, r0, r - 1);
  }
}

// ---------------------------------------------------------------------------
// 6) เฟอร์นิเจอร์ (อ้างอิงตำแหน่งจาก furniture.jsx, local ต่อห้อง)
// ---------------------------------------------------------------------------
const FURNITURE = {
  living: [
    { k: "rect", lx: -3.2, lz: 0.15, w: 3.8, d: 2.2, rug: true, label: "RUG" },
    { k: "rect", lx: -3.4, lz: 0.7, w: 2.6, d: 0.9, label: "SOFA" },
    { k: "rect", lx: -3.4, lz: -0.35, w: 1.4, d: 0.7, label: "COFFEE TBL" },
    { k: "rect", lx: -3.5, lz: -1.42, w: 2.4, d: 0.4, label: "TV" },
    { k: "rect", lx: 3.6, lz: -1.24, w: 2.2, d: 0.4, label: "SIDEBOARD" },
    { k: "circle", lx: -4.85, lz: -1.2, r: 0.2 },
    { k: "circle", lx: 4.8, lz: 1.1, r: 0.2 },
  ],
  kitchen: [
    { k: "rect", lx: 0, lz: -1.9, w: 2.6, d: 0.6, label: "COUNTER" },
    { k: "rect", lx: -1.15, lz: -1.4, w: 0.55, d: 1.2, label: "CAB" },
    { k: "rect", lx: -1.05, lz: 1.75, w: 0.7, d: 0.7, label: "FRIDGE" },
    { k: "rect", lx: 0.1, lz: 0.2, w: 1.3, d: 0.6, label: "ISLAND" },
    { k: "circle", lx: -0.25, lz: 0.95, r: 0.18 },
    { k: "circle", lx: 0.45, lz: 0.95, r: 0.18 },
  ],
  bathroom: [
    { k: "rect", lx: -0.55, lz: -1.75, w: 1.8, d: 0.9, inner: true, label: "TUB" },
    { k: "rect", lx: 0.97, lz: -1.7, w: 0.95, d: 0.95, cross: true, label: "SHOWER" },
    { k: "rect", lx: -1.17, lz: 1.35, w: 0.52, d: 1.2, label: "VANITY" },
    { k: "circle", lx: 1.2, lz: 0.3, r: 0.2 },
    { k: "rect", lx: 1.2, lz: 0.3, w: 0.5, d: 0.7, label: "WC" },
    { k: "rect", lx: 0, lz: 0.5, w: 0.8, d: 0.5, rug: true, label: "MAT" },
  ],
  hallway: [
    { k: "rect", lx: 0, lz: 0, w: 8.0, d: 0.5, rug: true, label: "RUG" },
    { k: "rect", lx: 0, lz: -0.52, w: 1.4, d: 0.34, label: "CONSOLE" },
    { k: "rect", lx: -4, lz: 0.52, w: 1.0, d: 0.35, label: "SHOE CAB" },
    { k: "circle", lx: 4.8, lz: 0.5, r: 0.2 },
  ],
};

const ROOM_LABEL_OFFSET = {
  kitchen: { dx: 0, dz: 0.85 },
};

function drawFurniture() {
  ROOMS.forEach((room) => {
    const items = FURNITURE[room.type];
    if (!items) return;
    const b = roomBounds(room);

    items.forEach((it) => {
      const wx = b.cx + it.lx;
      const wz = b.cz + it.lz;

      if (it.k === "circle") {
        addCircle(sx(wx), sy(wz), it.r * MM_PER_M, {
          layer: "FURNITURE",
          color: COLOR.furniture,
          lw: 0.18,
        });
        return;
      }

      const x1 = sx(wx - it.w / 2);
      const x2 = sx(wx + it.w / 2);
      const y1 = sy(wz - it.d / 2);
      const y2 = sy(wz + it.d / 2);

      addRect(x1, y1, x2, y2, {
        layer: "FURNITURE",
        fill: it.rug ? "#fbfbfc" : COLOR.furnitureFill,
        stroke: COLOR.furniture,
        lw: 0.18,
        dash: it.rug ? [1.2, 0.8] : null,
      });

      if (it.inner) {
        const ip = 0.12 * MM_PER_M;
        addRect(x1 + ip, y1 + ip, x2 - ip, y2 - ip, {
          layer: "FURNITURE",
          color: COLOR.furniture,
          lw: 0.15,
        });
      }
      if (it.cross) {
        addLine(x1, y1, x2, y2, { layer: "FURNITURE", color: COLOR.furniture, lw: 0.14 });
        addLine(x2, y1, x1, y2, { layer: "FURNITURE", color: COLOR.furniture, lw: 0.14 });
      }
      if (it.label) {
        addText((x1 + x2) / 2, (y1 + y2) / 2, it.label, {
          layer: "FURNITURE_TEXT",
          color: COLOR.furnitureText,
          size: 1.35,
          anchor: "middle",
        });
      }
    });
  });
}
drawFurniture();

// ---------------------------------------------------------------------------
// 7) ป้ายชื่อห้อง + พื้นที่
// ---------------------------------------------------------------------------
ROOMS.forEach((room) => {
  const b = roomBounds(room);
  const off = ROOM_LABEL_OFFSET[room.type] ?? { dx: 0, dz: 0 };
  const cxP = sx(b.cx + off.dx);
  const cyP = sy(b.cz + off.dz);
  const area = room.cols * GRID.cell * (room.rows * GRID.cell);

  addText(cxP, cyP - 1.6, room.name.toUpperCase(), {
    layer: "TEXT",
    color: COLOR.text,
    size: 3.0,
    bold: true,
    anchor: "middle",
  });
  addText(cxP, cyP + 2.6, `${area.toFixed(2)} m²`, {
    layer: "TEXT",
    color: COLOR.dim,
    size: 2.0,
    anchor: "middle",
  });
});

// ---------------------------------------------------------------------------
// 8) มิติ (dimension chains + overall)
// ---------------------------------------------------------------------------
const DIM_TOP_CHAIN = 50;
const DIM_TOP_TOTAL = 40;
const DIM_LEFT_CHAIN = 38;
const DIM_LEFT_TOTAL = 28;
const WALL_TOP_Y = PY0;
const WALL_LEFT_X = PX0;

function tick(x, y) {
  addLine(x - 1.0, y + 1.0, x + 1.0, y - 1.0, {
    layer: "DIM",
    color: COLOR.dim,
    lw: 0.2,
  });
}

function dimH(x1, x2, yDim, label, extensionFromY) {
  addLine(x1, extensionFromY, x1, yDim - 1.2, {
    layer: "DIM",
    color: COLOR.dim,
    lw: 0.13,
  });
  addLine(x2, extensionFromY, x2, yDim - 1.2, {
    layer: "DIM",
    color: COLOR.dim,
    lw: 0.13,
  });
  addLine(x1, yDim, x2, yDim, { layer: "DIM", color: COLOR.dim, lw: 0.18 });
  tick(x1, yDim);
  tick(x2, yDim);
  addText((x1 + x2) / 2, yDim - 1.6, label, {
    layer: "DIM_TEXT",
    color: COLOR.dim,
    size: 2.2,
    anchor: "middle",
  });
}

function dimV(y1, y2, xDim, label, extensionFromX) {
  addLine(extensionFromX, y1, xDim - 1.2, y1, {
    layer: "DIM",
    color: COLOR.dim,
    lw: 0.13,
  });
  addLine(extensionFromX, y2, xDim - 1.2, y2, {
    layer: "DIM",
    color: COLOR.dim,
    lw: 0.13,
  });
  addLine(xDim, y1, xDim, y2, { layer: "DIM", color: COLOR.dim, lw: 0.18 });
  tick(xDim, y1);
  tick(xDim, y2);
  addText(xDim - 1.6, (y1 + y2) / 2, label, {
    layer: "DIM_TEXT",
    color: COLOR.dim,
    size: 2.2,
    anchor: "middle",
    rot: -90,
  });
}

const colX = (c) => sx(XMIN + c * GRID.cell);
const rowY = (r) => sy(ZMIN + r * GRID.cell);

// top chain: 0-3 | 3-5 | 5-7
dimH(colX(0), colX(3), DIM_TOP_CHAIN, "4.50", WALL_TOP_Y);
dimH(colX(3), colX(5), DIM_TOP_CHAIN, "3.00", WALL_TOP_Y);
dimH(colX(5), colX(7), DIM_TOP_CHAIN, "3.00", WALL_TOP_Y);
dimH(colX(0), colX(7), DIM_TOP_TOTAL, "10.50", DIM_TOP_CHAIN);

// left chain: 0-3 | 3-4 | 4-6
dimV(rowY(0), rowY(3), DIM_LEFT_CHAIN, "4.50", WALL_LEFT_X);
dimV(rowY(3), rowY(4), DIM_LEFT_CHAIN, "1.50", WALL_LEFT_X);
dimV(rowY(4), rowY(6), DIM_LEFT_CHAIN, "3.00", WALL_LEFT_X);
dimV(rowY(0), rowY(6), DIM_LEFT_TOTAL, "9.00", DIM_LEFT_CHAIN);

// ---------------------------------------------------------------------------
// 9) Sheet: กรอบ, title block, north arrow, notes, room schedule, scale bar
// ---------------------------------------------------------------------------
const BORDER = { x1: 8, y1: 8, x2: PAGE_W - 8, y2: PAGE_H - 8 };

addRect(BORDER.x1, BORDER.y1, BORDER.x2, BORDER.y2, {
  layer: "BORDER",
  color: COLOR.border,
  lw: 0.7,
});
addRect(BORDER.x1 + 2, BORDER.y1 + 2, BORDER.x2 - 2, BORDER.y2 - 2, {
  layer: "BORDER",
  color: COLOR.border,
  lw: 0.25,
});

// --- North arrow -----------------------------------------------------------
const NX = 366;
const NY = 68;
addCircle(NX, NY, 8, { layer: "BORDER", color: COLOR.north, lw: 0.3 });
addCircle(NX, NY, 0.6, { layer: "BORDER", color: COLOR.north, fill: COLOR.north, lw: 0 });
addPoly(
  [
    [NX, NY - 7],
    [NX - 2.4, NY + 1.6],
    [NX, NY + 0.6],
    [NX + 2.4, NY + 1.6],
  ],
  { layer: "BORDER", closed: true, fill: COLOR.north, color: COLOR.north, lw: 0.2 },
);
addText(NX, NY - 11.2, "N", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 3.2,
  bold: true,
  anchor: "middle",
});

// --- Notes -----------------------------------------------------------------
const NOTE_X = 276;
let noteY = 96;
addText(NOTE_X, noteY, "NOTES", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.6,
  bold: true,
});
noteY += 5;
[
  "1. ALL DIMENSIONS IN METERS.",
  "2. DRAWING DERIVED FROM 3D MODEL.",
  "3. WALL THICKNESS 0.12 m.",
  "4. CEILING HEIGHT 2.60 m.",
  "5. SCALE 1:50 @ A3.",
].forEach((line) => {
  addText(NOTE_X, noteY, line, {
    layer: "TITLE_TEXT",
    color: COLOR.text,
    size: 2.0,
  });
  noteY += 4.2;
});

// --- Room schedule ---------------------------------------------------------
const SCH = { x1: 276, x2: 406, y1: 136, head: 142, rowH: 8 };
const schRows = ROOMS.map((room) => ({
  name: ROOM_TYPES[room.type]?.label ?? room.name,
  area: room.cols * GRID.cell * (room.rows * GRID.cell),
}));
const totalArea = schRows.reduce((s, r) => s + r.area, 0);
const schBottom = SCH.head + (schRows.length + 1) * SCH.rowH;

addText(SCH.x1, SCH.y1, "ROOM SCHEDULE", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.6,
  bold: true,
});
addRect(SCH.x1, SCH.head, SCH.x2, schBottom, {
  layer: "BORDER",
  color: COLOR.titleLine,
  lw: 0.3,
});
addLine(SCH.x1, SCH.head + SCH.rowH, SCH.x2, SCH.head + SCH.rowH, {
  layer: "BORDER",
  color: COLOR.titleLine,
  lw: 0.3,
});
addLine(SCH.x2 - 34, SCH.head, SCH.x2 - 34, schBottom, {
  layer: "BORDER",
  color: COLOR.titleLine,
  lw: 0.3,
});
addText(SCH.x1 + 3, SCH.head + SCH.rowH / 2, "ROOM", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
  bold: true,
});
addText(SCH.x2 - 17, SCH.head + SCH.rowH / 2, "AREA (m²)", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
  bold: true,
  anchor: "middle",
});
schRows.forEach((row, i) => {
  const y = SCH.head + SCH.rowH * (i + 1) + SCH.rowH / 2;
  addText(SCH.x1 + 3, y, row.name, {
    layer: "TITLE_TEXT",
    color: COLOR.text,
    size: 2.0,
  });
  addText(SCH.x2 - 17, y, row.area.toFixed(2), {
    layer: "TITLE_TEXT",
    color: COLOR.text,
    size: 2.0,
    anchor: "middle",
  });
});
const totalY = SCH.head + SCH.rowH * (schRows.length + 1) + SCH.rowH / 2;
addText(SCH.x1 + 3, totalY, "TOTAL", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
  bold: true,
});
addText(SCH.x2 - 17, totalY, totalArea.toFixed(2), {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
  bold: true,
  anchor: "middle",
});

// --- Scale bar -------------------------------------------------------------
const SB = { x: 276, y: 216, seg: MM_PER_M, segs: 5, h: 2.6 };
addText(SB.x, SB.y - 4, "SCALE 1:50", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.2,
  bold: true,
});
for (let i = 0; i < SB.segs; i += 1) {
  const x1 = SB.x + i * SB.seg;
  addRect(x1, SB.y, x1 + SB.seg, SB.y + SB.h, {
    layer: "BORDER",
    fill: i % 2 === 0 ? COLOR.text : "#ffffff",
    stroke: COLOR.text,
    lw: 0.18,
  });
  addText(x1, SB.y + SB.h + 3, String(i), {
    layer: "TITLE_TEXT",
    color: COLOR.text,
    size: 1.7,
    anchor: "middle",
  });
}
addText(SB.x + SB.segs * SB.seg, SB.y + SB.h + 3, `${SB.segs} m`, {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 1.7,
  anchor: "middle",
});

// --- Title block -----------------------------------------------------------
const TB = { x1: 262, y1: 234, x2: BORDER.x2, y2: BORDER.y2 };
const tbDiv = [252, 272, 281];

addRect(TB.x1, TB.y1, TB.x2, TB.y2, {
  layer: "BORDER",
  color: COLOR.titleLine,
  lw: 0.5,
});
tbDiv.forEach((y) =>
  addLine(TB.x1, y, TB.x2, y, {
    layer: "BORDER",
    color: COLOR.titleLine,
    lw: 0.3,
  }),
);
addLine(TB.x2 - 52, 252, TB.x2 - 52, 272, {
  layer: "BORDER",
  color: COLOR.titleLine,
  lw: 0.3,
});

const today = new Date().toISOString().slice(0, 10);

addText(TB.x1 + 4, TB.y1 + 5.5, "SMART HOME", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 3.6,
  bold: true,
});
addText(TB.x1 + 4, TB.y1 + 11, "V-ROOM IoT SYNC — EMBEDDED PROJECT", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 1.9,
});
addText(TB.x1 + 4, TB.y1 + 15.6, "DWG: SH-01", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 1.8,
});

addText(TB.x1 + 4, 262.5, "GROUND FLOOR PLAN", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 5.0,
  bold: true,
});
addText(TB.x2 - 4, 259, "SCALE", {
  layer: "TITLE_TEXT",
  color: COLOR.dim,
  size: 1.8,
  anchor: "end",
});
addText(TB.x2 - 4, 265, "1:50", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 3.4,
  bold: true,
  anchor: "end",
});

addText(TB.x1 + 4, 276.5, `DATE: ${today}`, {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
});
addText(TB.x2 - 4, 276.5, "UNIT: METERS", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
  anchor: "end",
});
addText(TB.x1 + 4, 285, "SHEET: A3", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
});
addText((TB.x1 + TB.x2) / 2, 285, "REV: 0", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
  anchor: "middle",
});
addText(TB.x2 - 4, 285, "DRAWN: AI", {
  layer: "TITLE_TEXT",
  color: COLOR.text,
  size: 2.0,
  anchor: "end",
});

// ---------------------------------------------------------------------------
// 10) Renderers
// ---------------------------------------------------------------------------
const xmlEscape = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const fmt = (n) => (Math.round(n * 1000) / 1000).toString();

function renderSVG() {
  const out = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}mm" height="${PAGE_H}mm" viewBox="0 0 ${PAGE_W} ${PAGE_H}">`,
  );
  out.push(`<rect x="0" y="0" width="${PAGE_W}" height="${PAGE_H}" fill="#ffffff"/>`);

  prims.forEach((p) => {
    if (p.type === "rect") {
      const w = p.x2 - p.x1;
      const h = p.y2 - p.y1;
      const attrs = [
        `x="${fmt(p.x1)}"`,
        `y="${fmt(p.y1)}"`,
        `width="${fmt(w)}"`,
        `height="${fmt(h)}"`,
        `fill="${p.fill ?? "none"}"`,
        `stroke="${p.stroke ?? p.color ?? "none"}"`,
        `stroke-width="${fmt(p.lw ?? 0.2)}"`,
        p.dash ? `stroke-dasharray="${p.dash.map(fmt).join(" ")}"` : "",
      ].filter(Boolean);
      out.push(`<rect ${attrs.join(" ")}/>`);
    } else if (p.type === "line") {
      const attrs = [
        `x1="${fmt(p.x1)}"`,
        `y1="${fmt(p.y1)}"`,
        `x2="${fmt(p.x2)}"`,
        `y2="${fmt(p.y2)}"`,
        `stroke="${p.color}"`,
        `stroke-width="${fmt(p.lw ?? 0.2)}"`,
        `stroke-linecap="round"`,
        p.dash ? `stroke-dasharray="${p.dash.map(fmt).join(" ")}"` : "",
      ].filter(Boolean);
      out.push(`<line ${attrs.join(" ")}/>`);
    } else if (p.type === "poly") {
      const pts = p.pts.map((q) => `${fmt(q[0])},${fmt(q[1])}`).join(" ");
      const tag = p.closed ? "polygon" : "polyline";
      const attrs = [
        `points="${pts}"`,
        `fill="${p.fill ?? "none"}"`,
        `stroke="${p.color ?? "none"}"`,
        `stroke-width="${fmt(p.lw ?? 0.2)}"`,
        `stroke-linecap="round"`,
        `stroke-linejoin="round"`,
      ];
      out.push(`<${tag} ${attrs.join(" ")}/>`);
    } else if (p.type === "circle") {
      const attrs = [
        `cx="${fmt(p.x)}"`,
        `cy="${fmt(p.y)}"`,
        `r="${fmt(p.r)}"`,
        `fill="${p.fill ?? "none"}"`,
        `stroke="${p.color ?? "none"}"`,
        `stroke-width="${fmt(p.lw ?? 0.2)}"`,
      ];
      out.push(`<circle ${attrs.join(" ")}/>`);
    } else if (p.type === "text") {
      const anchor = p.anchor ?? "start";
      const transform = p.rot
        ? ` transform="rotate(${fmt(p.rot)} ${fmt(p.x)} ${fmt(p.y)})"`
        : "";
      out.push(
        `<text x="${fmt(p.x)}" y="${fmt(p.y)}" font-family="Arial, Helvetica, sans-serif" font-size="${fmt(
          p.size,
        )}" fill="${p.color}" ${p.bold ? 'font-weight="700"' : 'font-weight="400"'} text-anchor="${anchor}" dominant-baseline="middle"${transform}>${xmlEscape(
          p.text,
        )}</text>`,
      );
    }
  });

  out.push("</svg>");
  return out.join("\n");
}

// --- PDF -------------------------------------------------------------------
const K = 72 / 25.4; // mm -> pt
const hexToRgb = (hex) => {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [
    parseInt(v.slice(0, 2), 16) / 255,
    parseInt(v.slice(2, 4), 16) / 255,
    parseInt(v.slice(4, 6), 16) / 255,
  ];
};
const pdfRgb = (c, stroke) =>
  `${fmt(hexToRgb(c)[0])} ${fmt(hexToRgb(c)[1])} ${fmt(hexToRgb(c)[2])} ${stroke ? "RG" : "rg"}`;
const pdfEscape = (s) =>
  String(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
const textWidthMM = (s, size, bold) => s.length * size * (bold ? 0.6 : 0.54);

function pdfText(p) {
  const sizeP = p.size * K;
  const font = p.bold ? "/F2" : "/F1";
  const theta = (-(p.rot ?? 0) * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const ax = p.x * K;
  const ay = (PAGE_H - p.y) * K;
  const w = textWidthMM(p.text, p.size, p.bold) * K;
  let off = 0;
  if (p.anchor === "middle") off = -w / 2;
  else if (p.anchor === "end" || p.anchor === "right") off = -w;
  const ux = cos;
  const uy = sin;
  const vx = -sin;
  const vy = cos;
  const ox = ax + ux * off + vx * (-0.34 * sizeP);
  const oy = ay + uy * off + vy * (-0.34 * sizeP);
  return [
    "BT",
    `${font} ${fmt(sizeP)} Tf`,
    pdfRgb(p.color, false),
    `${fmt(cos)} ${fmt(sin)} ${fmt(-sin)} ${fmt(cos)} ${fmt(ox)} ${fmt(oy)} Tm`,
    `(${pdfEscape(p.text)}) Tj`,
    "ET",
  ].join("\n");
}

function renderPDFContent() {
  const ops = [];
  ops.push(`1 1 1 rg 0 0 ${fmt(PAGE_W * K)} ${fmt(PAGE_H * K)} re f`);

  const X = (x) => x * K;
  const Y = (y) => (PAGE_H - y) * K;

  prims.forEach((p) => {
    if (p.type === "rect") {
      const w = (p.x2 - p.x1) * K;
      const h = (p.y2 - p.y1) * K;
      const x = X(p.x1);
      const y = Y(p.y2);
      const strokeColor = p.stroke ?? p.color;
      if (p.fill) ops.push(pdfRgb(p.fill, false));
      if (strokeColor) ops.push(pdfRgb(strokeColor, true));
      ops.push(`${fmt(p.lw ?? 0.2)} w`);
      if (p.dash) ops.push(`[${p.dash.map((d) => fmt(d * K)).join(" ")}] 0 d`);
      else ops.push("[] 0 d");
      ops.push(`${fmt(x)} ${fmt(y)} ${fmt(w)} ${fmt(h)} re`);
      if (p.fill && strokeColor) ops.push("B");
      else if (p.fill) ops.push("f");
      else ops.push("S");
    } else if (p.type === "line") {
      ops.push(pdfRgb(p.color, true));
      ops.push(`${fmt(p.lw ?? 0.2)} w`);
      if (p.dash) ops.push(`[${p.dash.map((d) => fmt(d * K)).join(" ")}] 0 d`);
      else ops.push("[] 0 d");
      ops.push(`${fmt(X(p.x1))} ${fmt(Y(p.y1))} m ${fmt(X(p.x2))} ${fmt(Y(p.y2))} l S`);
    } else if (p.type === "poly") {
      if (p.fill) ops.push(pdfRgb(p.fill, false));
      if (p.color) ops.push(pdfRgb(p.color, true));
      ops.push(`${fmt(p.lw ?? 0.2)} w`);
      ops.push("[] 0 d");
      p.pts.forEach((q, i) => {
        ops.push(`${fmt(X(q[0]))} ${fmt(Y(q[1]))} ${i === 0 ? "m" : "l"}`);
      });
      if (p.closed) ops.push("h");
      if (p.fill && p.color) ops.push("B");
      else if (p.fill) ops.push("f");
      else ops.push("S");
    } else if (p.type === "circle") {
      const n = 40;
      const cx = X(p.x);
      const cy = Y(p.y);
      const r = p.r * K;
      if (p.fill) ops.push(pdfRgb(p.fill, false));
      if (p.color) ops.push(pdfRgb(p.color, true));
      ops.push(`${fmt(p.lw ?? 0.2)} w`);
      ops.push("[] 0 d");
      for (let i = 0; i <= n; i += 1) {
        const t = (i / n) * Math.PI * 2;
        const px = cx + Math.cos(t) * r;
        const py = cy + Math.sin(t) * r;
        ops.push(`${fmt(px)} ${fmt(py)} ${i === 0 ? "m" : "l"}`);
      }
      ops.push("h");
      if (p.fill && p.color) ops.push("B");
      else if (p.fill) ops.push("f");
      else ops.push("S");
    } else if (p.type === "text") {
      ops.push(pdfText(p));
    }
  });

  return ops.join("\n");
}

function buildPDF() {
  const content = renderPDFContent();
  const contentBuf = Buffer.from(content, "latin1");
  const mediaW = PAGE_W * K;
  const mediaH = PAGE_H * K;

  const objects = [];
  objects.push(`<< /Type /Catalog /Pages 2 0 R >>`);
  objects.push(`<< /Type /Pages /Kids [3 0 R] /Count 1 >>`);
  objects.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(mediaW)} ${fmt(
      mediaH,
    )}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
  );
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`);
  objects.push(`<< /Length ${contentBuf.length} >>\nstream\n${content}\nendstream`);

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += `0000000000 65535 f \n`;
  offsets.forEach((off) => {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  pdf += `startxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

// --- DXF -------------------------------------------------------------------
const DXF_LAYERS = [
  { name: "BORDER", color: 8 },
  { name: "WALL", color: 7 },
  { name: "DOOR", color: 4 },
  { name: "WINDOW", color: 5 },
  { name: "FURNITURE", color: 8 },
  { name: "FURNITURE_TEXT", color: 8 },
  { name: "TEXT", color: 7 },
  { name: "DIM", color: 8 },
  { name: "DIM_TEXT", color: 8 },
  { name: "TITLE_TEXT", color: 7 },
];

function dxfX(x) {
  return x;
}
function dxfY(y) {
  return PAGE_H - y;
}

function dxfLine(x1, y1, x2, y2, layer, dashed) {
  return [
    "0",
    "LINE",
    "8",
    layer,
    ...(dashed ? ["6", "DASHED"] : []),
    "10",
    fmt(dxfX(x1)),
    "20",
    fmt(dxfY(y1)),
    "30",
    "0",
    "11",
    fmt(dxfX(x2)),
    "21",
    fmt(dxfY(y2)),
    "31",
    "0",
  ].join("\n");
}

function dxfSolid(x1, y1, x2, y2, layer) {
  const p = [
    [x1, dxfY(y1)],
    [x2, dxfY(y1)],
    [x1, dxfY(y2)],
    [x2, dxfY(y2)],
  ];
  const codes = ["10", "11", "12", "13"];
  const out = ["0", "SOLID", "8", layer];
  p.forEach((pt, i) => {
    out.push(codes[i], fmt(pt[0]), "2" + codes[i][1], fmt(pt[1]), "3" + codes[i][1], "0");
  });
  return out.join("\n");
}

function dxfCircle(x, y, r, layer) {
  return [
    "0",
    "CIRCLE",
    "8",
    layer,
    "10",
    fmt(dxfX(x)),
    "20",
    fmt(dxfY(y)),
    "30",
    "0",
    "40",
    fmt(r),
  ].join("\n");
}

function dxfText(p) {
  let hjust = 0;
  if (p.anchor === "middle") hjust = 1;
  else if (p.anchor === "end" || p.anchor === "right") hjust = 2;
  const rot = -(p.rot ?? 0);
  const x = fmt(dxfX(p.x));
  const y = fmt(dxfY(p.y));
  return [
    "0",
    "TEXT",
    "8",
    p.layer === "DIM_TEXT" ? "DIM_TEXT" : p.layer,
    "7",
    "STANDARD",
    "10",
    x,
    "20",
    y,
    "30",
    "0",
    "40",
    fmt(p.size),
    "1",
    p.text,
    "50",
    fmt(rot),
    "72",
    String(hjust),
    "73",
    "2",
    "11",
    x,
    "21",
    y,
    "31",
    "0",
  ].join("\n");
}

function buildDXF() {
  const out = [];
  out.push("0", "SECTION", "2", "HEADER");
  out.push("9", "$ACADVER", "1", "AC1009");
  out.push("9", "$INSUNITS", "70", "4");
  out.push("9", "$DWGCODEPAGE", "3", "ANSI_1252");
  out.push("0", "ENDSEC");

  out.push("0", "SECTION", "2", "TABLES");

  // LTYPE
  out.push("0", "TABLE", "2", "LTYPE", "70", "2");
  out.push(
    "0",
    "LTYPE",
    "2",
    "CONTINUOUS",
    "70",
    "0",
    "3",
    "Solid line",
    "72",
    "65",
    "73",
    "0",
    "40",
    "0.0",
  );
  out.push(
    "0",
    "LTYPE",
    "2",
    "DASHED",
    "70",
    "0",
    "3",
    "Dashed __ __",
    "72",
    "65",
    "73",
    "2",
    "40",
    "0.9",
    "49",
    "0.6",
    "49",
    "-0.3",
  );
  out.push("0", "ENDTAB");

  // LAYER
  out.push("0", "TABLE", "2", "LAYER", "70", String(DXF_LAYERS.length));
  DXF_LAYERS.forEach((l) => {
    out.push("0", "LAYER", "2", l.name, "70", "0", "62", String(l.color), "6", "CONTINUOUS");
  });
  out.push("0", "ENDTAB");

  // STYLE
  out.push("0", "TABLE", "2", "STYLE", "70", "1");
  out.push(
    "0",
    "STYLE",
    "2",
    "STANDARD",
    "70",
    "0",
    "40",
    "0.0",
    "41",
    "1.0",
    "50",
    "0.0",
    "71",
    "0",
    "42",
    "2.5",
    "3",
    "txt",
    "4",
    "",
  );
  out.push("0", "ENDTAB");

  out.push("0", "ENDSEC");
  out.push("0", "SECTION", "2", "ENTITIES");

  prims.forEach((p) => {
    if (p.type === "rect") {
      const strokeColor = p.stroke ?? p.color;
      const isFurniture = p.layer === "FURNITURE";
      if (p.fill && !isFurniture) {
        out.push(dxfSolid(p.x1, p.y1, p.x2, p.y2, p.layer));
      }
      if (strokeColor) {
        const dashed = Boolean(p.dash);
        out.push(dxfLine(p.x1, p.y1, p.x2, p.y1, p.layer, dashed));
        out.push(dxfLine(p.x2, p.y1, p.x2, p.y2, p.layer, dashed));
        out.push(dxfLine(p.x2, p.y2, p.x1, p.y2, p.layer, dashed));
        out.push(dxfLine(p.x1, p.y2, p.x1, p.y1, p.layer, dashed));
      }
    } else if (p.type === "line") {
      out.push(dxfLine(p.x1, p.y1, p.x2, p.y2, p.layer, Boolean(p.dash)));
    } else if (p.type === "poly") {
      for (let i = 0; i < p.pts.length - 1; i += 1) {
        out.push(
          dxfLine(
            p.pts[i][0],
            p.pts[i][1],
            p.pts[i + 1][0],
            p.pts[i + 1][1],
            p.layer,
            false,
          ),
        );
      }
      if (p.closed && p.pts.length > 2) {
        const a = p.pts[p.pts.length - 1];
        const b = p.pts[0];
        out.push(dxfLine(a[0], a[1], b[0], b[1], p.layer, false));
      }
    } else if (p.type === "circle") {
      out.push(dxfCircle(p.x, p.y, p.r, p.layer));
    } else if (p.type === "text") {
      out.push(dxfText(p));
    }
  });

  out.push("0", "ENDSEC");
  out.push("0", "EOF");
  return out.join("\n") + "\n";
}

// ---------------------------------------------------------------------------
// 11) เขียนไฟล์
// ---------------------------------------------------------------------------
const base = "SmartHome_FloorPlan_A3";
const files = [
  [`${base}.svg`, renderSVG()],
  [`${base}.pdf`, buildPDF()],
  [`${base}.dxf`, buildDXF()],
];

files.forEach(([name, data]) => {
  const full = path.join(PUBLIC, name);
  fs.writeFileSync(full, data);
  const bytes = Buffer.isBuffer(data) ? data.length : Buffer.byteLength(data);
  console.log(`wrote ${path.relative(ROOT, full)} (${bytes} bytes)`);
});

console.log(
  `plan: ${GRID.cols}x${GRID.rows} cells @ ${GRID.cell}m = ${HOUSE_W_MM}x${HOUSE_D_MM}mm @1:50, ${ROOMS.length} rooms, total ${totalArea.toFixed(2)} m2`,
);
