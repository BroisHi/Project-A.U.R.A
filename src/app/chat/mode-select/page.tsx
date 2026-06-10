"use client";

import { useRouter } from "next/navigation";

export default function ModeSelectPage() {
  const router = useRouter();

  const selectMode = (mode: 'moon' | 'chen') => {
    localStorage.setItem('aura-mode', mode);
    router.push('/chat');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">

      {/* Background */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `linear-gradient(var(--accent-strong) 1px, transparent 1px), linear-gradient(90deg, var(--accent-strong) 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />

      {/* HUD orb */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-5 pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--accent), transparent)` }}
      />

      <div className="relative z-10 w-full max-w-3xl">

        {/* Header */}
        <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-2 mb-4">
            <span className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background: 'var(--accent)' }} />
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', letterSpacing: '0.25em', color: 'var(--accent)', textTransform: 'uppercase' }}>
              Select Operating Protocol
            </span>
          </div>
          <h1 className="text-4xl font-bold tracking-wider mb-3"
            style={{ color: 'var(--accent)', textShadow: '0 0 15px var(--accent-glow)', fontFamily: 'Inter' }}>
            A.U.R.A
          </h1>
          <p style={{ fontFamily: 'JetBrains Mono', fontSize: '11px', letterSpacing: '0.3em', color: 'rgba(185,202,203,0.6)', textTransform: 'uppercase' }}>
            Choose your assistant personality
          </p>
        </div>

        {/* Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Moon Card */}
          <button onClick={() => selectMode('moon')} className="text-left w-full">
            <div className="glass-panel p-8 rounded-xl group cursor-pointer relative overflow-hidden transition-all duration-500 h-full"
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--panel-border)';
                e.currentTarget.style.boxShadow = '0 0 40px var(--accent-glow)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--panel-border)';
                e.currentTarget.style.boxShadow = 'none';
              }}>
              <div className="scanline opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="relative z-10">
                {/* Avatar */}
                 <div className="w-20 h-20 rounded-full overflow-hidden mb-6 mx-auto"
                   style={{ border: '2px solid var(--accent-strong)', boxShadow: '0 0 20px var(--accent-glow)', background: '#000000' }}>
                  <img src="/moon.gif.gif" alt="Moon" className="w-full h-full object-cover" />
                </div>

                {/* Info */}
                <div className="text-center">
                  <h2 className="font-bold uppercase mb-1"
                    style={{ fontFamily: 'JetBrains Mono', fontSize: '22px', color: '#ffffff', letterSpacing: '0.05em' }}>
                    Moon
                  </h2>
                  <p className="mb-4" style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: 'var(--accent-strong)', textTransform: 'uppercase', letterSpacing: '0.2em' }}>
                    Protocol: Professional
                  </p>
                  <p style={{ fontFamily: 'JetBrains Mono', fontSize: '11px', color: 'rgba(185,202,203,0.6)', lineHeight: '1.6' }}>
                    Formal, precise, and professional. Calming, polite, and highly respectful.
                  </p>
                </div>

                {/* Select button */}
                <div className="mt-6 w-full py-2 rounded-lg text-center transition-all"
                  style={{
                    border: '1px solid var(--accent-glow)',
                    color: 'var(--accent-moon)',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '10px',
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                  }}>
                  Select Moon
                </div>
              </div>
            </div>
          </button>

          {/* Chen Card */}
          <button onClick={() => selectMode('chen')} className="text-left w-full">
              <div className="glass-panel p-8 rounded-xl group cursor-pointer relative overflow-hidden transition-all duration-500 h-full"
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--panel-border)';
                e.currentTarget.style.boxShadow = '0 0 40px var(--accent-glow)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--panel-border)';
                e.currentTarget.style.boxShadow = 'none';
              }}>
              <div className="scanline opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'var(--accent-glow)' }} />

              <div className="relative z-10">
                {/* Avatar */}
                <div className="w-20 h-20 rounded-full overflow-hidden mb-6 mx-auto"
                  style={{ border: '2px solid var(--accent-glow)', boxShadow: '0 0 20px var(--accent-glow)', background: '#000000' }}>
                  <img src="/chen.gif.png" alt="Chen" className="w-full h-full object-cover" />
                </div>

                {/* Info */}
                <div className="text-center">
                  <h2 className="font-bold uppercase mb-1"
                    style={{ fontFamily: 'JetBrains Mono', fontSize: '22px', color: 'var(--accent-chen)', letterSpacing: '0.05em' }}>
                    Chen
                  </h2>
                  <p className="mb-4" style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: 'var(--accent-strong)', textTransform: 'uppercase', letterSpacing: '0.2em' }}>
                    Protocol: Conversational
                  </p>
                  <p style={{ fontFamily: 'JetBrains Mono', fontSize: '11px', color: 'rgba(185,202,203,0.6)', lineHeight: '1.6' }}>
                    Casual, chill, and relatable. Keeps it real with a friendly and approachable vibe.
                  </p>
                </div>

                {/* Select button */}
                <div className="mt-6 w-full py-2 rounded-lg text-center transition-all"
                  style={{
                    border: '1px solid var(--accent-glow)',
                    color: 'var(--accent-chen)',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '10px',
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                  }}>
                  Select Chen
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* Footer note */}
        <p className="text-center mt-8"
          style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: 'rgba(185,202,203,0.3)', textTransform: 'uppercase', letterSpacing: '0.2em' }}>
          You can switch personalities anytime in settings
        </p>
      </div>
    </div>
  );
}