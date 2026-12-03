// src/hooks/auditLog.js
// Audit Log — บันทึกพฤติกรรมการใช้งานเว็บ (session activity)
// เก็บใน memory ระหว่างเปิดแอป (ภายหลังสามารถส่งเข้า Supabase ได้)
// ใช้งาน:
//   import { pushAudit } from "../hooks/auditLog";
//   pushAudit("NAV", "Opened Analytics", "info");
//   // หรืออ่านใน component: const entries = useAuditLog();
import { useSyncExternalStore } from "react";

let seq = 0;
const listeners = new Set();

function timeStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function make(action, detail, level = "info") {
  seq += 1;
  return { id: `audit-${seq}`, time: timeStr(), action, detail, level };
}

let entries = [
  make("SYSTEM", "Session started", "info"),
  make("SYSTEM", "Digital Twin UI ready", "info"),
];

function notify() {
  listeners.forEach((fn) => fn());
}

export function pushAudit(action, detail, level = "info") {
  entries = [make(action, detail, level), ...entries].slice(0, 300);
  notify();
}

export function subscribeAudit(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const getSnapshot = () => entries;

export function useAuditLog() {
  return useSyncExternalStore(subscribeAudit, getSnapshot, getSnapshot);
}
