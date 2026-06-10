"use client";

import { useState, useEffect, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState("theme-moon");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  useEffect(() => {
    const savedMode = localStorage.getItem("aura-mode");
    if (savedMode === "chen") {
      setTheme("theme-chen");
    } else {
      setTheme("theme-moon");
    }
  }, []);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{16,}$/;

  const validateEmail = (value: string) => emailRegex.test(value);
  const validatePassword = (value: string) => passwordRegex.test(value);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError("Name cannot be empty.");
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    if (!validatePassword(password)) {
      setError("Password must be 16+ chars with one uppercase letter, one number, and one special character.");
      return;
    }

    if (!termsAccepted) {
      setError("You must accept the Terms & Conditions and Privacy Policy to proceed.");
      return;
    }

    setLoading(true);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Registration failed.");
      setLoading(false);
    } else {
      const signInResult = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInResult?.error) {
        router.push("/auth/login?registered=true");
      } else {
        router.push("/chat");
      }
    }
  };

  return (
    <div className={`${theme} min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden`} style={{ background: '#050506' }}>

      {/* Background */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `linear-gradient(var(--accent-strong) 1px, transparent 1px), linear-gradient(90deg, var(--accent-strong) 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full opacity-5"
        style={{ background: `radial-gradient(circle, var(--accent), transparent)` }}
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
            new user registration
          </p>
        </div>

        {/* Form */}
        <div className="glass-panel p-8 rounded-[28px]" style={{ background: 'rgba(9,9,12,0.94)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-2 mb-6">
            <span className="w-2 h-2 rounded-full pulse-dot" style={{ background: 'var(--accent)' }} />
            <span className="uppercase tracking-[0.24em] text-[11px]" style={{ color: 'var(--accent)', fontFamily: 'JetBrains Mono' }}>
              Create Access Credentials
            </span>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg text-sm"
              style={{ background: 'rgba(255,100,100,0.1)', border: '1px solid rgba(255,100,100,0.3)', color: '#ff6464', fontFamily: 'JetBrains Mono', fontSize: '11px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">

            {/* Name */}
            <div>
              <label className="block text-[10px] tracking-[0.24em] uppercase mb-2" style={{ color: 'rgba(255,255,255,0.65)', fontFamily: 'JetBrains Mono' }}>
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className="w-full mt-1 px-4 py-3 rounded-lg outline-none transition-all"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#f8fafc',
                  fontFamily: 'Inter',
                  fontSize: '14px',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
                placeholder="Your name"
              />
            </div>

            {/* Email */}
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
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
                placeholder="user@domain.com"
              />
            </div>

            {/* Password */}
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
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
                placeholder="Min. 16 chars, upper case, number, special"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-[10px] tracking-[0.24em] uppercase mb-2" style={{ color: 'rgba(255,255,255,0.65)', fontFamily: 'JetBrains Mono' }}>
                Confirm Password
              </label>
              <input
                type="password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
                className="w-full mt-1 px-4 py-3 rounded-lg outline-none transition-all"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#f8fafc',
                  fontFamily: 'Inter',
                  fontSize: '14px',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
                placeholder="Repeat password"
              />
            </div>

            <div className="flex items-start gap-3 mt-4 mb-2">
              <input
                type="checkbox"
                id="terms"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                style={{
                  marginTop: "3px",
                  cursor: "pointer",
                  accentColor: "var(--accent)",
                }}
              />
              <label
                htmlFor="terms"
                style={{
                  fontFamily: "Inter",
                  fontSize: "12px",
                  color: "rgba(255, 255, 255, 0.7)",
                  lineHeight: "1.4",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                I accept the{" "}
                <span
                  onClick={(e) => {
                    e.preventDefault();
                    setShowTermsModal(true);
                  }}
                  style={{
                    color: "var(--accent)",
                    textDecoration: "underline",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Terms and Conditions
                </span>{" "}
                and Privacy Policy.
              </label>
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
              {loading ? 'CREATING ACCOUNT...' : 'INITIALIZE ACCOUNT'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-[11px]" style={{ fontFamily: 'JetBrains Mono', color: 'rgba(255,255,255,0.58)' }}>
              Already have access?{' '}
            </span>
            <Link href="/auth/login"
              className="text-[11px] uppercase tracking-[0.24em]"
              style={{ fontFamily: 'JetBrains Mono', color: 'var(--accent)' }}>
              Login
            </Link>
          </div>
        </div>
      </div>

      {showTermsModal && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
          style={{
            background: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(6px)",
          }}
        >
          <div
            className="glass-panel rounded-3xl max-w-lg w-full max-h-[80vh] flex flex-col p-8"
            style={{
              background: "rgba(12, 12, 15, 0.98)",
              border: "1px solid var(--panel-border)",
              boxShadow: "0 20px 80px rgba(0, 0, 0, 0.6), 0 0 30px var(--accent-glow)",
            }}
          >
            <h2
              style={{
                fontFamily: "JetBrains Mono",
                fontSize: "22px",
                fontWeight: "700",
                color: "var(--accent)",
                marginBottom: "16px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Terms & Conditions
            </h2>
            <div
              style={{
                fontFamily: "Inter",
                fontSize: "13px",
                color: "rgba(255, 255, 255, 0.8)",
                lineHeight: "1.6",
                overflowY: "auto",
                flex: 1,
                paddingRight: "8px",
                marginBottom: "24px",
              }}
              className="space-y-4 pr-2 scrollbar-thin"
            >
              <p className="font-semibold text-white">Last Updated: June 11, 2026</p>
              <p>
                Welcome to A.U.R.A (Adaptive Unified Response Assistant). Please read these Terms and Conditions ("Terms") carefully before using our systems and website interfaces.
              </p>
              
              <h3 className="text-white font-semibold mt-4">1. Acceptance of Terms</h3>
              <p>
                By creating an account and accessing the A.U.R.A platform, you agree to comply with and be bound by these Terms and our Privacy Policy. If you do not agree to these terms, you must not initialize an account or use our chat systems.
              </p>

              <h3 className="text-white font-semibold mt-4">2. Account Registration & Safety</h3>
              <p>
                To use our systems, you must create an account providing a valid email address and a strong password (minimum 16 characters containing uppercase, numbers, and special symbols). You are solely responsible for maintaining account access security.
              </p>

              <h3 className="text-white font-semibold mt-4">3. Permitted & Acceptable Use</h3>
              <p>
                You agree to use A.U.R.A chat services responsibly. Any attempt to modify, override, or jailbreak the personality parameters of the core AI models (Moon and Chen) is strictly prohibited. Furthermore, you must not use the platform to generate illegal, harmful, threatening, abusive, or malicious content.
              </p>

              <h3 className="text-white font-semibold mt-4">4. Guest Limitations</h3>
              <p>
                Guest users who have not registered an account are subject to a maximum limit of 5 prompts. Guest prompts and conversations are cached in temporary local browser state and are not saved on our databases. To access full limits and save chat history, users must synchronize a registered account.
              </p>

              <h3 className="text-white font-semibold mt-4">5. Privacy and Data Security</h3>
              <p>
                For authenticated users, conversations, prompts, and preferences are securely stored in our databases to enable continuity. We employ secure hashes and access rules to safeguard your credentials. We do not sell or lease user data to third parties.
              </p>

              <h3 className="text-white font-semibold mt-4">6. System Integrity and Termination</h3>
              <p>
                We reserve the right to suspend or terminate account access immediately, without prior notice, if you violate any provision of these Terms or engage in activities that threaten system integrity, bypass security layers, or exceed API allocations.
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                style={{
                  background: "var(--accent)",
                  color: "#002022",
                  fontFamily: "JetBrains Mono",
                  fontSize: "12px",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.15em",
                  padding: "12px 24px",
                  borderRadius: "12px",
                  border: "none",
                  cursor: "pointer",
                }}
                className="hover:shadow-[0_0_20px_var(--accent-glow)] active:scale-95 transition-all"
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}