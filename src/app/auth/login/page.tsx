"use client";

import { useState, useEffect, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState("theme-moon");

  useEffect(() => {
    const savedMode = localStorage.getItem("aura-mode");
    if (savedMode === "chen") {
      setTheme("theme-chen");
    } else {
      setTheme("theme-moon");
    }
  }, []);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password.trim()) {
      setError("Password cannot be empty.");
      return;
    }

    setLoading(true);
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid email or password. Please try again.");
      setLoading(false);
    } else {
      router.push("/chat");
    }
  };

  return (
    <div className={`${theme} min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden`} style={{ background: '#050506' }}>

      {/* Background grid */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `linear-gradient(var(--accent-strong) 1px, transparent 1px),
            linear-gradient(90deg, var(--accent-strong) 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Glow orb */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full opacity-5"
        style={{ background: 'radial-gradient(circle, var(--accent), transparent)' }}
      />

      {/* Card */}
      <div className="relative z-10 w-full max-w-md rounded-[32px] glass-panel px-8 py-10 max-h-[calc(100vh-5rem)] overflow-y-auto" style={{ background: 'rgba(10, 10, 12, 0.95)', boxShadow: '0 40px 120px rgba(0,0,0,0.55)' }}>

        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/">
            <h1 className="text-4xl font-bold tracking-[0.32em] mb-2 cursor-pointer aura-glow"
              style={{ color: 'var(--accent)', fontFamily: 'JetBrains Mono' }}>
              A.U.R.A
            </h1>
          </Link>
          <p className="tracking-[0.36em] uppercase text-[10px]" style={{ color: 'rgba(255,255,255,0.7)', fontFamily: 'JetBrains Mono' }}>
            identity verification required
          </p>
        </div>

        {/* Form */}
        <div className="glass-panel p-8 rounded-[28px]" style={{ background: 'rgba(9,9,12,0.94)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-2 mb-6">
            <span className="w-2 h-2 rounded-full pulse-dot" style={{ background: 'var(--accent)' }} />
            <span className="uppercase tracking-[0.24em] text-[11px]" style={{ color: 'var(--accent)', fontFamily: 'JetBrains Mono' }}>
              System Access
            </span>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg text-sm"
              style={{ background: 'rgba(255,100,100,0.1)', border: '1px solid rgba(255,100,100,0.3)', color: '#ff6464', fontFamily: 'JetBrains Mono', fontSize: '11px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] tracking-[0.24em] uppercase mb-2" style={{ color: 'rgba(255,255,255,0.65)', fontFamily: 'JetBrains Mono' }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full mt-1 px-4 py-3 rounded-lg outline-none transition-all"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#f8fafc',
                  fontFamily: 'Inter',
                  fontSize: '14px',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)' }
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
                placeholder="user@domain.com"
              />
            </div>

            <div>
              <label className="block text-[10px] tracking-[0.24em] uppercase mb-2" style={{ color: 'rgba(255,255,255,0.65)', fontFamily: 'JetBrains Mono' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                className="w-full mt-1 px-4 py-3 rounded-lg outline-none transition-all"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#f8fafc',
                  fontFamily: 'Inter',
                  fontSize: '14px',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)' }
                onBlur={e => e.target.style.borderColor = 'var(--panel-border)'}
                placeholder="••••••••"
              />
            </div>

            <div className="flex justify-end">
              <Link href="/auth/forgot-password"
                className="text-[10px] uppercase tracking-[0.24em]"
                style={{ fontFamily: 'JetBrains Mono', color: 'var(--accent)' }}>
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-[20px] font-semibold transition-all duration-300 mt-2"
              style={{
                background: loading ? 'var(--accent-strong)' : 'var(--accent)',
                color: '#002022',
                fontFamily: 'JetBrains Mono',
                fontSize: '13px',
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: loading ? '0 0 24px rgba(255,255,255,0.18)' : '0 0 18px var(--accent-glow)',
              }}>
              {loading ? 'AUTHENTICATING...' : 'SYNCHRONIZE'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-[11px]" style={{ fontFamily: 'JetBrains Mono', color: 'rgba(255,255,255,0.58)' }}>
              No access credentials?{' '}
            </span>
            <Link href="/auth/register"
              className="text-[11px] uppercase tracking-[0.24em]"
              style={{ fontFamily: 'JetBrains Mono', color: 'var(--accent)' }}>
              Register
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}