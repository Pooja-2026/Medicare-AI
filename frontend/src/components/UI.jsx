import { useState } from 'react';

export const C = {
  purple: '#6B21A8',
  purpleLight: '#9333EA',
  purplePale: '#F3E8FF',
  purpleMid: '#7C3AED',
  pink: '#E11D48',
  pinkLight: '#FB7185',
  pinkPale: '#FFE4E6',
  grey: '#F1F0F4',
  greyMid: '#E2E0E8',
  greyDark: '#6B7280',
  white: '#FFFFFF',
  dark: '#1E1B2E',
};

export function Input({ label, type, value, onChange, placeholder, icon }) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  const isPassword = type === 'password';
  return (
    <div style={{ marginBottom: 18 }}>
      {label && <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: C.dark, marginBottom: 6 }}>{label}</label>}
      <div style={{ position: 'relative' }}>
        {icon && <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 16 }}>{icon}</span>}
        <input
          type={isPassword && show ? 'text' : type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: '100%', padding: `11px ${isPassword ? '40px' : '12px'} 11px ${icon ? '38px' : '12px'}`,
            borderRadius: 10, fontSize: 14,
            border: `1.5px solid ${focused ? C.purple : C.greyMid}`,
            outline: 'none', transition: 'border .2s',
            background: '#fff', color: C.dark, fontFamily: 'DM Sans'
          }}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)} style={{
            position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
            background: 'none', border: 'none', cursor: 'pointer', fontSize: 16
          }}>{show ? '🙈' : '👁'}</button>
        )}
      </div>
    </div>
  );
}

export function PrimaryBtn({ children, onClick, loading, disabled, style: s, outline }) {
  return (
    <button onClick={onClick} disabled={loading || disabled} style={{
      width: '100%', padding: '13px', borderRadius: 12,
      background: outline ? 'transparent' : (loading || disabled ? C.greyMid : `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`),
      color: outline ? C.purple : '#fff',
      border: outline ? `2px solid ${C.purple}` : 'none',
      cursor: (loading || disabled) ? 'default' : 'pointer',
      fontWeight: 700, fontSize: 15, transition: 'transform .15s',
      boxShadow: (loading || disabled || outline) ? 'none' : `0 6px 24px rgba(107,33,168,0.3)`,
      fontFamily: 'DM Sans', ...s
    }}>
      {loading ? '⏳ Processing…' : children}
    </button>
  );
}

export function ErrBox({ msg }) {
  if (!msg) return null;
  return <div style={{ background: C.pinkPale, color: C.pink, padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16, border: `1px solid ${C.pinkLight}` }}>⚠️ {msg}</div>;
}

export function SuccessBox({ msg }) {
  if (!msg) return null;
  return <div style={{ background: '#f0fdf4', color: '#16a34a', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16, border: '1px solid #bbf7d0' }}>✅ {msg}</div>;
}

export function AuthCard({ children, title, subtitle }) {
  return (
    <div className="page-enter" style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '80px 1rem 2rem', position: 'relative', zIndex: 1
    }}>
      <div style={{
        width: '100%', maxWidth: 440,
        background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(20px)',
        borderRadius: 24, padding: '40px 36px',
        border: `1px solid rgba(107,33,168,0.12)`,
        boxShadow: '0 20px 60px rgba(107,33,168,0.12)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 24, margin: '0 auto 16px'
          }}>🩺</div>
          <h2 style={{ fontFamily: 'Playfair Display', fontSize: '1.8rem', fontWeight: 700, color: C.dark }}>{title}</h2>
          <p style={{ color: C.greyDark, fontSize: 14, marginTop: 6 }}>{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export function BgBlobs() {
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', width: 500, height: 500, top: -100, left: -150, background: 'radial-gradient(circle, rgba(147,51,234,0.18) 0%, transparent 70%)', animation: 'blob 8s ease-in-out infinite', borderRadius: '60% 40% 30% 70%/60% 30% 70% 40%' }} />
      <div style={{ position: 'absolute', width: 400, height: 400, bottom: -80, right: -100, background: 'radial-gradient(circle, rgba(225,29,72,0.14) 0%, transparent 70%)', animation: 'blob 10s ease-in-out infinite reverse', borderRadius: '30% 60% 70% 40%/50% 60% 30% 60%' }} />
      <div style={{ position: 'absolute', width: 300, height: 300, top: '40%', right: '20%', background: 'radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)', animation: 'blob 12s ease-in-out infinite 2s' }} />
    </div>
  );
}

export function Select({ label, value, onChange, options }) {
  return (
    <div style={{ marginBottom: 18 }}>
      {label && <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: C.dark, marginBottom: 6 }}>{label}</label>}
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        width: '100%', padding: '11px 12px', borderRadius: 10, fontSize: 14,
        border: `1.5px solid ${C.greyMid}`, outline: 'none', background: '#fff',
        color: C.dark, fontFamily: 'DM Sans'
      }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
