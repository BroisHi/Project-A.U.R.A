"use client";

import { useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function ResetPasswordPage() {
  const params = useParams();
  const router = useRouter();
  const token = typeof params.token === "string" ? params.token : "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("Invalid reset link.");
      return;
    }

    if (!password || !confirmPassword) {
      setError("Both fields are required.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const response = await fetch(`/api/auth/reset-password/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, confirm: confirmPassword }),
    });

    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(data.error || "Unable to reset password.");
      return;
    }

    setMessage("Password reset successfully. Redirecting to login...");
    setTimeout(() => router.push("/auth/login"), 1800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md p-8 rounded-3xl glass-panel border border-white/10">
        <h1 className="text-3xl font-bold mb-3" style={{ color: 'var(--accent)' }}>
          Reset Password
        </h1>
        <p className="text-sm mb-6" style={{ color: '#a3b8c3', fontFamily: 'JetBrains Mono', lineHeight: 1.7 }}>
          Enter your new password below to update your account.
        </p>

        {error && (
          <div className="mb-4 rounded-xl px-4 py-3" style={{ background: 'rgba(255,100,100,0.12)', color: '#ff8b8b' }}>
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-xl px-4 py-3" style={{ background: 'var(--accent-glow)', color: '#b7fbff' }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-[0.25em] mb-2" style={{ color: 'var(--accent)', fontFamily: 'JetBrains Mono' }}>
              New Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-2xl px-4 py-3 outline-none"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--panel-border)',
                color: '#e5e2e3',
                fontFamily: 'JetBrains Mono',
              }}
              placeholder="New password"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.25em] mb-2" style={{ color: 'var(--accent)', fontFamily: 'JetBrains Mono' }}>
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full rounded-2xl px-4 py-3 outline-none"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--panel-border)',
                color: '#e5e2e3',
                fontFamily: 'JetBrains Mono',
              }}
              placeholder="Confirm new password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl py-3 font-semibold"
            style={{
                background: loading ? 'var(--accent-strong)' : 'var(--accent)',
                color: '#002022',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
          >
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm" style={{ color: '#a3b8c3', fontFamily: 'JetBrains Mono' }}>
          Remembered your password?{' '}
          <Link href="/auth/login" style={{ color: 'var(--accent)' }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
