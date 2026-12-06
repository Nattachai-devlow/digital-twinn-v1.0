// src/components/overview/floorPlanData.js
//
// แก้ไฟล์นี้เพื่อให้ตรงกับแบบบ้านจริงของคุณ
// - GRID  : จำนวนช่อง (cols x rows) และขนาดต่อช่อง (เมตร)
// - ROOMS : แต่ละห้องอ้างอิงตำแหน่งเป็นช่อง (col,row) และขนาด (cols,rows)
//           เปลี่ยน name/type ได้ตาม text ที่เขียนไว้ในแบบ
// ระบบจะสร้างผนังอัตโนมัติจากขอบระหว่างห้อง (ไม่ต้องกำหนดผนังเอง)

export const GRID = { cols: 7, rows: 6, cell: 1.5 };

export const WALL = { height: 2.6, thickness: 0.12 };

export const ROOM_TYPES = {
  master_bedroom: { label: "Master Bedroom", color: "#8b5cf6" },
  bathroom: { label: "Bathroom", color: "#06b6d4" },
  hallway: { label: "Hallway", color: "#94a3b8" },
  living: { label: "Living Room", color: "#22c55e" },
  kitchen: { label: "Kitchen", color: "#f97316" },
};

export const ROOMS = [
  {
    id: "master",
    name: "Bedroom",
    type: "master_bedroom",
    col: 0,
    row: 0,
    cols: 3,
    rows: 3,
  },
  {
    id: "bath",
    name: "Bathroom",
    type: "bathroom",
    col: 3,
    row: 0,
    cols: 2,
    rows: 3,
  },
  {
    id: "kitchen",
    name: "Kitchen",
    type: "kitchen",
    col: 5,
    row: 0,
    cols: 2,
    rows: 3,
  },
  // Hallway เป็นเพียงทางเดินเชื่อมห้อง ไม่ได้ติดตั้งเซนเซอร์/ไม่ถูก monitor
  {
    id: "hall",
    name: "Hallway",
    type: "hallway",
    col: 0,
    row: 3,
    cols: 7,
    rows: 1,
    unmonitored: true,
  },
  {
    id: "living",
    name: "Living Room",
    type: "living",
    col: 0,
    row: 4,
    cols: 7,
    rows: 2,
  },
];

// ห้องที่ถูก monitor จริง (ตัดห้องที่เป็นทางเดินออก) — ใช้กับ legend / pins / analytics
export const MONITORED_ROOMS = ROOMS.filter((room) => !room.unmonitored);

// LED ทั้งหมดในระบบ (id ตรงกับ topic home/actuator/control/led/<id>)
export const LED_DEVICES = {
  1: { id: 1, label: "Main Ceiling", code: "L1", color: "warning", glow: "#ff8a65" },
  2: { id: 2, label: "Bathroom Light", code: "L2", color: "info", glow: "#22d3ee" },
  3: { id: 3, label: "Kitchen Light", code: "L3", color: "warning", glow: "#fbbf24" },
  4: { id: 4, label: "Living Light", code: "L4", color: "success", glow: "#4ade80" },
};

// LED ที่ควบคุมได้ประจำแต่ละห้อง
export const ROOM_LEDS = {
  master: [1],
  bath: [2],
  kitchen: [3],
  living: [4],
};

// อุปกรณ์ประจำแต่ละห้อง (ใช้แสดงใน info graphic)
// kind: "sensor" = อ่านค่า, "actuator" = สั่งงาน
export const ROOM_DEVICES = {
  master: [
    {
      id: "dht22",
      label: "DHT22 Temp/Hum",
      icon: "thermostat",
      kind: "sensor",
    },
    { id: "led1", label: "LED 1 · Main Ceiling", icon: "light", kind: "actuator" },
  ],
  bath: [
    {
      id: "dht22",
      label: "DHT22 Temp/Hum",
      icon: "thermostat",
      kind: "sensor",
    },
    { id: "hum", label: "Humidity Probe", icon: "water", kind: "sensor" },
    { id: "led2", label: "LED 2 · Bathroom Light", icon: "light", kind: "actuator" },
  ],
  kitchen: [
    {
      id: "dht22",
      label: "DHT22 Temp/Hum",
      icon: "thermostat",
      kind: "sensor",
    },
    { id: "mq2", label: "MQ-2 Gas/Smoke", icon: "gas", kind: "sensor" },
    { id: "led3", label: "LED 3 · Kitchen Light", icon: "light", kind: "actuator" },
  ],
  living: [
    {
      id: "dht22",
      label: "DHT22 Temp/Hum",
      icon: "thermostat",
      kind: "sensor",
    },
    { id: "ultrasonic", label: "Ultrasonic", icon: "distance", kind: "sensor" },
    { id: "led4", label: "LED 4 · Living Light", icon: "light", kind: "actuator" },
  ],
};

