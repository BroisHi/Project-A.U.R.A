"use client";

import { signOut } from "next-auth/react";

export default function SignOutButton() {
  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/auth/login" });
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="px-5 py-3 rounded-lg text-center font-semibold transition-all"
      style={{
        background: 'var(--accent)',
        color: '#002022',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      Sign Out
    </button>
  );
}
