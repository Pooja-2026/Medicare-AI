import { C } from '../components/UI';

const features = [
  { icon: '🌍', title: 'Multilingual', desc: 'Auto-detects and responds in your language' },
  { icon: '🚨', title: 'Emergency Detection', desc: 'Instantly flags critical symptoms' },
  { icon: '🔒', title: 'Private & Secure', desc: 'Your health data stays protected' },
  { icon: '🤖', title: 'AI-Powered', desc: 'Advanced deep learning model' },
  { icon: '📋', title: 'Structured Reports', desc: 'Clear, organized health guidance' },
  { icon: '💊', title: 'Safe Guidance', desc: 'Evidence-based health information' },
];

export default function LandingPage({ setPage }) {
  return (
    <div className="page-enter" style={{ minHeight: '100vh', paddingTop: 64 }}>
      {/* Hero */}
      <section style={{ minHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', textAlign: 'center', position: 'relative' }}>
        <div style={{ maxWidth: 720, position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-block', background: C.purplePale, color: C.purple, padding: '6px 18px', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 24, border: `1px solid rgba(107,33,168,0.2)` }}>
            🏥 AI-Powered Healthcare Assistant
          </div>
          <h1 style={{ fontFamily: 'Playfair Display', fontSize: 'clamp(2.4rem, 6vw, 4.2rem)', fontWeight: 900, lineHeight: 1.15, marginBottom: 24, color: C.dark }}>
            Your Personal
            <span style={{ display: 'block', background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Health Companion</span>
          </h1>
          <p style={{ fontSize: 18, color: C.greyDark, lineHeight: 1.7, maxWidth: 560, margin: '0 auto 40px' }}>
            Get instant, empathetic health guidance powered by deep learning. Available in 6+ languages, with real-time emergency detection.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => setPage('signup')} style={{
              background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`,
              color: '#fff', border: 'none', padding: '14px 36px',
              borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 16,
              boxShadow: `0 8px 32px rgba(107,33,168,0.3)`, fontFamily: 'DM Sans'
            }}>Get Started Free →</button>
            <button onClick={() => setPage('login')} style={{
              background: 'transparent', color: C.purple,
              border: `2px solid ${C.purple}`, padding: '14px 36px',
              borderRadius: 12, cursor: 'pointer', fontWeight: 600, fontSize: 16, fontFamily: 'DM Sans'
            }}>Sign In</button>
          </div>
          <div style={{
            marginTop: 56, display: 'inline-block', background: 'rgba(255,255,255,0.9)',
            backdropFilter: 'blur(12px)', borderRadius: 20, padding: '20px 32px',
            border: `1px solid rgba(107,33,168,0.15)`, boxShadow: '0 8px 40px rgba(107,33,168,0.12)',
            animation: 'float 4s ease-in-out infinite'
          }}>
            <div style={{ display: 'flex', gap: 24 }}>
              {[['10K+', 'Users'], ['6+', 'Languages'], ['99%', 'Uptime']].map(([val, lbl]) => (
                <div key={lbl} style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'Playfair Display', fontSize: 24, fontWeight: 700, color: C.purple }}>{val}</div>
                  <div style={{ fontSize: 12, color: C.greyDark }}>{lbl}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding: '5rem 2rem', background: 'rgba(255,255,255,0.6)', position: 'relative', zIndex: 1 }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'Playfair Display', fontSize: '2.2rem', textAlign: 'center', marginBottom: 48, color: C.dark }}>
            How It <span style={{ color: C.purpleLight }}>Works</span>
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24 }}>
            {[{ step: '01', title: 'Describe Symptoms', icon: '💬' }, { step: '02', title: 'AI Analysis', icon: '🧠' }, { step: '03', title: 'Get Guidance', icon: '📋' }, { step: '04', title: 'Consult Doctor', icon: '👨‍⚕️' }].map(s => (
              <div key={s.step} style={{ background: '#fff', borderRadius: 16, padding: '28px 20px', textAlign: 'center', border: `1px solid ${C.greyMid}`, position: 'relative' }}>
                <div style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`, color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 10 }}>{s.step}</div>
                <div style={{ fontSize: 36, marginBottom: 12 }}>{s.icon}</div>
                <div style={{ fontWeight: 600, color: C.dark }}>{s.title}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '5rem 2rem', position: 'relative', zIndex: 1 }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'Playfair Display', fontSize: '2.2rem', textAlign: 'center', marginBottom: 48, color: C.dark }}>
            Why Choose <span style={{ color: C.pink }}>MediCare AI</span>
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
            {features.map(f => (
              <div key={f.title} style={{ background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(8px)', borderRadius: 16, padding: 24, border: `1px solid rgba(107,33,168,0.1)`, transition: 'transform .2s, box-shadow .2s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(107,33,168,0.15)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>{f.icon}</div>
                <div style={{ fontWeight: 700, marginBottom: 6, color: C.dark }}>{f.title}</div>
                <div style={{ color: C.greyDark, fontSize: 14, lineHeight: 1.6 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer style={{ background: C.pinkPale, borderTop: `2px solid ${C.pinkLight}`, padding: '20px 2rem', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <p style={{ color: C.pink, fontSize: 13, fontWeight: 500 }}>
          ⚠️ <strong>Medical Disclaimer:</strong> MediCare AI provides general health information only and is not a substitute for professional medical advice, diagnosis, or treatment.
        </p>
      </footer>
    </div>
  );
}
