"use client";

import { useEffect } from "react";

export default function Home() {
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const amount = 15;
      const x = (e.clientX / window.innerWidth - 0.5) * amount;
      const y = (e.clientY / window.innerHeight - 0.5) * amount;
      document.body.style.backgroundPosition = `${x}px ${y}px`;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">

      {/* Header */}
      <header className="w-full top-0 sticky z-50 flex justify-between items-center px-4 md:px-16 h-16 md:h-20"
        style={{ background: 'rgba(19,19,20,0.8)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <span className="text-xl md:text-3xl font-bold tracking-wider"
          style={{ color: '#00dbe7', textShadow: '0 0 8px rgba(0,219,231,0.4)', fontFamily: 'Inter' }}>
          A.U.R.A
        </span>
        <nav className="hidden md:flex items-center gap-10"
          style={{ fontFamily: 'JetBrains Mono', fontSize: '12px', letterSpacing: '0.1em' }}>
          {['Systems', 'Capabilities', 'Network', 'Vault'].map((item) => (
            <a key={item} href="#"
              className="transition-colors"
              style={{ color: 'rgba(185,202,203,0.7)', textTransform: 'uppercase' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#00dbe7')}
              onMouseLeave={e => (e.currentTarget.style.color = 'rgba(185,202,203,0.7)')}>
              {item}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <button className="transition-all"
            style={{ color: 'rgba(185,202,203,0.8)', fontFamily: 'Material Symbols Outlined', fontSize: '24px' }}>
            sensors
          </button>
          <button className="transition-all"
            style={{
              background: 'rgba(0,219,231,0.1)',
              border: '1px solid rgba(0,219,231,0.3)',
              color: '#00dbe7',
              fontFamily: 'JetBrains Mono',
              fontSize: '10px',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              padding: '6px 16px',
            }}>
            Init
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-grow relative flex flex-col items-center justify-center pt-20 pb-20 md:pt-24 md:pb-32 px-4 overflow-hidden">

        {/* HUD Background */}
        <div className="hud-container">
          <svg className="hud-svg" viewBox="0 0 500 500" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient cx="50%" cy="50%" id="grad-core" r="50%">
                <stop offset="0%" style={{ stopColor: '#00f2ff', stopOpacity: 0.2 }} />
                <stop offset="100%" style={{ stopColor: '#00f2ff', stopOpacity: 0 }} />
              </radialGradient>
            </defs>
            <circle cx="250" cy="250" fill="url(#grad-core)" r="100" />
            <g fill="none" stroke="#00f2ff" strokeWidth="0.5">
              <circle cx="250" cy="250" opacity="0.1" r="230" strokeDasharray="2 10" />
              <g className="ring-rotate">
                <circle cx="250" cy="250" opacity="0.15" r="180" strokeDasharray="10 5" />
                <circle cx="250" cy="250" opacity="0.05" r="175" />
                <path d="M250,70 L250,60 M250,430 L250,440 M70,250 L60,250 M430,250 L440,250" opacity="0.4" strokeWidth="2" />
              </g>
              <g className="ring-rotate-reverse">
                <circle cx="250" cy="250" opacity="0.2" r="140" strokeDasharray="1 15" strokeWidth="1" />
                <path className="scanning-arc" d="M250,110 A140,140 0 0,1 390,250" opacity="0.6" strokeWidth="1.5" />
                <circle cx="250" cy="250" opacity="0.05" r="135" />
              </g>
              <g className="ring-rotate-fast">
                <circle cx="250" cy="250" opacity="0.3" r="90" strokeDasharray="2 4" strokeWidth="0.5" />
                <path className="flicker" d="M250,160 L250,150" opacity="0.8" strokeWidth="3" />
              </g>
              <g fill="#00f2ff">
                <circle className="floating-particle" cx="100" cy="100" r="1" style={{ animationDelay: '-2s' }} />
                <circle className="floating-particle" cx="400" cy="150" r="1.5" style={{ animationDelay: '-5s' }} />
                <circle className="floating-particle" cx="120" cy="400" r="1" style={{ animationDelay: '-8s' }} />
                <circle className="floating-particle" cx="350" cy="380" r="1.2" style={{ animationDelay: '-1s' }} />
              </g>
            </g>
          </svg>
        </div>

        {/* Status Badge */}
        <div className="z-10 mb-8 flex items-center gap-2 px-4 py-1.5 rounded-full"
          style={{ background: 'rgba(42,42,43,0.3)', border: '1px solid rgba(0,219,231,0.1)', backdropFilter: 'blur(12px)' }}>
          <span className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background: '#00dbe7' }} />
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', letterSpacing: '0.25em', color: '#00dbe7', textTransform: 'uppercase' }}>
            Core Active // v4.2.0-Piccolo
          </span>
        </div>

        {/* Hero */}
        <div className="z-10 text-center max-w-4xl w-full px-4">
          <div className="relative inline-block mb-4">
            <h1 className="aura-glow font-bold"
              style={{ fontFamily: 'Inter', fontSize: 'clamp(48px, 10vw, 72px)', lineHeight: '1', letterSpacing: '-0.04em', color: '#00dbe7' }}>
              A.U.R.A
            </h1>
            <div className="absolute -inset-8 hidden md:block pointer-events-none rounded-full"
              style={{ border: '1px solid rgba(0,219,231,0.2)', animation: 'ring-spin 10s linear infinite', transformOrigin: 'center' }}>
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                style={{ background: '#00dbe7', boxShadow: '0 0 10px #00f2ff' }} />
            </div>
          </div>

          <p className="mb-12 uppercase"
            style={{ fontFamily: 'JetBrains Mono', fontSize: '10px', letterSpacing: '0.5em', color: 'rgba(185,202,203,0.8)' }}>
            Adaptive Unified Response Assistant
          </p>

          {/* Mode Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 max-w-2xl mx-auto">

            {/* JARVIS Card */}
            <div className="glass-panel p-6 md:p-8 group cursor-pointer relative overflow-hidden rounded-xl transition-all duration-500 mode-card jarvis-card"
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(0,219,231,0.5)';
                e.currentTarget.style.boxShadow = '0 0 30px rgba(0,219,231,0.15)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'rgba(0,219,231,0.1)';
                e.currentTarget.style.boxShadow = 'none';
              }}>
              <div className="mode-card-bg jarvis-bg" />
              <div className="scanline opacity-0 group-hover:opacity-100 z-10 transition-opacity" />
              <div className="flex flex-row md:flex-col items-center md:items-start text-left relative z-10 gap-4">
                <div className="w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                  style={{ border: '2px solid rgba(0,219,231,0.3)', boxShadow: '0 0 15px rgba(0,219,231,0.2)', background: '#1c1b1c' }}>
                  <img src="/ironmanimage.webp" alt="JARVIS icon" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="font-bold uppercase tracking-tight"
                    style={{ fontFamily: 'JetBrains Mono', fontSize: '18px', color: '#74f5ff' }}>
                    JARVIS Mode
                  </h3>
                  <p style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: 'rgba(0,219,231,0.6)', textTransform: 'uppercase', letterSpacing: '0.2em' }}>
                    Protocol: Professional
                  </p>
                </div>
              </div>
            </div>

            {/* Piccolo Card */}

            <div className="glass-panel p-6 md:p-8 group cursor-pointer relative overflow-hidden rounded-xl transition-all duration-500 mode-card piccolo-card"
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(222,77,255,0.5)';
                e.currentTarget.style.boxShadow = '0 0 30px rgba(222,77,255,0.15)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'rgba(0,219,231,0.1)';
                e.currentTarget.style.boxShadow = 'none';
              }}>
              <div className="mode-card-bg piccolo-bg" />
              <div className="scanline opacity-0 group-hover:opacity-100 z-10 transition-opacity"
                style={{ background: 'rgba(222,77,255,0.2)' }} />
              <div className="flex flex-row md:flex-col items-center md:items-start text-left relative z-10 gap-4">
                <div className="w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                  style={{ border: '2px solid rgba(222,77,255,0.3)', boxShadow: '0 0 15px rgba(222,77,255,0.2)', background: 'transparent' }}>
                  <img src="/piccolo.png" alt="Piccolo icon" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="font-bold uppercase tracking-tight"
                    style={{ fontFamily: 'JetBrains Mono', fontSize: '18px', color: '#f5adff' }}>
                    Piccolo Mode
                  </h3>
                  <p style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: 'rgba(245,173,255,0.6)', textTransform: 'uppercase', letterSpacing: '0.2em' }}>
                    Protocol: Conversational
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 px-4">
            <button className="transition-all duration-300 active:scale-95 w-full md:w-56"
              style={{
                background: '#00dbe7', color: '#002022',
                fontFamily: 'JetBrains Mono', fontSize: '12px',
                letterSpacing: '0.2em', textTransform: 'uppercase',
                padding: '16px 32px', border: '1px solid rgba(0,219,231,0.5)',
              }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 0 25px rgba(0,219,231,0.5)')}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}>
              Synchronize
            </button>
            <button className="transition-all duration-300 active:scale-95 w-full md:w-56"
              style={{
                background: 'transparent', color: '#00dbe7',
                fontFamily: 'JetBrains Mono', fontSize: '12px',
                letterSpacing: '0.2em', textTransform: 'uppercase',
                padding: '16px 32px', border: '1px solid rgba(0,219,231,0.2)',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(0,219,231,0.05)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              Guest Link
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 md:py-8 flex flex-col md:flex-row justify-between items-center px-4 md:px-16 gap-4"
        style={{ background: 'rgba(14,14,15,0.8)', borderTop: '1px solid rgba(255,255,255,0.05)', opacity: 0.7 }}>
        <div style={{ fontFamily: 'JetBrains Mono', fontSize: '10px', color: 'rgba(0,219,231,0.6)', textTransform: 'uppercase', letterSpacing: '0.2em' }}>
          SYSTEM_STATUS: ONLINE
        </div>
        <nav className="flex gap-6">
          {['Sync', 'Log', 'Kernel'].map(item => (
            <a key={item} href="#"
              style={{ fontFamily: 'JetBrains Mono', fontSize: '10px', textTransform: 'uppercase', color: '#b9cacb' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#00dbe7')}
              onMouseLeave={e => (e.currentTarget.style.color = '#b9cacb')}>
              {item}
            </a>
          ))}
        </nav>
        <div style={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: 'rgba(185,202,203,0.5)' }}>
          © 2024 A.U.R.A NEURAL NETWORKS
        </div>
      </footer>
    </div>
  );
}