// โปรไฟล์ภูมิอากาศต่อห้อง: ใช้เป็น base/offset ของอุณหภูมิ-ความชื้น
// (เซนเซอร์ DHT22 จริงมีตัวเดียว จึงปรับค่าตามลักษณะการใช้งานของแต่ละห้อง)
export const ROOM_CLIMATE = {
  master: {
    baseTemp: 25.4,
    baseHum: 52,
    tempOffset: 0,
    humOffset: 0,
    tempRange: [23, 27],
    humRange: [45, 60],
  },
  bath: {
    baseTemp: 26.8,
    baseHum: 68,
    tempOffset: 1.2,
    humOffset: 14,
    tempRange: [25, 29],
    humRange: [60, 80],
  },
  kitchen: {
    baseTemp: 28.2,
    baseHum: 55,
    tempOffset: 2.4,
    humOffset: 2,
    tempRange: [26, 31],
    humRange: [45, 65],
  },
  living: {
    baseTemp: 25.9,
    baseHum: 53,
    tempOffset: 0.3,
    humOffset: 1,
    tempRange: [24, 28],
    humRange: [45, 60],
  },
};

export const HOUSE_SIZE = {
  width: GRID.cols * GRID.cell,
  depth: GRID.rows * GRID.cell,
};

// URL สตรีมกล้องหน้าบ้าน/หลังบ้าน — เปลี่ยนเป็นกล้องจริงได้ที่นี่
export const CCTV_STREAM_URLS = {
  front: "http://192.168.80.128:8889/cam1",
  back: "http://192.168.80.128:8889/cam2",
};

// กล้อง CCTV: local +Z (ตาม yaw) = ทิศที่กล้องมอง
export const CCTV_CAMERAS = [
  {
    id: "cctv_01",
    label: "CCTV_HOME_01",
    name: "FRONT YARD",
    position: [1.4, 2.32, HOUSE_SIZE.depth / 2 + 0.06],
    yaw: 0,
    streamUrl: CCTV_STREAM_URLS.front,
  },
  {
    id: "cctv_02",
    label: "CCTV_HOME_02",
    name: "BACK YARD",
    position: [-3, 2.32, -HOUSE_SIZE.depth / 2 - 0.06],
    yaw: Math.PI,
    streamUrl: CCTV_STREAM_URLS.back,
  },
];

export function roomBounds(room) {
  const { cols, rows, cell } = GRID;
  const worldW = cols * cell;
  const worldD = rows * cell;
  const x0 = -worldW / 2;
  const z0 = -worldD / 2;

  const minX = x0 + room.col * cell;
  const minZ = z0 + room.row * cell;
  const width = room.cols * cell;
  const depth = room.rows * cell;

  return {
    minX,
    maxX: minX + width,
    minZ,
    maxZ: minZ + depth,
    width,
    depth,
    cx: minX + width / 2,
    cz: minZ + depth / 2,
  };
}

// สร้างผนังจากขอบระหว่างห้อง (รวมแนวที่ต่อกันเป็นเส้นเดียวเพื่อลดจำนวน mesh)
export function buildWalls(rooms = ROOMS) {
  const { cols, rows, cell } = GRID;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));

  rooms.forEach((room) => {
    for (let r = room.row; r < room.row + room.rows; r += 1) {
      for (let c = room.col; c < room.col + room.cols; c += 1) {
        if (grid[r] && c < cols) grid[r][c] = room.id;
      }
    }
  });

  const worldW = cols * cell;
  const worldD = rows * cell;
  const x0 = -worldW / 2;
  const z0 = -worldD / 2;

  const walls = [];

  // ผนังแนวนอน (ตามแนวแกน X)
  for (let r = 0; r <= rows; r += 1) {
    let start = null;
    for (let c = 0; c < cols; c += 1) {
      const above = r > 0 ? grid[r - 1][c] : null;
      const below = r < rows ? grid[r][c] : null;
      const isWall = above !== below;
      if (isWall && start === null) start = c;
      if (!isWall && start !== null) {
        walls.push({
          key: `h-${r}-${start}-${c}`,
          orientation: "h",
          x: x0 + ((start + c) / 2) * cell,
          z: z0 + r * cell,
          length: (c - start) * cell,
        });
        start = null;
      }
    }
    if (start !== null) {
      walls.push({
        key: `h-${r}-${start}-${cols}`,
        orientation: "h",
        x: x0 + ((start + cols) / 2) * cell,
        z: z0 + r * cell,
        length: (cols - start) * cell,
      });
    }
  }

  // ผนังแนวตั้ง (ตามแนวแกน Z)
  for (let c = 0; c <= cols; c += 1) {
    let start = null;
    for (let r = 0; r < rows; r += 1) {
      const left = c > 0 ? grid[r][c - 1] : null;
      const right = c < cols ? grid[r][c] : null;
      const isWall = left !== right;
      if (isWall && start === null) start = r;
      if (!isWall && start !== null) {
        walls.push({
          key: `v-${c}-${start}-${r}`,
          orientation: "v",
          x: x0 + c * cell,
          z: z0 + ((start + r) / 2) * cell,
          length: (r - start) * cell,
        });
        start = null;
      }
    }
    if (start !== null) {
      walls.push({
        key: `v-${c}-${start}-${rows}`,
        orientation: "v",
        x: x0 + c * cell,
        z: z0 + ((start + rows) / 2) * cell,
        length: (rows - start) * cell,
      });
    }
  }

  return walls;
}

