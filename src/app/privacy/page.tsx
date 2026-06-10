import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl p-10 rounded-3xl glass-panel border border-white/10">
        <h1 className="text-4xl font-bold mb-4" style={{ color: 'var(--accent)' }}>
          Privacy & Data Policy
        </h1>
        <div className="space-y-6 text-sm" style={{ color: '#e5e2e3', fontFamily: 'JetBrains Mono', lineHeight: 1.8 }}>
          <section>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#e5e2e3' }}>
              What we store
            </h2>
            <p>
              Your account email, hashed password, and conversation history are stored securely in the database. We do not share your personal data with external parties except where required to support application functionality.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#e5e2e3' }}>
              Data deletion
            </h2>
            <p>
              You can delete your account at any time. Deleting your account removes your user record and all linked conversations and messages from the system.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#e5e2e3' }}>
              Session security
            </h2>
            <p>
              Sessions are handled via secure JWTs and are only issued after credential validation. We recommend using strong passwords and keeping your login information private.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#e5e2e3' }}>
              Contact and support
            </h2>
            <p>
              If you need help with your account, please use the support options available within the app or contact the developer directly.
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <Link href="/auth/settings" className="px-5 py-3 rounded-lg text-center font-semibold" style={{ background: 'var(--accent)', color: '#002022' }}>
            Back to Settings
          </Link>
          <Link href="/chat" className="px-5 py-3 rounded-lg text-center font-semibold" style={{ background: '#141414', border: '1px solid var(--panel-border)', color: '#e5e2e3' }}>
            Back to Chat
          </Link>
        </div>
      </div>
    </div>
  );
}
