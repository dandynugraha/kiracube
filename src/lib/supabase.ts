"use client";

// Supabase client — anon key memang public-by-design (dilindungi RLS).
// Env var menimpa fallback; fallback dipakai supaya build GitHub Pages jalan tanpa secrets.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://zyqgmqqbknvsmbdjpspx.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp5cWdtcXFia252c21iZGpwc3B4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM3NDkwMzgsImV4cCI6MjA5OTMyNTAzOH0.B_UPS9midY4OBfTDDPmb9WNptHC9zbKf0rY68JQVtvk";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}
