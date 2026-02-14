"use client";

import { useEffect, useState } from "react";
import { createClientSupabase } from "./lib/supabaseClient";
import type { User } from "@supabase/supabase-js";
import AuthButton from "./components/AuthButton";
import AddBookmark from "./components/AddBookmark";
import BookmarkList from "./components/BookmarkList";
import DatabaseDiagnostics from "./components/DatabaseDiagnostics";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClientSupabase();

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }: { data: { session: { user: User } | null } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: string, session: { user: User } | null) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center space-y-6 p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-md w-full mx-4">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Smart Bookmark Manager
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Sign in with Google to start managing your bookmarks
          </p>
          <AuthButton />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            My Bookmarks
          </h1>
          <AuthButton />
        </div>
        <DatabaseDiagnostics />
        <AddBookmark />
        <BookmarkList />
      </div>
    </main>
  );
}
