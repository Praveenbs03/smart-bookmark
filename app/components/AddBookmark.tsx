"use client";

import { useEffect, useState } from "react";
import { createClientSupabase } from "../lib/supabaseClient";

export default function AddBookmark() {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClientSupabase();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url.trim() || !title.trim()) {
      alert("Please fill in both URL and title");
      return;
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      alert("Please enter a valid URL (e.g., https://example.com)");
      return;
    }

    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    
    if (!session) {
      alert("Please log in again");
      setLoading(false);
      return;
    }

    // Note: user_id is automatically set by the database trigger
    const { data, error } = await supabase
      .from("bookmarks")
      .insert({
        url: url.trim(),
        title: title.trim(),
      })
      .select()
      .single();

    if (error) {
      console.error("Error adding bookmark:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      
      let errorMessage = error.message || "Please try again.";
      
      // Provide more helpful error messages
      if (error.message?.includes("row-level security") || error.message?.includes("RLS")) {
        errorMessage = "RLS policy error. Please run the SQL fix script in Supabase (comprehensive-rls-fix.sql)";
      } else if (error.message?.includes("permission denied")) {
        errorMessage = "Permission denied. Please check your RLS policies in Supabase.";
      } else if (error.message?.includes("JWT")) {
        errorMessage = "Authentication error. Please sign in again.";
      }
      
      alert(`Failed to add bookmark: ${errorMessage}`);
    } else if (data) {
      setUrl("");
      setTitle("");
      // Success - dispatch custom event to immediately update the list
      // This ensures the bookmark appears instantly even if real-time has a delay
      window.dispatchEvent(new CustomEvent("bookmarkAdded", { detail: data }));
      console.log("Bookmark added successfully:", data);
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="mb-8">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Add New Bookmark</h2>
        <div className="space-y-4">
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Title
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter bookmark title"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div>
            <label
              htmlFor="url"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              URL
            </label>
            <input
              type="url"
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Adding..." : "Add Bookmark"}
          </button>
        </div>
      </div>
    </form>
  );
}
