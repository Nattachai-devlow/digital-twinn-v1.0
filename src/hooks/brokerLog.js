// src/hooks/brokerLog.js
// Broker activity log — captures MQTT traffic (RX/TX) and connection lifecycle.
import { useSyncExternalStore } from "react";
import {
  AUDIT_LOG_RETENTION_MS,
  deleteAuditLog,
  fetchAuditLogs,
  insertAuditLogs,
  isSupabaseConfigured,
  pruneAuditLogsOlderThan,
  subscribeAuditLogChanges,
} from "../services/logService";

const MAX_ENTRIES = 400;
const MAX_PAYLOAD = 1200;
const FLUSH_MS = 120;
const PERSIST_MS = 2000;
const PERSIST_BATCH = 40;
const RETENTION_MS = AUDIT_LOG_RETENTION_MS;
const PRUNE_INTERVAL_MS = 30 * 1000;
const SYNC_INTERVAL_MS = 4000;
const SYNC_GRACE_MS = 5000;
const textEncoder =
  typeof TextEncoder === "undefined" ? null : new TextEncoder();

let seq = 0;
const SESSION_ID = Math.random().toString(36).slice(2, 10);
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
let historyPromise = null;
let remoteSyncStarted = false;
let lastPruneAt = 0;

function isExpired(ts) {
  return !Number.isFinite(ts) || Date.now() - ts > RETENTION_MS;
}

function pruneExpiredEntries() {
  const before =
    entries.length + pendingEntries.length + persistQueue.length;
  entries = entries.filter((entry) => !isExpired(Number(entry.ts)));
  pendingEntries = pendingEntries.filter((entry) => !isExpired(Number(entry.ts)));
  persistQueue = persistQueue.filter((entry) => !isExpired(Number(entry.ts)));
  return before !== entries.length + pendingEntries.length + persistQueue.length;
}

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

function auditSignature(entry) {
  return [
    entry?.direction ?? "",
    entry?.event ?? "",
    entry?.topic ?? "",
    entry?.payload ?? "",
    Number(entry?.ts) || 0,
  ].join("|");
}

// Merge log lists while dropping duplicates by real id first, then by an
// id-independent signature (direction/topic/payload + timestamp) so the same
// MQTT event coming back from Supabase never renders twice.
function mergeAuditEntries(...lists) {
  const byKey = new Map();
  const seenSignatures = new Set();
  lists.flat().forEach((entry) => {
    if (!entry || isExpired(Number(entry.ts))) return;
    const signature = auditSignature(entry);
    if (seenSignatures.has(signature)) return;
    const key = entry.id || signature;
    if (byKey.has(key)) return;
    seenSignatures.add(signature);
    byKey.set(key, entry);
  });
  return Array.from(byKey.values())
    .sort((a, b) => Number(b.ts) - Number(a.ts))
    .slice(0, MAX_ENTRIES);
}

function flushPending(notify) {
  if (pendingEntries.length) {
    entries = mergeAuditEntries([...pendingEntries].reverse(), entries);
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
  const batch = persistQueue
    .splice(0, Math.min(persistQueue.length, 100))
    .filter((entry) => !isExpired(Number(entry.ts)));
  if (batch.length === 0) {
    persistInFlight = false;
    if (persistQueue.length > 0) schedulePersist(250);
    return;
  }
  try {
    const inserted = await insertAuditLogs(batch);
    const now = Date.now();
    if (inserted && now - lastPruneAt >= PRUNE_INTERVAL_MS) {
      lastPruneAt = now;
      await pruneAuditLogsOlderThan(RETENTION_MS);
    }
  } finally {
    persistInFlight = false;
    if (generation === persistGeneration && persistQueue.length > 0) {
      schedulePersist(250);
    }
  }
}

function applyRemoteAudit(remote, startedAt) {
  const remoteIds = new Set(remote.map((entry) => entry.id));
  const notYetPersisted = [...entries, ...pendingEntries].filter(
    (entry) =>
      !remoteIds.has(entry.id) &&
      Number(entry.ts) > startedAt - SYNC_GRACE_MS,
  );
  entries = mergeAuditEntries(remote, notYetPersisted);
  listeners.forEach((fn) => fn());
}

async function syncBrokerLogs() {
  const startedAt = Date.now();
  const remote = await fetchAuditLogs(MAX_ENTRIES);
  applyRemoteAudit(remote, startedAt);
}

function startRemoteSync() {
  if (!isSupabaseConfigured || remoteSyncStarted) return;
  remoteSyncStarted = true;
  setInterval(syncBrokerLogs, SYNC_INTERVAL_MS);
  subscribeAuditLogChanges({
    onUpsert: (entry) => {
      if (!entry?.id) return;
      entries = mergeAuditEntries([entry], entries);
      listeners.forEach((fn) => fn());
    },
    onDelete: (row) => {
      if (!row?.id) return;
      entries = entries.filter((item) => item.id !== row.id);
      pendingEntries = pendingEntries.filter((item) => item.id !== row.id);
      persistQueue = persistQueue.filter((item) => item.id !== row.id);
      listeners.forEach((fn) => fn());
    },
  });
}

export async function loadBrokerLogHistory() {
  if (!isSupabaseConfigured) return;
  pruneExpiredEntries();
  startRemoteSync();
  if (historyLoaded) {
    listeners.forEach((fn) => fn());
    return;
  }
  if (historyPromise) return historyPromise;

  historyPromise = (async () => {
    await pruneAuditLogsOlderThan(RETENTION_MS);
    const remote = await fetchAuditLogs(MAX_ENTRIES);

    if (pendingEntries.length) {
      if (flushTimer !== null) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      flushPending(false);
    }

    entries = mergeAuditEntries(entries, remote);
    historyLoaded = true;
    listeners.forEach((fn) => fn());
  })().finally(() => {
    historyPromise = null;
  });

  return historyPromise;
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
    id: `broker-${SESSION_ID}-${seq}-${ts}`,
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

// Retention is time-based (7 minutes). Manual global clear is intentionally disabled.

export function getBrokerStatus() {
  return connectionState;
}

export function subscribeBrokerLog(fn) {
  const pruned = pruneExpiredEntries();
  if (pendingEntries.length) {
    if (flushTimer !== null) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    flushPending(!pruned);
  } else if (pruned) {
    listeners.forEach((listener) => listener());
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const getSnapshot = () => entries;

export function useBrokerLog() {
  return useSyncExternalStore(subscribeBrokerLog, getSnapshot, getSnapshot);
}
