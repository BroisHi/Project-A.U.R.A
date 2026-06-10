"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);

    const response = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const result = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(result.error || "Unable to process your request.");
    } else {
      setMessage(result.message || "If that email exists, we sent a reset link.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md p-8 rounded-3xl glass-panel border border-white/10">
        <h1 className="text-3xl font-bold mb-3" style={{ color: 'var(--accent)' }}>
          Forgot Password
        </h1>
        <p className="text-sm mb-6" style={{ color: '#a3b8c3', fontFamily: 'JetBrains Mono', lineHeight: 1.7 }}>
          Enter your email and we will send you a secure link to reset your password.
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
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-2xl px-4 py-3 outline-none"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--panel-border)',
                color: '#e5e2e3',
                fontFamily: 'JetBrains Mono',
              }}
              placeholder="you@example.com"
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
            {loading ? 'Sending...' : 'Send Reset Link'}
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