// ช่องเปิดผนัง (ประตู/หน้าต่าง/ช่องเปิดกว้าง) ระบุเป็นขอบกริด
// o: "h" = ผนังแนวนอน (line = แถวกริด, cell = คอลัมน์), "v" = ผนังแนวตั้ง (line = คอลัมน์กริด, cell = แถว)
export const OPENINGS = {
  doors: [
    { o: "h", line: 3, cell: 1 }, // Master -> Hallway
    { o: "h", line: 3, cell: 4 }, // Bathroom -> Hallway
    { o: "h", line: 3, cell: 6 }, // Kitchen -> Hallway
    { o: "v", line: 3, cell: 1 }, // Master -> Bathroom (ensuite)
    { o: "h", line: 6, cell: 3 }, // ประตูทางเข้าหลัก (Living)
  ],
  windows: [
    { o: "h", line: 0, cell: 0 },
    { o: "h", line: 0, cell: 2 },
    { o: "h", line: 0, cell: 3 },
    { o: "h", line: 0, cell: 5 },
    { o: "h", line: 0, cell: 6 },
    { o: "v", line: 0, cell: 1 },
    { o: "v", line: 0, cell: 3 },
    { o: "v", line: 0, cell: 4 },
    { o: "v", line: 7, cell: 1 },
    { o: "v", line: 7, cell: 3 },
    { o: "v", line: 7, cell: 4 },
    { o: "h", line: 6, cell: 0 },
    { o: "h", line: 6, cell: 1 },
    { o: "h", line: 6, cell: 5 },
    { o: "h", line: 6, cell: 6 },
  ],
  open: [
    { o: "h", line: 4, cell: 2 }, // Hallway -> Living (ช่องเปิดกว้าง)
    { o: "h", line: 4, cell: 3 },
    { o: "h", line: 4, cell: 4 },
  ],
};

const DOOR = { width: 0.95, height: 2.05 };
const WINDOW = { sill: 0.9, top: 2.1 };
const OPEN_TOP = 2.15;
const TRIM_COLOR = "#4a3527";

