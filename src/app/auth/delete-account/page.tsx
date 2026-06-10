"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";

export default function DeleteAccountPage() {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    if (!window.confirm("This will permanently delete your account and all conversation data. Continue?")) {
      return;
    }

    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch("/api/auth/delete-account", {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Unable to delete your account.");
        setIsDeleting(false);
        return;
      }

      await signOut({ callbackUrl: "/auth/register" });
    } catch (err) {
      setError("Unable to delete your account. Please try again later.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl p-10 rounded-3xl glass-panel border border-white/10">
        <h1 className="text-4xl font-bold mb-4" style={{ color: '#ff6464' }}>
          Confirm Account Deletion
        </h1>
        <p className="text-sm mb-6" style={{ color: '#e5e2e3', fontFamily: 'JetBrains Mono', lineHeight: 1.8 }}>
          Deleting your account will remove your user profile, conversations, and messages permanently from the system. This action cannot be undone.
        </p>

        {error && (
          <div className="mb-4 rounded-xl px-4 py-3" style={{ background: 'rgba(255,100,100,0.12)', color: '#ff8b8b', border: '1px solid rgba(255,100,100,0.3)' }}>
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div className="rounded-2xl bg-white/5 p-6 border border-white/10">
            <p style={{ color: '#a3b8c3', fontFamily: 'JetBrains Mono' }}>
              Please be sure you want to delete your account before proceeding. If you need to keep your data, return to your account settings or chat page instead.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="w-full px-6 py-4 rounded-2xl font-semibold text-base transition-all"
            style={{
              background: isDeleting ? 'rgba(255,100,100,0.5)' : '#ff6464',
              color: '#111',
              cursor: isDeleting ? 'not-allowed' : 'pointer',
            }}
          >
            {isDeleting ? 'Deleting account...' : 'Delete My Account'}
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/auth/settings" className="block text-center text-sm font-semibold" style={{ color: 'var(--accent)' }}>
              Return to Settings
            </Link>
            <SignOutButton />
          </div>
        </div>
      </div>
    </div>
  );
}
