import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

import AccountSettingsContainer from "@/components/AccountSettingsContainer";

export default async function AuthSettingsPage() {
  const session = await auth();

  if (!session?.user?.email) {
    redirect("/auth/login");
  }

  return (
    <div className="theme-moon min-h-screen flex items-center justify-center px-4 py-10" style={{ background: '#050506' }}>
      <div className="w-full max-w-3xl rounded-[32px] glass-panel overflow-hidden" style={{ background: 'rgba(8,8,10,0.94)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 40px 120px rgba(0,0,0,0.55)' }}>
        <div className="px-8 py-10 border-b border-white/10">
          <h1 className="text-4xl font-bold mb-3 aura-glow" style={{ color: 'var(--accent)' }}>
            Account Settings
          </h1>
          <p className="text-sm max-w-2xl" style={{ color: 'rgba(255,255,255,0.72)', fontFamily: 'JetBrains Mono', lineHeight: 1.9 }}>
            Manage your account privacy and data retention. Your conversations are linked exclusively to your secure account, and you can delete everything at any time.
          </p>
        </div>

        <div className="space-y-6 px-8 py-10">
          <div className="rounded-[28px] p-6" style={{ background: 'rgba(14,14,18,0.92)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#f8fafc' }}>
              Account Information
            </h2>
            <p className="text-sm mb-4" style={{ color: 'rgba(255,255,255,0.62)', fontFamily: 'JetBrains Mono' }}>
              Signed in as <span style={{ color: 'var(--accent)' }}>{session.user.email}</span>
            </p>

            {/* AccountSettingsForm client component */}
            <AccountSettingsContainer email={session.user.email} name={session.user.name} image={session.user.image} />
          </div>

          <div className="rounded-[28px] p-6" style={{ background: 'rgba(14,14,18,0.92)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#f8fafc' }}>
              Privacy & Data
            </h2>
            <p className="text-sm mb-4" style={{ color: 'rgba(255,255,255,0.62)', fontFamily: 'JetBrains Mono', lineHeight: 1.8 }}>
              We store your conversations and profile data only to provide your personal chat history and session persistence. You can request deletion at any time, which removes your user record and all linked conversation and message data.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/privacy" className="px-5 py-3 rounded-lg text-center font-semibold" style={{ background: 'var(--accent)', color: '#002022' }}>
                View Privacy Details
              </Link>
              <Link href="/auth/delete-account" className="px-5 py-3 rounded-lg text-center font-semibold" style={{ background: '#ff6464', color: '#111' }}>
                Delete Account
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 px-10 mb-10 flex justify-start">
          <Link href="/chat" className="px-5 py-4 rounded-lg text-center font-semibold" style={{ background: '#111', border: '1px solid rgba(255,255,255,0.08)', color: '#f8fafc' }}>
            Back to Chat
          </Link>
        </div>
      </div>
    </div>
  );
}
