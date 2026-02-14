"use client";

import { useEffect, useState } from "react";
import { createClientSupabase } from "../lib/supabaseClient";

export default function DatabaseDiagnostics() {
  const [checks, setChecks] = useState<Array<{ name: string; status: "checking" | "pass" | "fail"; message: string }>>([]);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const supabase = createClientSupabase();

  const runDiagnostics = async () => {
    setChecks([
      { name: "Checking authentication...", status: "checking", message: "" },
    ]);

    // Check 1: Authentication
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    if (authError || !session) {
      setChecks([{ name: "Authentication", status: "fail", message: "You are not signed in. Please sign in with Google first." }]);
      return;
    }
    setChecks([{ name: "Authentication", status: "pass", message: `Signed in as ${session.user.email}` }]);

    // Check 2: Table exists
    setChecks(prev => [...prev, { name: "Checking table...", status: "checking", message: "" }]);
    const { error: tableError } = await supabase.from("bookmarks").select("id").limit(1);
    if (tableError) {
      if (tableError.message?.includes("Could not find the table")) {
        setChecks(prev => [...prev.slice(0, -1), { name: "Table exists", status: "fail", message: "The 'bookmarks' table doesn't exist. Run the SQL script in Supabase SQL Editor." }]);
      } else {
        setChecks(prev => [...prev.slice(0, -1), { name: "Table exists", status: "fail", message: tableError.message }]);
      }
      return;
    }
    setChecks(prev => [...prev.slice(0, -1), { name: "Table exists", status: "pass", message: "Bookmarks table found" }]);

    // Check 3: Can insert (test)
    setChecks(prev => [...prev, { name: "Testing insert...", status: "checking", message: "" }]);
    const testInsert = {
      url: "https://test.example.com",
      title: "Test Bookmark - Delete Me",
    };
    const { data: insertData, error: insertError } = await supabase
      .from("bookmarks")
      .insert(testInsert)
      .select()
      .single();

    if (insertError) {
      let errorMsg = insertError.message;
      if (errorMsg.includes("row-level security")) {
        errorMsg = "RLS policy issue. Check your INSERT policy in Supabase.";
      } else if (errorMsg.includes("permission denied")) {
        errorMsg = "Permission denied. Check RLS policies.";
      }
      setChecks(prev => [...prev.slice(0, -1), { name: "Can insert", status: "fail", message: errorMsg }]);
      return;
    }

    // Delete test bookmark
    if (insertData?.id) {
      await supabase.from("bookmarks").delete().eq("id", insertData.id);
    }
    setChecks(prev => [...prev.slice(0, -1), { name: "Can insert", status: "pass", message: "Insert test successful" }]);

    // Check 4: Can read
    setChecks(prev => [...prev, { name: "Testing read...", status: "checking", message: "" }]);
    const { error: readError } = await supabase.from("bookmarks").select("*").limit(1);
    if (readError) {
      setChecks(prev => [...prev.slice(0, -1), { name: "Can read", status: "fail", message: readError.message }]);
      return;
    }
    setChecks(prev => [...prev.slice(0, -1), { name: "Can read", status: "pass", message: "Read test successful" }]);
  };

  useEffect(() => {
    if (showDiagnostics) {
      runDiagnostics();
    }
  }, [showDiagnostics]);

  if (!showDiagnostics) {
    return (
      <button
        onClick={() => setShowDiagnostics(true)}
        className="mb-4 px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
      >
        🔍 Run Database Diagnostics
      </button>
    );
  }

  return (
    <div className="mb-8 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-yellow-800 dark:text-yellow-200">Database Diagnostics</h3>
        <button
          onClick={() => {
            setShowDiagnostics(false);
            setChecks([]);
          }}
          className="text-yellow-800 dark:text-yellow-200 hover:text-yellow-900"
        >
          ✕
        </button>
      </div>
      <div className="space-y-2">
        {checks.map((check, index) => (
          <div key={index} className="flex items-start gap-2">
            <span className="mt-1">
              {check.status === "checking" && "⏳"}
              {check.status === "pass" && "✅"}
              {check.status === "fail" && "❌"}
            </span>
            <div className="flex-1">
              <div className="font-medium">{check.name}</div>
              {check.message && (
                <div className="text-sm text-gray-600 dark:text-gray-400">{check.message}</div>
              )}
            </div>
          </div>
        ))}
      </div>
      {checks.length > 0 && checks[checks.length - 1].status !== "checking" && (
        <button
          onClick={runDiagnostics}
          className="mt-4 px-4 py-2 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700"
        >
          Run Again
        </button>
      )}
    </div>
  );
}
