import { useAuth } from '../context/AuthContext';
import { C } from './UI';

const navBtn = (active) => ({
  background: active ? C.purplePale : 'transparent',
  color: active ? C.purple : C.greyDark,
  border: 'none', padding: '7px 13px',
  borderRadius: 8, cursor: 'pointer', fontWeight: 500, fontSize: 13,
  transition: 'all .2s', fontFamily: 'DM Sans', whiteSpace: 'nowrap'
});

export default function Navbar({ page, setPage }) {
  const { user, logout } = useAuth();

  const go = (p) => {
    if (['dashboard', 'history', 'settings', 'monitoring', 'medications', 'lab'].includes(p) && !user) { setPage('login'); return; }
    setPage(p);
  };

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(107,33,168,0.1)',
      padding: '0 1.5rem', height: 64, display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', gap: 12
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flexShrink: 0 }} onClick={() => go('landing')}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>🩺</div>
        <span style={{ fontFamily: 'Playfair Display', fontWeight: 700, fontSize: 19, background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>MediCare AI</span>
      </div>

      <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
        {user ? (
          <>
            <button onClick={() => go('dashboard')} style={navBtn(page === 'dashboard')}>💬 Chat</button>
            <button onClick={() => go('monitoring')} style={navBtn(page === 'monitoring')}>🏥 Monitor</button>
            <button onClick={() => go('roadmap')} style={navBtn(page === 'roadmap')}>🗺️ Roadmap</button>
            <button onClick={() => go('medications')} style={navBtn(page === 'medications')}>💊 Medications</button>
            <button onClick={() => go('lab')} style={navBtn(page === 'lab')}>🧪 Lab Reports</button>
            <button onClick={() => go('history')} style={navBtn(page === 'history')}>📋 History</button>
            <button onClick={() => go('settings')} style={navBtn(page === 'settings')}>⚙️ Settings</button>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 13 }} onClick={() => go('settings')}>
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <button onClick={() => { logout(); setPage('landing'); }} style={{ background: `linear-gradient(135deg, ${C.pink}, ${C.pinkLight})`, color: '#fff', border: 'none', padding: '7px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'DM Sans' }}>Logout</button>
          </>
        ) : (
          <>
            <button onClick={() => go('login')} style={navBtn(false)}>Login</button>
            <button onClick={() => go('signup')} style={{ background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, color: '#fff', border: 'none', padding: '7px 18px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'DM Sans' }}>Sign Up</button>
          </>
        )}
      </div>
    </nav>
  );
}