// สร้างชิ้นส่วนผนัง (box) โดยตัดช่องเปิดออกเป็นชิ้น ๆ
// คืนค่าเป็น array ของ { x, y, z, sx, sy, sz, type, color }
export function buildWallPieces(rooms = ROOMS) {
  const { cols, rows, cell } = GRID;
  const { height: H, thickness: T } = WALL;
  const worldW = cols * cell;
  const worldD = rows * cell;
  const x0 = -worldW / 2;
  const z0 = -worldD / 2;

  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  rooms.forEach((room) => {
    for (let r = room.row; r < room.row + room.rows; r += 1) {
      for (let c = room.col; c < room.col + room.cols; c += 1) {
        if (grid[r] && c < cols) grid[r][c] = room.id;
      }
    }
  });

  const toSet = (list) =>
    new Set(list.map((k) => `${k.o}-${k.line}-${k.cell}`));
  const doors = toSet(OPENINGS.doors);
  const windows = toSet(OPENINGS.windows);
  const opens = toSet(OPENINGS.open);

  const pieces = [];
  const box = (x, y, z, sx, sy, sz, type = "wall", color) =>
    pieces.push({ x, y, z, sx, sy, sz, type, color });

  function addHorizontal(r, c, type) {
    const cx = x0 + (c + 0.5) * cell;
    const cz = z0 + r * cell;
    const len = cell;

    if (type === "open") {
      box(cx, (OPEN_TOP + H) / 2, cz, len + T, H - OPEN_TOP, T);
      return;
    }

    if (type === "door") {
      const dw = Math.min(DOOR.width, len - 0.3);
      const dh = DOOR.height;
      const sideW = (len - dw) / 2;
      const minX = cx - len / 2;
      const maxX = cx + len / 2;
      const lw = sideW + T / 2;
      box(minX - T / 2 + lw / 2, H / 2, cz, lw, H, T);
      box(maxX + T / 2 - lw / 2, H / 2, cz, lw, H, T);
      box(cx, (dh + H) / 2, cz, dw, H - dh, T);
      box(cx, dh + 0.02, cz, dw + 0.16, 0.08, T + 0.04, "trim", TRIM_COLOR);
      box(
        cx - dw / 2 - 0.02,
        dh / 2,
        cz,
        0.08,
        dh + 0.02,
        T + 0.04,
        "trim",
        TRIM_COLOR,
      );
      box(
        cx + dw / 2 + 0.02,
        dh / 2,
        cz,
        0.08,
        dh + 0.02,
        T + 0.04,
        "trim",
        TRIM_COLOR,
      );
      return;
    }

    if (type === "window") {
      const { sill, top } = WINDOW;
      const winW = Math.max(0.4, len - 0.5);
      const jambW = (len - winW) / 2;
      const minX = cx - len / 2;
      const maxX = cx + len / 2;
      box(cx, sill / 2, cz, len + T, sill, T);
      box(cx, (top + H) / 2, cz, len + T, H - top, T);
      box(minX + jambW / 2, (sill + top) / 2, cz, jambW, top - sill + 0.02, T);
      box(maxX - jambW / 2, (sill + top) / 2, cz, jambW, top - sill + 0.02, T);
      box(
        cx,
        (sill + top) / 2,
        cz,
        winW - 0.06,
        top - sill - 0.06,
        0.03,
        "glass",
      );
      return;
    }

    box(cx, H / 2, cz, len + T, H, T);
  }

  function addVertical(c, r, type) {
    const cx = x0 + c * cell;
    const cz = z0 + (r + 0.5) * cell;
    const len = cell;

    if (type === "open") {
      box(cx, (OPEN_TOP + H) / 2, cz, T, H - OPEN_TOP, len + T);
      return;
    }

    if (type === "door") {
      const dw = Math.min(DOOR.width, len - 0.3);
      const dh = DOOR.height;
      const sideW = (len - dw) / 2;
      const minZ = cz - len / 2;
      const maxZ = cz + len / 2;
      const lw = sideW + T / 2;
      box(cx, H / 2, minZ - T / 2 + lw / 2, T, H, lw);
      box(cx, H / 2, maxZ + T / 2 - lw / 2, T, H, lw);
      box(cx, (dh + H) / 2, cz, T, H - dh, dw);
      box(cx, dh + 0.02, cz, T + 0.04, 0.08, dw + 0.16, "trim", TRIM_COLOR);
      box(
        cx,
        dh / 2,
        cz - dw / 2 - 0.02,
        T + 0.04,
        dh + 0.02,
        0.08,
        "trim",
        TRIM_COLOR,
      );
      box(
        cx,
        dh / 2,
        cz + dw / 2 + 0.02,
        T + 0.04,
        dh + 0.02,
        0.08,
        "trim",
        TRIM_COLOR,
      );
      return;
    }

    if (type === "window") {
      const { sill, top } = WINDOW;
      const winW = Math.max(0.4, len - 0.5);
      const jambW = (len - winW) / 2;
      const minZ = cz - len / 2;
      const maxZ = cz + len / 2;
      box(cx, sill / 2, cz, T, sill, len + T);
      box(cx, (top + H) / 2, cz, T, H - top, len + T);
      box(cx, (sill + top) / 2, minZ + jambW / 2, T, top - sill + 0.02, jambW);
      box(cx, (sill + top) / 2, maxZ - jambW / 2, T, top - sill + 0.02, jambW);
      box(
        cx,
        (sill + top) / 2,
        cz,
        0.03,
        top - sill - 0.06,
        winW - 0.06,
        "glass",
      );
      return;
    }

    box(cx, H / 2, cz, T, H, len + T);
  }

  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const above = r > 0 ? grid[r - 1][c] : null;
      const below = r < rows ? grid[r][c] : null;
      if (above === below) continue;
      const key = `h-${r}-${c}`;
      const type = doors.has(key)
        ? "door"
        : windows.has(key)
          ? "window"
          : opens.has(key)
            ? "open"
            : "wall";
      addHorizontal(r, c, type);
    }
  }

  for (let c = 0; c <= cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const left = c > 0 ? grid[r][c - 1] : null;
      const right = c < cols ? grid[r][c] : null;
      if (left === right) continue;
      const key = `v-${c}-${r}`;
      const type = doors.has(key)
        ? "door"
        : windows.has(key)
          ? "window"
          : opens.has(key)
            ? "open"
            : "wall";
      addVertical(c, r, type);
    }
  }

  return pieces;
}
