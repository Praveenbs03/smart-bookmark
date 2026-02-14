"use client";

import { useEffect, useState } from "react";
import { createClientSupabase } from "../lib/supabaseClient";
import type { Database } from "../types/database";

type Bookmark = Database["public"]["tables"]["bookmarks"]["Row"];

export default function BookmarkList() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const supabase = createClientSupabase();

  useEffect(() => {
    // Fetch initial bookmarks
    const fetchBookmarks = async () => {
      const { data, error } = await supabase
        .from("bookmarks")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching bookmarks:", error);
      } else {
        setBookmarks(data || []);
      }
      setLoading(false);
    };

    fetchBookmarks();

    // Helper function to add bookmark to list (used by both real-time and custom event)
    const addBookmarkToList = (newBookmark: Bookmark) => {
      setBookmarks((prev) => {
        // Check if bookmark already exists (avoid duplicates)
        if (prev.some((b) => b.id === newBookmark.id)) {
          return prev;
        }
        return [newBookmark, ...prev].sort((a, b) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
    };

    // Listen for custom events for immediate updates
    const handleBookmarkAdded = (event: Event) => {
      const customEvent = event as CustomEvent<Bookmark>;
      if (customEvent.detail) {
        console.log("Bookmark added event received:", customEvent.detail);
        addBookmarkToList(customEvent.detail);
      }
    };

    const handleBookmarkUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<Bookmark>;
      if (customEvent.detail) {
        console.log("Bookmark updated event received:", customEvent.detail);
        setBookmarks((prev) =>
          prev.map((bookmark) =>
            bookmark.id === customEvent.detail.id ? customEvent.detail : bookmark
          ).sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
        );
        // Exit edit mode if we're editing this bookmark
        setEditingId((currentEditingId) => {
          if (currentEditingId === customEvent.detail.id) {
            setEditTitle("");
            setEditUrl("");
            return null;
          }
          return currentEditingId;
        });
      }
    };

    window.addEventListener("bookmarkAdded", handleBookmarkAdded);
    window.addEventListener("bookmarkUpdated", handleBookmarkUpdated);

    // Set up real-time subscription for instant updates without refresh
    // RLS policies ensure we only receive events for our own bookmarks
    const channel = supabase
      .channel("bookmarks-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookmarks",
        },
        (payload) => {
          console.log("Real-time event received:", payload.eventType, payload);
          
          // Handle different event types directly without refetching
          if (payload.eventType === "INSERT") {
            // Add new bookmark to the list (at the top since newest first)
            const newBookmark = payload.new as Bookmark;
            addBookmarkToList(newBookmark);
          } else if (payload.eventType === "UPDATE") {
            // Update existing bookmark in the list
            // payload.new only contains fields that were updated, not all fields
            try {
              const updatedFields = payload.new as Record<string, any> | null;
              const oldData = payload.old as Record<string, any> | null;
              const bookmarkId = updatedFields?.id || oldData?.id;
              
              if (bookmarkId && updatedFields) {
                setBookmarks((prev) =>
                  prev.map((bookmark) => {
                    if (bookmark.id === bookmarkId) {
                      // Safely merge updated fields with existing bookmark
                      // Only include fields that actually exist in the payload
                      const merged: Bookmark = {
                        ...bookmark,
                        // Update title if it exists in payload
                        ...(updatedFields.title && { title: String(updatedFields.title) }),
                        // Update url if it exists in payload
                        ...(updatedFields.url && { url: String(updatedFields.url) }),
                        // Update updated_at if it exists in payload, otherwise keep existing
                        updated_at: updatedFields.updated_at ? String(updatedFields.updated_at) : bookmark.updated_at,
                      };
                      return merged;
                    }
                    return bookmark;
                  }).sort((a, b) => 
                    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                  )
                );
                // Exit edit mode if we're editing this bookmark
                setEditingId((currentEditingId) => {
                  if (currentEditingId === bookmarkId) {
                    setEditTitle("");
                    setEditUrl("");
                    return null;
                  }
                  return currentEditingId;
                });
              }
            } catch (err) {
              console.error("Error processing UPDATE event:", err);
              // If real-time update fails, refetch to get latest state
              supabase
                .from("bookmarks")
                .select("*")
                .order("created_at", { ascending: false })
                .then(({ data, error }) => {
                  if (!error && data) {
                    setBookmarks(data);
                  }
                });
            }
          } else if (payload.eventType === "DELETE") {
            // Remove deleted bookmark from the list
            const deletedId = payload.old.id;
            setBookmarks((prev) => prev.filter((bookmark) => bookmark.id !== deletedId));
            // Exit edit mode if we're editing this bookmark
            setEditingId((currentEditingId) => {
              if (currentEditingId === deletedId) {
                setEditTitle("");
                setEditUrl("");
                return null;
              }
              return currentEditingId;
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("Real-time subscription active");
        } else if (status === "CHANNEL_ERROR") {
          console.error("Real-time subscription error");
        } else {
          console.log("Subscription status:", status);
        }
      });

    return () => {
      window.removeEventListener("bookmarkAdded", handleBookmarkAdded);
      window.removeEventListener("bookmarkUpdated", handleBookmarkUpdated);
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this bookmark?")) {
      return;
    }

    // Optimistically remove from UI immediately
    setBookmarks((prev) => prev.filter((bookmark) => bookmark.id !== id));
    setEditingId((currentEditingId) => {
      if (currentEditingId === id) {
        setEditTitle("");
        setEditUrl("");
        return null;
      }
      return currentEditingId;
    });

    const { error } = await supabase.from("bookmarks").delete().eq("id", id);

    if (error) {
      // If delete failed, refetch to restore the correct state
      const { data } = await supabase
        .from("bookmarks")
        .select("*")
        .order("created_at", { ascending: false });
      if (data) {
        setBookmarks(data);
      }
      console.error("Error deleting bookmark:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      
      let errorMessage = "Failed to delete bookmark";
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.code) {
        errorMessage = `Error code: ${error.code}`;
      } else if (error.details) {
        errorMessage = error.details;
      }
      
      const errorString = JSON.stringify(error).toLowerCase();
      if (errorString.includes("row-level security") || errorString.includes("rls") || errorString.includes("policy")) {
        errorMessage = "RLS policy error. Please run the comprehensive-rls-fix.sql script in Supabase SQL Editor.";
      } else if (errorString.includes("permission denied") || errorString.includes("permission")) {
        errorMessage = "Permission denied. You can only delete your own bookmarks.";
      }
      
      alert(`Failed to delete bookmark: ${errorMessage}`);
    }
  };

  const handleEdit = (bookmark: Bookmark) => {
    setEditingId(bookmark.id);
    setEditTitle(bookmark.title);
    setEditUrl(bookmark.url);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle("");
    setEditUrl("");
  };

  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim() || !editUrl.trim()) {
      alert("Please fill in both URL and title");
      return;
    }

    // Validate URL format
    try {
      new URL(editUrl);
    } catch {
      alert("Please enter a valid URL (e.g., https://example.com)");
      return;
    }

    // Check authentication
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      alert("Please log in again");
      return;
    }

    try {
      // Note: updated_at is automatically set by the database trigger
      const { data, error } = await supabase
        .from("bookmarks")
        .update({
          title: editTitle.trim(),
          url: editUrl.trim(),
        })
        .eq("id", id)
        .select()
        .single();

      if (error) {
        console.error("Error updating bookmark:", error);
        console.error("Error type:", typeof error);
        console.error("Error constructor:", error?.constructor?.name);
        console.error("Error details:", JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
        
        // Handle different error types
        let errorMessage = "Failed to update bookmark";
        
        // Check all possible error properties
        const errorObj = error as any;
        if (errorObj?.message) {
          errorMessage = errorObj.message;
        } else if (errorObj?.code) {
          errorMessage = `Error code: ${errorObj.code}`;
        } else if (errorObj?.details) {
          errorMessage = errorObj.details;
        } else if (errorObj?.hint) {
          errorMessage = errorObj.hint;
        } else if (errorObj?.error_description) {
          errorMessage = errorObj.error_description;
        }
        
        // Provide more helpful error messages based on error content
        const errorString = JSON.stringify(error, Object.getOwnPropertyNames(error)).toLowerCase();
        if (errorString.includes("row-level security") || errorString.includes("rls") || errorString.includes("policy")) {
          errorMessage = "RLS policy error. Please run the comprehensive-rls-fix.sql script in Supabase SQL Editor to fix the UPDATE policy.";
        } else if (errorString.includes("permission denied") || errorString.includes("permission")) {
          errorMessage = "Permission denied. You can only update your own bookmarks. Please check your RLS policies.";
        } else if (errorString.includes("jwt") || errorString.includes("auth")) {
          errorMessage = "Authentication error. Please sign in again.";
        } else if (errorString.includes("not found") || errorString.includes("does not exist") || errorString.includes("no rows")) {
          errorMessage = "Bookmark not found. It may have been deleted or you don't have permission to edit it.";
        } else if (!data && !errorMessage.includes("RLS") && !errorMessage.includes("permission")) {
          errorMessage = "Update failed. This might be an RLS policy issue. Please run comprehensive-rls-fix.sql in Supabase.";
        }
        
        alert(`Failed to update bookmark: ${errorMessage}`);
      } else if (!data) {
        // No error but also no data - likely RLS blocked it
        console.warn("Update returned no data - likely RLS policy issue");
        alert("Update failed. No rows were updated. This might be an RLS policy issue. Please run comprehensive-rls-fix.sql in Supabase SQL Editor.");
      } else if (data) {
        // Success - update local state immediately
        setBookmarks((prev) =>
          prev.map((bookmark) =>
            bookmark.id === data.id ? data : bookmark
          ).sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
        );
        // Dispatch custom event for immediate update (backup for real-time)
        window.dispatchEvent(new CustomEvent("bookmarkUpdated", { detail: data }));
        setEditingId(null);
        setEditTitle("");
        setEditUrl("");
        console.log("Bookmark updated successfully:", data);
      }
    } catch (err) {
      // Catch any unexpected errors
      console.error("Unexpected error updating bookmark:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      alert(`Failed to update bookmark: ${errorMessage || "An unexpected error occurred"}`);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8 text-gray-500">Loading bookmarks...</div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No bookmarks yet. Add your first bookmark above!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {bookmarks.map((bookmark) => (
        <div
          key={bookmark.id}
          className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow"
        >
          {editingId === bookmark.id ? (
            // Edit mode
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Enter bookmark title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  URL
                </label>
                <input
                  type="url"
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="https://example.com"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSaveEdit(bookmark.id)}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            // View mode
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <a
                  href={bookmark.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lg font-semibold text-blue-600 dark:text-blue-400 hover:underline block truncate"
                >
                  {bookmark.title}
                </a>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-1">
                  {bookmark.url}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  {new Date(bookmark.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2 ml-4">
                <button
                  onClick={() => handleEdit(bookmark)}
                  className="px-3 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                  aria-label="Edit bookmark"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                </button>
                <button
                  onClick={() => handleDelete(bookmark.id)}
                  className="px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                  aria-label="Delete bookmark"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
