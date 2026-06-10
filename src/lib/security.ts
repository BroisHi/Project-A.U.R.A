import type { NextRequest } from "next/server";

type RateEntry = {
  count: number;
  reset: number;
};

type LockEntry = {
  attempts: number;
  lockedUntil: number;
};

const rateMap = new Map<string, RateEntry>();
const loginLockMap = new Map<string, LockEntry>();

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;

export function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validatePassword(password: string) {
  return /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{16,}$/.test(password);
}

export function getClientIp(request: Request | NextRequest) {
  const forwarded = request.headers.get?.("x-forwarded-for") || request.headers.get?.("x-real-ip");
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }

  return "unknown";
}

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const existing = rateMap.get(key);

  if (existing && existing.reset <= now) {
    rateMap.delete(key);
  }

  const entry = rateMap.get(key) ?? { count: 0, reset: now + windowMs };
  entry.count += 1;
  rateMap.set(key, entry);

  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    reset: Math.max(0, entry.reset - now),
  };
}

export function checkLoginLock(key: string) {
  const now = Date.now();
  const entry = loginLockMap.get(key);
  if (!entry) {
    return { allowed: true };
  }

  if (entry.lockedUntil <= now) {
    loginLockMap.delete(key);
    return { allowed: true };
  }

  return {
    allowed: false,
    retryAfter: entry.lockedUntil - now,
    attempts: entry.attempts,
  };
}

export function recordFailedLogin(key: string) {
  const now = Date.now();
  const entry = loginLockMap.get(key) ?? { attempts: 0, lockedUntil: 0 };
  entry.attempts += 1;

  if (entry.attempts >= MAX_LOGIN_ATTEMPTS) {
    entry.lockedUntil = now + LOGIN_LOCKOUT_MS;
  }

  loginLockMap.set(key, entry);
  return entry;
}

export function resetLoginLock(key: string) {
  loginLockMap.delete(key);
}
