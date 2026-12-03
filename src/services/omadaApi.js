export const DEFAULT_CONTROLLER_URL = "https://192.168.80.128:8043";

export function maskToken(token) {
  if (!token) return "";
  if (token.length <= 14) return `${token.slice(0, 4)}••••`;
  return `${token.slice(0, 8)}••••${token.slice(-4)}`;
}

export function readTokenInfo() {
  try {
    const raw = window.sessionStorage.getItem("omadaTokenInfo");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeTokenInfo(info) {
  try {
    if (info) {
      window.sessionStorage.setItem("omadaTokenInfo", JSON.stringify(info));
    } else {
      window.sessionStorage.removeItem("omadaTokenInfo");
    }
  } catch {
    return false;
  }
  return true;
}

export async function requestOmadaToken({
  controllerUrl,
  omadaId,
  clientId,
  clientSecret,
  viaBroker = false,
}) {
  const base = String(controllerUrl || DEFAULT_CONTROLLER_URL).replace(/\/+$/, "");

  if (viaBroker) {
    let response;
    try {
      response = await fetch(`${base}/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    } catch (err) {
      throw new Error(`เชื่อมต่อ Token Broker บน AlmaLinux ไม่ได้ (${err.message})`);
    }

    const raw = await response.text();
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      throw new Error(
        `HTTP ${response.status}: ${raw.slice(0, 180) || "empty body"} — Broker ตอบกลับไม่ใช่ JSON`
      );
    }
    if (!response.ok || payload.error) {
      throw new Error(payload.error || `Token broker failed (HTTP ${response.status})`);
    }
    return {
      token: payload.accessToken || payload.token,
      expiresIn: payload.expiresIn || 7200,
      tokenType: payload.tokenType || "bearer",
      omadacId: payload.omadacId || payload.omadaId || omadaId,
    };
  }

  const url = `${base}/openapi/authorize/token?grant_type=client_credentials`;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        omadacId: String(omadaId || "").trim(),
        client_id: String(clientId || "").trim(),
        client_secret: String(clientSecret || ""),
      }),
    });
  } catch (err) {
    throw new Error(
      `เชื่อมต่อ Controller ไม่ได้ (${err.message}) — ตรวจสอบ URL, CORS และ SSL certificate`
    );
  }

  const raw = await response.text();
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new Error(
      `HTTP ${response.status}: ${raw.slice(0, 180) || "empty body"} — ตรวจสอบว่า Open API เปิดใช้งานและ path ถูกต้อง`
    );
  }

  if (!response.ok || payload.errorCode !== 0) {
    throw new Error(payload.msg || `Token request failed (HTTP ${response.status})`);
  }

  return {
    token: payload.result.accessToken,
    expiresIn: payload.result.expiresIn || 7200,
    tokenType: payload.result.tokenType || "bearer",
    omadacId: payload.result.omadacId || omadaId,
  };
}

const pick = (obj, keys) => {
  for (const key of keys) {
    const value = key.split(".").reduce((acc, part) => acc?.[part], obj);
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
};

const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.list)) return value.list;
  if (Array.isArray(value?.rows)) return value.rows;
  return [];
};

const isUp = (value) => {
  if (typeof value === "boolean") return value;
  if (value === undefined || value === null) return false;
  const text = String(value).toLowerCase().trim();
  return ["up", "online", "connected", "enable", "enabled", "active", "1", "true"].includes(
    text
  );
};

const asNumber = (value, fallback = 0) => {
  const n = typeof value === "number" ? value : parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
};

const normalizeMac = (value) =>
  String(value || "")
    .toUpperCase()
    .replace(/[^A-F0-9]/g, "");

const formatRate = (value) => {
  if (value === undefined || value === null || value === "") return "0 bps";
  const text = String(value).trim();
  if (!/^[\d.]+$/.test(text)) return text;
  const n = Number(text);
  if (!Number.isFinite(n) || n <= 0) return "0 bps";
  if (n >= 1000000) return `${(n / 1000000).toFixed(2)} Mbps`;
  if (n >= 1000) return `${(n / 1000).toFixed(0)} kbps`;
  return `${n} bps`;
};

const formatSpeed = (value) => {
  if (value === undefined || value === null || value === "") return "--";
  const text = String(value).trim();
  if (/gbps|mbps|bps/i.test(text)) return text;
  const n = Number(text);
  if (!Number.isFinite(n) || n <= 0) return "--";
  if (n >= 1000) return `${n / 1000} Gbps`;
  return `${n} Mbps`;
};

const maskToPrefix = (mask) => {
  if (mask === undefined || mask === null || mask === "") return null;
  const text = String(mask).trim();
  if (/^\d{1,2}$/.test(text)) return text;
  const parts = text.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p))) return null;
  const bits = parts
    .map((p) => p.toString(2).padStart(8, "0"))
    .join("")
    .split("");
  const ones = bits.findIndex((b) => b === "0");
  return ones === -1 ? 32 : ones;
};

const subnetOf = (network) => {
  const direct = pick(network, ["subnet", "cidr", "ipv4.subnet", "ip.subnet"]);
  if (direct) return String(direct);
  const ipObj = pick(network, ["ip", "ipv4", "networkIp"]);
  const address = pick(ipObj, ["ip", "address"]);
  const mask = pick(ipObj, ["netmask", "subnetMask", "mask", "prefix"]);
  const prefix = maskToPrefix(mask);
  if (address && prefix) return `${address}/${prefix}`;
  if (address) return String(address);
  return "--";
};

const idList = (value) => {
  if (Array.isArray(value)) return value.map(String);
  if (value === undefined || value === null) return [];
  return String(value)
    .split(/[,\s]+/)
    .map((v) => v.trim())
    .filter(Boolean);
};

export async function omadaRequest({ baseUrl, token, path, method = "GET", body }) {
  const base = String(baseUrl || DEFAULT_CONTROLLER_URL).replace(/\/+$/, "");
  const url = `${base}${String(path).startsWith("/") ? path : `/${path}`}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `AccessToken=${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (err) {
    throw new Error(`เรียก Omada API ไม่ได้ (${err.message})`);
  }

  const raw = await response.text();
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new Error(
      `HTTP ${response.status}: ${raw.slice(0, 180) || "empty body"} — Omada API ตอบกลับไม่ใช่ JSON`
    );
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${payload.msg || raw.slice(0, 180)}`);
  }
  if (payload.errorCode !== undefined && payload.errorCode !== 0) {
    throw new Error(payload.msg || `Omada errorCode ${payload.errorCode}`);
  }

  return payload.result ?? payload;
}

export async function fetchSites({ baseUrl, token, omadaId }) {
  const result = await omadaRequest({
    baseUrl,
    token,
    path: `/openapi/v1/${encodeURIComponent(omadaId)}/sites?page=1&pageSize=100`,
  });
  return asArray(result);
}

export async function fetchDevices({ baseUrl, token, omadaId, siteId }) {
  const result = await omadaRequest({
    baseUrl,
    token,
    path: `/openapi/v1/${encodeURIComponent(omadaId)}/sites/${encodeURIComponent(
      siteId
    )}/devices?page=1&pageSize=1000`,
  });
  return asArray(result);
}

export async function fetchSwitchPorts({ baseUrl, token, omadaId, siteId }) {
  const result = await omadaRequest({
    baseUrl,
    token,
    path: `/openapi/v1/${encodeURIComponent(
      omadaId
    )}/sites/${encodeURIComponent(siteId)}/switches/ports/overview?page=1&pageSize=1000`,
  });
  return asArray(result);
}

export async function fetchSwitchNetworks({ baseUrl, token, omadaId, siteId, switchMac }) {
  if (!switchMac) return [];
  const result = await omadaRequest({
    baseUrl,
    token,
    path: `/openapi/v1/${encodeURIComponent(
      omadaId
    )}/sites/${encodeURIComponent(siteId)}/switches/${encodeURIComponent(
      switchMac
    )}/networks?page=1&pageSize=1000`,
  });
  return asArray(result);
}

export async function fetchAuditLogs({ baseUrl, token, omadaId, siteId, pageSize = 100 }) {
  const result = await omadaRequest({
    baseUrl,
    token,
    path: `/openapi/v1/${encodeURIComponent(
      omadaId
    )}/sites/${encodeURIComponent(
      siteId
    )}/audit-logs?page=1&pageSize=${pageSize}&sorts.time=desc`,
  });
  return asArray(result);
}

export async function fetchGlobalAuditLogs({ baseUrl, token, omadaId, pageSize = 100 }) {
  const result = await omadaRequest({
    baseUrl,
    token,
    path: `/openapi/v1/${encodeURIComponent(
      omadaId
    )}/audit-logs?page=1&pageSize=${pageSize}&sorts.time=desc`,
  });
  return asArray(result);
}

export function normalizeSwitchRows(rows, switchMac) {
  const all = asArray(rows);
  const target = normalizeMac(switchMac);
  const matched = target
    ? all.filter((row) =>
        normalizeMac(pick(row, ["switchMac", "deviceMac", "mac", "switch.mac"])) === target
      )
    : [];
  return (matched.length ? matched : all).slice(0, 6);
}

export function normalizeAuditLogs(rows) {
  return asArray(rows).map((row, index) => {
    const rawTime = pick(row, ["time", "timestamp", "logTime", "createTime", "date"]);
    const d = rawTime ? new Date(rawTime) : new Date();
    const valid = !Number.isNaN(d.getTime());
    const result = String(pick(row, ["result", "status", "state"]) || "").toLowerCase();
    const level = ["fail", "failed", "error", "deny", "denied"].some((k) => result.includes(k))
      ? "alert"
      : ["warn", "warning", "timeout"].some((k) => result.includes(k))
      ? "warn"
      : "info";

    return {
      id: String(pick(row, ["id", "logId", "eventId"]) || `omada-log-${index}`),
      time: valid
        ? d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
        : String(rawTime || "--:--"),
      date: valid
        ? d.toLocaleDateString("th-TH", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            calendar: "gregory",
          })
        : "--",
      fullTime: valid
        ? d.toLocaleString("th-TH", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            calendar: "gregory",
          })
        : String(rawTime || "--"),
      level,
      result: result || "success",
      actor:
        pick(row, ["operator", "adminName", "userName", "account", "operatorName"]) || "system",
      action:
        pick(row, ["event", "action", "operation", "type", "module", "category"]) || "EVENT",
      message:
        pick(row, ["description", "content", "message", "detail", "msg", "eventName"]) ||
        "Omada controller event",
      detail:
        pick(row, ["detail", "description", "content", "reason", "extra"]) ||
        "ไม่มีรายละเอียดเพิ่มเติมจาก Controller",
      target:
        pick(row, ["deviceName", "target", "object", "resource", "mac", "deviceMac"]) || "--",
      ip: pick(row, ["ip", "clientIp", "sourceIp", "operatorIp"]) || "--",
    };
  });
}

export function normalizeOmadaData({
  sites = [],
  devices = [],
  portRows = [],
  networks = [],
  auditLogs = [],
  siteId,
  switchMac,
  seed,
}) {
  const siteList = asArray(sites);
  const deviceList = asArray(devices);
  const siteRow = siteList.find((s) => String(s.id) === String(siteId)) || siteList[0];
  const targetMac = normalizeMac(switchMac);
  const switchRow =
    deviceList.find((d) => normalizeMac(pick(d, ["mac", "macAddress", "deviceMac"])) === targetMac) ||
    deviceList.find((d) => {
      const model = String(
        pick(d, ["model", "modelName", "deviceModel", "productModel"]) || ""
      ).toLowerCase();
      const name = String(pick(d, ["name", "alias", "deviceName"]) || "").toLowerCase();
      return model.includes("es206") || name.includes("es206");
    }) ||
    deviceList.find((d) => String(pick(d, ["type", "category", "deviceType"]) || "").toLowerCase() === "switch") ||
    deviceList[0];

  const chosenMac =
    pick(switchRow, ["mac", "macAddress", "deviceMac"]) || switchMac || seed.device.mac;
  const rows = normalizeSwitchRows(portRows, chosenMac);
  const netRows = asArray(networks);
  const netById = new Map(
    netRows.map((n) => [String(pick(n, ["id", "networkId", "uuid"])), n])
  );

  const vlanIdForRow = (row) => {
    const direct = pick(row, ["vlanId", "vlan", "nativeVlan", "pvid"]);
    if (direct !== undefined) return asNumber(direct, 1);
    const networkId = String(
      pick(row, ["nativeNetworkId", "networkId", "untaggedNetworkId", "lanNetworkId"]) || ""
    );
    const matched = netById.get(networkId);
    return asNumber(pick(matched, ["vlan", "vlanId", "id"]), 1);
  };

  const ports = rows.length
    ? rows.map((row, index) => {
        const fallback = seed.ports[index] || seed.ports[0];
        const id = index + 1;
        const type = id <= 4 ? "PoE+" : "Uplink";
        const link = isUp(
          pick(row, [
            "linkStatus",
            "link",
            "status",
            "state",
            "portStatus",
            "operStatus",
            "isLinked",
          ])
        );
        const rx = formatRate(pick(row, ["rxRate", "rx", "rxSpeed", "inRate", "bytesRx"]));
        const tx = formatRate(pick(row, ["txRate", "tx", "txSpeed", "outRate", "bytesTx"]));
        const poeOn = !isUp(pick(row, ["poeDisabled", "poeOff"])) && link;
        const liveTagged = idList(pick(row, ["taggedVlans", "taggedVlanIds", "vlanTags"]))
          .map((v) => Number(v))
          .filter((v) => Number.isInteger(v) && v > 0);
        return {
          ...fallback,
          id,
          type,
          link,
          speed: formatSpeed(pick(row, ["speed", "linkSpeed", "portSpeed", "duplexSpeed"])),
          duplex: pick(row, ["duplex", "duplexMode"]) || fallback.duplex,
          poe: type === "PoE+" ? poeOn : null,
          power: type === "PoE+" ? asNumber(pick(row, ["poePower", "power", "poeConsumption"]), 0) : 0,
          vlan: vlanIdForRow(row),
          taggedVlans: liveTagged.length ? liveTagged : fallback.taggedVlans || [],
          device:
            pick(row, [
              "connectedDeviceName",
              "peerName",
              "clientName",
              "deviceName",
              "linkedDevice",
              "description",
            ]) || (link ? `Port ${id} · Link up` : "Available"),
          rx,
          tx,
          errors: asNumber(pick(row, ["errPackets", "errorPackets", "errors", "crcErrors"]), 0),
        };
      })
    : seed.ports;

  const vlanRows = netRows.length
    ? netRows.map((net, index) => {
        const vlanId = asNumber(pick(net, ["vlan", "vlanId", "id"]), index + 1);
        const netId = String(pick(net, ["id", "networkId", "uuid"]) || vlanId);
        const tagged = [];
        const untagged = [];
        rows.forEach((row, portIndex) => {
          const native = String(
            pick(row, ["nativeNetworkId", "networkId", "untaggedNetworkId", "lanNetworkId"]) || ""
          );
          const directVlan = asNumber(pick(row, ["vlanId", "vlan", "nativeVlan", "pvid"]), 0);
          const tags = idList(
            pick(row, ["networkTags", "taggedNetworkIds", "vlanTags", "tagNetworkIds"])
          );
          if (native === netId || (directVlan && directVlan === vlanId)) {
            untagged.push(portIndex + 1);
          }
          if (tags.includes(netId) || tags.includes(String(vlanId))) {
            tagged.push(portIndex + 1);
          }
        });
        const fallback = seed.vlans[index] || seed.vlans[0];
        return {
          id: vlanId,
          name: pick(net, ["name", "networkName"]) || fallback?.name || `VLAN ${vlanId}`,
          subnet: subnetOf(net) !== "--" ? subnetOf(net) : fallback?.subnet || "--",
          tagged,
          untagged,
        };
      })
    : seed.vlans;

  return {
    device: {
      ...seed.device,
      model:
        pick(switchRow, ["model", "modelName", "deviceModel", "productModel"]) || seed.device.model,
      alias: pick(switchRow, ["name", "alias", "deviceName"]) || seed.device.alias,
      site: pick(siteRow, ["name", "siteName"]) || seed.device.site,
      mac: chosenMac,
      ip:
        pick(switchRow, ["ip", "ipAddress", "managementIp", "manageIp"]) || seed.device.ip,
      firmware:
        pick(switchRow, ["firmware", "firmwareVersion", "swVersion", "version"]) ||
        seed.device.firmware,
      status: pick(switchRow, ["status", "state", "statusText"])
        ? `Online · ${pick(switchRow, ["status", "state", "statusText"])}`
        : "Online · Controller",
      uptime: pick(switchRow, ["uptime", "upTime", "runTime"]) || "--",
      poeBudget: asNumber(
        pick(switchRow, ["poeBudget", "poePowerBudget"]),
        seed.device.poeBudget
      ),
    },
    ports,
    vlans: vlanRows,
    settings: seed.settings,
    sites: siteList,
    devices: deviceList,
    siteId: pick(siteRow, ["id", "siteId"]) || siteId,
    switchMac: chosenMac,
    auditLogs: normalizeAuditLogs(auditLogs),
  };
}

export function getSwitchSnapshot() {
  return {
    device: {
      model: "ES206GPP V2.0",
      alias: "ES206GPP-LAB",
      site: "Site Template · VMware Lab",
      mac: "BC-36-6A-4F-2C-10",
      ip: "192.168.80.20",
      firmware: "3.0.5 Build 20250612",
      status: "Template · Waiting for Controller",
      uptime: "--",
      poeBudget: 65,
    },
    ports: [
      {
        id: 1,
        type: "PoE+",
        link: true,
        speed: "1 Gbps",
        duplex: "Full",
        poe: true,
        power: 6.8,
        vlan: 20,
        device: "CCTV · Entrance",
        rx: "1.24 Mbps",
        tx: "340 kbps",
        errors: 0,
      },
      {
        id: 2,
        type: "PoE+",
        link: true,
        speed: "1 Gbps",
        duplex: "Full",
        poe: true,
        power: 6.5,
        vlan: 20,
        device: "CCTV · Backyard",
        rx: "860 kbps",
        tx: "210 kbps",
        errors: 0,
      },
      {
        id: 3,
        type: "PoE+",
        link: true,
        speed: "100 Mbps",
        duplex: "Full",
        poe: false,
        power: 0,
        vlan: 30,
        device: "Arduino · Controller",
        rx: "48 kbps",
        tx: "32 kbps",
        errors: 0,
      },
      {
        id: 4,
        type: "PoE+",
        link: true,
        speed: "1 Gbps",
        duplex: "Full",
        poe: false,
        power: 0,
        vlan: 10,
        device: "MGMT · LAN",
        rx: "120 kbps",
        tx: "98 kbps",
        errors: 0,
      },
      {
        id: 5,
        type: "Uplink",
        link: true,
        speed: "1 Gbps",
        duplex: "Full",
        poe: null,
        power: 0,
        vlan: 10,
        device: "MGMT · AlmaLinux / Omada",
        rx: "6.71 Mbps",
        tx: "4.09 Mbps",
        errors: 0,
      },
      {
        id: 6,
        type: "Uplink",
        link: true,
        speed: "1 Gbps",
        duplex: "Full",
        poe: null,
        power: 0,
        vlan: 10,
        taggedVlans: [10, 20, 30],
        device: "Uplink · Gateway 192.168.80.1",
        rx: "8.42 Mbps",
        tx: "5.31 Mbps",
        errors: 0,
      },
    ],
    vlans: [
      {
        id: 10,
        name: "MGMT",
        subnet: "192.168.80.0/24",
        tagged: [6],
        untagged: [4, 5],
      },
      {
        id: 20,
        name: "CCTV",
        subnet: "10.10.20.0/24",
        tagged: [6],
        untagged: [1, 2],
      },
      {
        id: 30,
        name: "ARDUINO",
        subnet: "10.10.30.0/24",
        tagged: [6],
        untagged: [3],
      },
    ],
    settings: {
      poeAutoRecovery: true,
      loopPrevention: true,
      igmpSnooping: true,
      stormControl: false,
      flowControl: true,
      qos: "802.1p",
    },
  };
}

export function parsePortList(value) {
  const text = String(value || "");
  const result = new Set();
  text.split(",").forEach((part) => {
    const token = part.trim();
    if (!token) return;
    const range = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      for (let n = start; n <= end; n += 1) {
        if (n >= 1 && n <= 6) result.add(n);
      }
      return;
    }
    const n = Number(token);
    if (Number.isInteger(n) && n >= 1 && n <= 6) result.add(n);
  });
  return [...result].sort((a, b) => a - b);
}

export function formatPortList(ports) {
  return ports.length ? ports.map((p) => `GE${p}`).join(", ") : "--";
}
