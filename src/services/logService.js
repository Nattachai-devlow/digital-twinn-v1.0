import { supabase, isSupabaseConfigured } from "../lib/supabase";

export { isSupabaseConfigured };

const ALERT_TABLE = "alert_logs";
const AUDIT_TABLE = "audit_logs";
const LOG_RETENTION_MS = 24 * 60 * 60 * 1000;
export const AUDIT_LOG_RETENTION_MS = 7 * 60 * 1000;
const warned = new Set();

const retentionCutoffIso = () =>
  new Date(Date.now() - LOG_RETENTION_MS).toISOString();

const auditRetentionCutoffIso = () =>
  new Date(Date.now() - AUDIT_LOG_RETENTION_MS).toISOString();

function warnOnce(key, error) {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[logService] ${key}:`, error?.message || error);
}

function toIso(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }
  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return new Date().toISOString();
}

function alertToRow(log) {
  return {
    id: String(log.id),
    created_at: toIso(log.createdAt),
    time: log.time ?? null,
    time_sec: log.timeSec ?? null,
    log_date: log.date ?? null,
    full_time: log.fullTime ?? null,
    level: log.level ?? "info",
    category: log.category ?? null,
    room_id: log.roomId ?? null,
    device: log.device ?? null,
    message: log.message ?? null,
    detail: log.detail ?? null,
    reading: log.reading ?? null,
    custom_pos: log.customPos ?? null,
    total: Number.isFinite(Number(log.total)) ? Number(log.total) : null,
    source: log.source ?? "threshold",
    acknowledged: Boolean(log.acknowledged),
    acknowledged_at: log.acknowledgedAt ? toIso(log.acknowledgedAt) : null,
  };
}

function alertFromRow(row) {
  return {
    id: row.id,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    time: row.time ?? "",
    timeSec: row.time_sec ?? "",
    date: row.log_date ?? "",
    fullTime: row.full_time ?? "",
    level: row.level ?? "info",
    category: row.category ?? "system",
    roomId: row.room_id ?? null,
    device: row.device ?? "System",
    message: row.message ?? "",
    detail: row.detail ?? "",
    reading: row.reading ?? "",
    customPos: Array.isArray(row.custom_pos) ? row.custom_pos : null,
    total: Number(row.total) || 0,
    source: row.source ?? "threshold",
    acknowledged: Boolean(row.acknowledged),
    acknowledgedAt: row.acknowledged_at
      ? new Date(row.acknowledged_at).getTime()
      : null,
  };
}

function auditToRow(entry) {
  return {
    id: String(entry.id),
    created_at: toIso(entry.ts),
    ts: Number(entry.ts) || Date.now(),
    seq: Number(entry.seq) || null,
    time: entry.time ?? null,
    log_date: entry.date ?? null,
    direction: entry.direction ?? "SYS",
    event: entry.event ?? "MESSAGE",
    topic: entry.topic ?? null,
    payload: entry.payload ?? "",
    truncated: Boolean(entry.truncated),
    qos: entry.qos ?? null,
    retained: Boolean(entry.retained),
    size: Number(entry.size) || 0,
    level: entry.level ?? "info",
    category: entry.category ?? "OTHER",
    note: entry.note ?? null,
  };
}

function auditFromRow(row) {
  return {
    id: row.id,
    seq: Number(row.seq) || 0,
    ts: Number(row.ts) || new Date(row.created_at).getTime(),
    time: row.time ?? "",
    date: row.log_date ?? "",
    direction: row.direction ?? "SYS",
    event: row.event ?? "MESSAGE",
    topic: row.topic ?? "",
    payload: row.payload ?? "",
    truncated: Boolean(row.truncated),
    qos: row.qos ?? null,
    retained: Boolean(row.retained),
    size: Number(row.size) || 0,
    level: row.level ?? "info",
    category: row.category ?? "OTHER",
    note: row.note ?? "",
  };
}

export async function fetchAlertLogs(limit = 500) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from(ALERT_TABLE)
    .select("*")
    .gte("created_at", retentionCutoffIso())
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    warnOnce("fetch alert logs", error);
    return [];
  }
  return (data || []).map(alertFromRow);
}

export async function insertAlertLogs(logs) {
  if (!supabase || !Array.isArray(logs) || logs.length === 0) return false;
  const { error } = await supabase.from(ALERT_TABLE).upsert(
    logs.map(alertToRow),
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) {
    warnOnce("insert alert logs", error);
    return false;
  }
  return true;
}

export async function acknowledgeAlertLogs(ids = null) {
  if (!supabase) return false;
  if (Array.isArray(ids) && ids.length === 0) return true;
  let query = supabase
    .from(ALERT_TABLE)
    .update({
      acknowledged: true,
      acknowledged_at: new Date().toISOString(),
    })
    .eq("level", "alert")
    .eq("acknowledged", false);
  if (Array.isArray(ids)) query = query.in("id", ids);
  const { error } = await query;
  if (error) {
    warnOnce("acknowledge alert logs", error);
    return false;
  }
  return true;
}

export async function deleteAlertLog(id) {
  if (!supabase || !id) return false;
  const { error } = await supabase.from(ALERT_TABLE).delete().eq("id", id);
  if (error) {
    warnOnce("delete alert log", error);
    return false;
  }
  return true;
}

export async function clearAlertLogs() {
  if (!supabase) return false;
  const { error } = await supabase.from(ALERT_TABLE).delete().neq("id", "");
  if (error) {
    warnOnce("clear alert logs", error);
    return false;
  }
  return true;
}

export async function pruneAlertLogsOlderThan(retentionMs = LOG_RETENTION_MS) {
  if (!supabase) return false;
  const cutoff = new Date(Date.now() - retentionMs).toISOString();
  const { error } = await supabase
    .from(ALERT_TABLE)
    .delete()
    .lt("created_at", cutoff);
  if (error) {
    warnOnce("prune alert logs", error);
    return false;
  }
  return true;
}

export async function fetchAuditLogs(limit = 400) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from(AUDIT_TABLE)
    .select("*")
    .gte("created_at", auditRetentionCutoffIso())
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    warnOnce("fetch audit logs", error);
    return [];
  }
  return (data || []).map(auditFromRow);
}

export async function insertAuditLogs(entries) {
  if (!supabase || !Array.isArray(entries) || entries.length === 0) return false;
  const { error } = await supabase.from(AUDIT_TABLE).upsert(
    entries.map(auditToRow),
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) {
    warnOnce("insert audit logs", error);
    return false;
  }
  return true;
}

export async function deleteAuditLog(id) {
  if (!supabase || !id) return false;
  const { error } = await supabase.from(AUDIT_TABLE).delete().eq("id", id);
  if (error) {
    warnOnce("delete audit log", error);
    return false;
  }
  return true;
}

export async function clearAuditLogs() {
  if (!supabase) return false;
  const { error } = await supabase.from(AUDIT_TABLE).delete().neq("id", "");
  if (error) {
    warnOnce("clear audit logs", error);
    return false;
  }
  return true;
}

export async function pruneAuditLogsOlderThan(
  retentionMs = AUDIT_LOG_RETENTION_MS,
) {
  if (!supabase) return false;
  const cutoff = new Date(Date.now() - retentionMs).toISOString();
  const { error } = await supabase
    .from(AUDIT_TABLE)
    .delete()
    .lt("created_at", cutoff);
  if (error) {
    warnOnce("prune audit logs", error);
    return false;
  }
  return true;
}

function subscribeTable(table, handlers, mapper) {
  if (!supabase) return () => {};
  let channel = null;
  try {
    channel = supabase
      .channel(
        `realtime-${table}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        (payload) => {
          if (payload.eventType === "DELETE") {
            handlers.onDelete?.(payload.old ?? {});
          } else if (payload.new) {
            handlers.onUpsert?.(mapper(payload.new), payload.eventType);
          }
        },
      )
      .subscribe();
  } catch (error) {
    warnOnce(`realtime ${table}`, error);
  }
  return () => {
    if (channel) supabase.removeChannel(channel);
  };
}

export function subscribeAlertLogChanges(handlers = {}) {
  return subscribeTable(ALERT_TABLE, handlers, alertFromRow);
}

export function subscribeAuditLogChanges(handlers = {}) {
  return subscribeTable(AUDIT_TABLE, handlers, auditFromRow);
}
