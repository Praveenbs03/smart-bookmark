"use client";

import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gqzkkfbyiuczkqnrxnne.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

// Client-side Supabase client
// createBrowserClient automatically handles cookies in browser context
export const createClientSupabase = () => {
  if (!supabaseAnonKey) {
    console.error("NEXT_PUBLIC_SUPABASE_ANON_KEY is not set!");
  }
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
};

