import { createClient } from "@supabase/supabase-js";

const url = (process.env.REACT_APP_SUPABASE_URL || "").trim();
const anonKey = (process.env.REACT_APP_SUPABASE_ANON_KEY || "").trim();

let client = null;

if (url && anonKey) {
  try {
    client = createClient(url, anonKey);
  } catch (error) {
    console.warn("[Supabase] Unable to initialise client:", error?.message || error);
  }
} else {
  console.warn(
    "[Supabase] Not configured: REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY missing at build time. Logs will not be persisted.",
  );
}

export const supabase = client;
export const isSupabaseConfigured = Boolean(supabase);
