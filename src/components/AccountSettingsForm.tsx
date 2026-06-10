"use client";

import { useState, useRef } from "react";
import { useSession } from "next-auth/react";

type Props = {
  email: string;
  name?: string | null;
  image?: string | null;
};

export default function AccountSettingsForm({ email, name, image }: Props) {
  const { update: updateSession } = useSession();
  const [displayName, setDisplayName] = useState(name ?? "");
  const [profilePic, setProfilePic] = useState<string | null>(image ?? null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password && password !== confirm) {
      setMessage("Passwords do not match");
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const resp = await fetch("/api/auth/update-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: displayName || undefined,
          password: password || undefined,
          image: profilePic,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setMessage("Profile updated successfully.");
        setPassword("");
        setConfirm("");
        await updateSession({ name: data.name, image: data.image });
      } else {
        const data = await resp.json();
        setMessage(data?.error || "Failed to update profile.");
      }
    } catch {
      setMessage("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (file: File) => {
    setMessage(null);
    setSaving(true);
    try {
      const reader = new FileReader();
      const dataUrl: string = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });
      const filename = `${Date.now()}-${file.name.replace(/[^a-z0-9.-]/gi, "_")}`;
      const resp = await fetch("/api/auth/upload-avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename, dataUrl }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setProfilePic(data.url);
        setMessage("Profile picture updated. Click Save Changes to persist.");
      } else {
        const d = await resp.json();
        setMessage(d?.error || "Upload failed");
      }
    } catch {
      setMessage("Upload failed");
    } finally {
      setSaving(false);
      setEditOpen(false);
    }
  };

  const handleRemovePhoto = () => {
    setProfilePic(null);
    setEditOpen(false);
    setMessage("Profile picture removed. Click Save Changes to persist.");
  };

  const initials = displayName ? displayName.charAt(0).toUpperCase() : email.charAt(0).toUpperCase();

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col md:flex-row gap-8 md:gap-12">
        <div className="flex-1 space-y-5">
          <div>
            <label className="block text-[10px] mb-2 uppercase tracking-[0.24em]" style={{ color: "rgba(255,255,255,0.65)", fontFamily: "JetBrains Mono" }}>
              Display Name
            </label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-3 rounded-[16px] transition-colors"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", color: "#f8fafc", fontFamily: "Inter", fontSize: "15px", outline: "none" }}
              onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--panel-border)")}
            />
          </div>

          <div>
            <label className="block text-[10px] mb-2 uppercase tracking-[0.24em]" style={{ color: "rgba(255,255,255,0.65)", fontFamily: "JetBrains Mono" }}>
              Email
            </label>
            <input value={email} disabled className="w-full px-4 py-3 rounded-[16px]" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.45)", fontFamily: "Inter", fontSize: "15px", cursor: "not-allowed" }} />
          </div>

          <div>
            <label className="block text-[10px] mb-2 uppercase tracking-[0.24em]" style={{ color: "rgba(255,255,255,0.65)", fontFamily: "JetBrains Mono" }}>
              New Password
            </label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              className="w-full px-4 py-3 rounded-[16px] transition-colors"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", color: "#f8fafc", fontFamily: "Inter", fontSize: "15px", outline: "none" }}
              onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--panel-border)")}
            />
          </div>

          <div>
            <label className="block text-[10px] mb-2 uppercase tracking-[0.24em]" style={{ color: "rgba(255,255,255,0.65)", fontFamily: "JetBrains Mono" }}>
              Confirm Password
            </label>
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              type="password"
              className="w-full px-4 py-3 rounded-[16px] transition-colors"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", color: "#f8fafc", fontFamily: "Inter", fontSize: "15px", outline: "none" }}
              onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--panel-border)")}
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 md:pt-1">
          <span className="text-xs uppercase tracking-widest mb-1" style={{ color: "rgba(185,202,203,0.6)", fontFamily: "JetBrains Mono" }}>
            Profile Picture
          </span>

          <div className="relative" style={{ width: 100, height: 100 }}>
            {profilePic ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profilePic} alt="avatar" style={{ width: 100, height: 100, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--panel-border)", display: "block" }} />
            ) : (
              <div style={{ width: 100, height: 100, borderRadius: "50%", background: "var(--accent-glow)", border: "2px solid var(--panel-border)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent)", fontFamily: "JetBrains Mono", fontWeight: 700, fontSize: "32px" }}>
                {initials}
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setEditOpen((v) => !v)}
                style={{ position: "absolute", bottom: -8, left: "50%", transform: "translateX(-50%)", background: "rgba(18,18,20,0.95)", border: "1px solid var(--panel-border)", color: "#e5e2e3", fontFamily: "Inter", fontSize: "12px", fontWeight: 500, padding: "4px 12px", borderRadius: "20px", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", whiteSpace: "nowrap", zIndex: 10 }}
                className="transition-colors"
              >
                <span style={{ fontFamily: "Material Symbols Outlined", fontSize: "13px", lineHeight: 1 }}>edit</span>
                Edit
              </button>

              {editOpen && (
                <div ref={dropdownRef} style={{ position: "absolute", top: "calc(100% + 10px)", left: "50%", transform: "translateX(-50%)", background: "rgba(18,18,20,0.98)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "6px", zIndex: 50, minWidth: "150px", boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors" style={{ color: "#e5e2e3", fontFamily: "Inter", background: "transparent", border: "none", cursor: "pointer" }} onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent-glow)")} onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}> 
                    <span style={{ fontFamily: "Material Symbols Outlined", fontSize: "16px", color: "rgba(185,202,203,0.6)" }}>upload</span>
                    Upload Photo
                  </button>
                  <button type="button" onClick={handleRemovePhoto} className="w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors" style={{ color: "#ff8a8a", fontFamily: "Inter", background: "transparent", border: "none" }} onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,100,100,0.07)")} onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                    <span style={{ fontFamily: "Material Symbols Outlined", fontSize: "16px" }}>delete</span>
                    Remove Photo
                  </button>

                  <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {message && (
        <p className="text-sm" style={{ color: message.includes("successfully") || message.includes("updated") || message.includes("removed") ? "var(--accent)" : "#ff8a8a", fontFamily: "Inter" }}>
          {message}
        </p>
      )}

      <div>
        <button type="submit" disabled={saving} style={{ background: "var(--accent)", color: "#002022", fontFamily: "JetBrains Mono", fontSize: "13px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.18em", padding: "14px 28px", borderRadius: "18px", border: "none", cursor: saving ? "wait" : "pointer", boxShadow: "0 0 20px var(--accent-glow)" }} className="hover:shadow-[0_0_28px_var(--accent-glow)] active:scale-95 transition-all disabled:opacity-50">
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
