// src/hooks/brokerLog.js
// Broker activity log — captures MQTT traffic (RX/TX) and connection lifecycle.
import { useSyncExternalStore } from "react";
import {
  clearAuditLogs,
  deleteAuditLog,
  fetchAuditLogs,
  insertAuditLogs,
  isSupabaseConfigured,
} from "../services/logService";

const MAX_ENTRIES = 400;
const MAX_PAYLOAD = 1200;
const FLUSH_MS = 120;
const PERSIST_MS = 2000;
const PERSIST_BATCH = 40;
const textEncoder =
  typeof TextEncoder === "undefined" ? null : new TextEncoder();

let seq = 0;
const listeners = new Set();
let entries = [];
let pendingEntries = [];
let flushTimer = null;
let connectionState = "IDLE";
let historyLoaded = false;
let persistQueue = [];
let persistTimer = null;
let persistInFlight = false;
let persistGeneration = 0;

function updateConnectionState(event) {
  if (event === "CONNECT") connectionState = "CONNECTING";
  else if (event === "CONNECTED") connectionState = "LIVE";
  else if (event === "CONNECT_FAILED" || event === "DISCONNECTED")
    connectionState = "ERROR";
  else if (event === "DISCONNECT") connectionState = "OFFLINE";
}

const pad = (n, size = 2) => String(n).padStart(size, "0");

function timeStr(d) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

function dateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function flushPending(notify) {
  if (pendingEntries.length) {
    entries = pendingEntries.reverse().concat(entries).slice(0, MAX_ENTRIES);
    pendingEntries = [];
  }
  if (notify && listeners.size) listeners.forEach((fn) => fn());
}

function scheduleFlush() {
  if (listeners.size === 0 || flushTimer !== null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushPending(true);
  }, FLUSH_MS);
}

function schedulePersist(delay = PERSIST_MS) {
  if (!isSupabaseConfigured || persistTimer !== null) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    flushPersist();
  }, delay);
}

async function flushPersist() {
  if (!isSupabaseConfigured || persistInFlight || persistQueue.length === 0) {
    return;
  }
  persistInFlight = true;
  const generation = persistGeneration;
  const batch = persistQueue.splice(0, Math.min(persistQueue.length, 100));
  try {
    await insertAuditLogs(batch);
    if (generation !== persistGeneration) {
      // The user cleared the log while this batch was in flight.
      await clearAuditLogs();
    }
  } finally {
    persistInFlight = false;
    if (generation === persistGeneration && persistQueue.length > 0) {
      schedulePersist(250);
    }
  }
}

export async function loadBrokerLogHistory() {
  if (!isSupabaseConfigured || historyLoaded) return;
  historyLoaded = true;
  const remote = await fetchAuditLogs(MAX_ENTRIES);
  if (!remote.length) return;

  if (pendingEntries.length) {
    if (flushTimer !== null) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    flushPending(false);
  }

  const byId = new Map();
  [...entries, ...remote].forEach((entry) => {
    if (!byId.has(entry.id)) byId.set(entry.id, entry);
  });
  entries = Array.from(byId.values())
    .sort((a, b) => Number(b.ts) - Number(a.ts))
    .slice(0, MAX_ENTRIES);
  listeners.forEach((fn) => fn());
}

export async function deleteBrokerLogEntry(id) {
  if (!id) return;
  entries = entries.filter((entry) => entry.id !== id);
  pendingEntries = pendingEntries.filter((entry) => entry.id !== id);
  persistQueue = persistQueue.filter((entry) => entry.id !== id);
  listeners.forEach((fn) => fn());
  await deleteAuditLog(id);
}

function categoryOf(topic, event) {
  if (event !== "MESSAGE") return "CONN";
  if (!topic) return "OTHER";
  if (topic.includes("/alert")) return "ALERT";
  if (topic.startsWith("home/system")) return "SYSTEM";
  if (topic.startsWith("home/sensor")) return "SENSOR";
  if (topic.startsWith("home/actuator")) return "ACTUATOR";
  if (topic.startsWith("home/room")) return "ROOM";
  return "OTHER";
}

function byteSize(text) {
  return textEncoder ? textEncoder.encode(text).length : text.length;
}

export function pushBrokerLog({
  direction,
  event = "MESSAGE",
  topic = "",
  payload = "",
  qos = null,
  retained = false,
  level,
  note = "",
  ts = Date.now(),
}) {
  updateConnectionState(event);
  const text = payload === null || payload === undefined ? "" : String(payload);
  const clipped = text.length > MAX_PAYLOAD ? `${text.slice(0, MAX_PAYLOAD)}…` : text;
  const date = new Date(ts);
  seq += 1;
  const entry = {
    id: `broker-${seq}-${ts}`,
    seq,
    ts,
    time: timeStr(date),
    date: dateStr(date),
    direction,
    event,
    topic,
    payload: clipped,
    truncated: text.length > MAX_PAYLOAD,
    qos,
    retained: Boolean(retained),
    size: byteSize(text),
    level: level || (direction === "SYS" ? "system" : "info"),
    category: categoryOf(topic, event),
    note,
  };
  pendingEntries.push(entry);
  if (pendingEntries.length > MAX_ENTRIES * 2) {
    pendingEntries = pendingEntries.slice(-MAX_ENTRIES);
  }
  scheduleFlush();

  if (isSupabaseConfigured) {
    persistQueue.push(entry);
    if (persistQueue.length > 1000) {
      persistQueue = persistQueue.slice(-1000);
    }
    if (persistQueue.length >= PERSIST_BATCH) {
      if (persistTimer !== null) {
        clearTimeout(persistTimer);
        persistTimer = null;
      }
      flushPersist();
    } else {
      schedulePersist();
    }
  }
}

export function clearBrokerLog() {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (persistTimer !== null) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  persistGeneration += 1;
  persistQueue = [];
  pendingEntries = [];
  entries = [];
  listeners.forEach((fn) => fn());
  if (isSupabaseConfigured) clearAuditLogs();
}

export function getBrokerStatus() {
  return connectionState;
}

export function subscribeBrokerLog(fn) {
  if (pendingEntries.length) {
    if (flushTimer !== null) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    flushPending(true);
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const getSnapshot = () => entries;

export function useBrokerLog() {
  return useSyncExternalStore(subscribeBrokerLog, getSnapshot, getSnapshot);
}
