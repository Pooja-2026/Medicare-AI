import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { C, Input, PrimaryBtn, ErrBox, SuccessBox, Select } from '../components/UI';

function Card({ title, children }) {
  return (
    <div style={{ background: 'rgba(255,255,255,0.9)', borderRadius: 16, padding: 24, border: `1px solid ${C.greyMid}`, marginBottom: 20, boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}>
      <h3 style={{ fontFamily: 'Playfair Display', fontSize: '1.1rem', color: C.dark, marginBottom: 20 }}>{title}</h3>
      {children}
    </div>
  );
}

export default function SettingsPage({ setPage }) {
  const { user, logout, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [lang, setLang] = useState(user?.lang || 'English');
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [showDel, setShowDel] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [dlFormat, setDlFormat] = useState('txt');


  const saveProfile = async () => {
    setLoading(true); setMsg(''); setErr('');
    try {
      const data = await api.updateProfile({ name, lang });
      updateUser(data.user);
      setMsg('Profile updated successfully!');
    } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  const changePass = async () => {
    if (!oldPass || !newPass || !confirmPass) return setErr('Fill all password fields.');
    if (newPass !== confirmPass) return setErr('New passwords do not match.');
    if (newPass.length < 6) return setErr('Minimum 6 characters.');
    setPassLoading(true); setMsg(''); setErr('');
    try {
      await api.changePassword({ old_password: oldPass, new_password: newPass });
      setOldPass(''); setNewPass(''); setConfirmPass('');
      setMsg('Password changed successfully!');
    } catch (e) { setErr(e.message); }
    setPassLoading(false);
  };

  const download = async () => {
    setDownloading(true);
    try {
      const token = localStorage.getItem('mc_token');
      const res = await fetch('/api/download?format=pdf', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MediCare_Report.pdf`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMsg('PDF downloaded successfully!');
    }
    catch (e) { setErr('Download failed: ' + e.message); }
    setDownloading(false);
  };

  const deleteAccount = async () => {
    try {
      await api.deleteAccount();
      logout(); setPage('landing');
    } catch (e) { setErr(e.message); }
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', paddingTop: 80, padding: '80px 2rem 2rem', position: 'relative', zIndex: 1, maxWidth: 640, margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'Playfair Display', fontSize: '2rem', fontWeight: 700, color: C.dark, marginBottom: 24 }}>Settings</h1>
      <SuccessBox msg={msg} />
      <ErrBox msg={err} />

      <Card title="👤 Profile Information">
        <Input label="Full Name" type="text" value={name} onChange={setName} placeholder="Your name" icon="👤" />
        <div style={{ marginBottom: 16, padding: '10px 14px', background: C.purplePale, borderRadius: 8, fontSize: 13, color: C.purple }}>
          📧 Email: <strong>{user?.email}</strong> (cannot be changed)
        </div>
        <Select label="Preferred Language" value={lang} onChange={setLang} options={['English', 'Hindi', 'Marathi', 'Spanish', 'French', 'German', 'Arabic']} />
        <PrimaryBtn onClick={saveProfile} loading={loading} style={{ width: 'auto', padding: '10px 28px' }}>Save Changes</PrimaryBtn>
      </Card>

      <Card title="🔒 Change Password">
        <Input label="Current Password" type="password" value={oldPass} onChange={setOldPass} placeholder="Current password" icon="🔒" />
        <Input label="New Password" type="password" value={newPass} onChange={setNewPass} placeholder="New password (min 6 chars)" icon="🔒" />
        <Input label="Confirm New Password" type="password" value={confirmPass} onChange={setConfirmPass} placeholder="Repeat new password" icon="🔒" />
        <PrimaryBtn onClick={changePass} loading={passLoading} style={{ width: 'auto', padding: '10px 28px' }}>Update Password</PrimaryBtn>
      </Card>

      <Card title="⬇️ Download Chat History">
        <p style={{ color: C.greyDark, fontSize: 14, marginBottom: 16, lineHeight: 1.6 }}>
          Download all your health consultation history. Choose between a human-readable text file or raw JSON data.
        </p>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: C.dark }}>Format:</span>
          {['txt', 'json'].map(fmt => (
            <button key={fmt} onClick={() => setDlFormat(fmt)} style={{ padding: '8px 18px', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600, background: dlFormat === fmt ? C.purple : 'transparent', color: dlFormat === fmt ? '#fff' : C.purple, border: `1.5px solid ${C.purple}`, fontFamily: 'DM Sans' }}>
              .{fmt.toUpperCase()}
            </button>
          ))}
          <PrimaryBtn onClick={download} loading={downloading} style={{ width: 'auto', padding: '10px 24px' }}>
            ⬇️ Download PDF Report
          </PrimaryBtn>
        </div>
        <p style={{ fontSize: 12, color: C.greyDark, marginTop: 10 }}>
          📄 Includes all sessions, symptoms, risk scores and AI recommendations
        </p>
      </Card>

      <Card title="⚠️ Danger Zone">
        <p style={{ color: C.greyDark, fontSize: 14, marginBottom: 16 }}>Permanently delete your account and all associated data. This cannot be undone.</p>
        <button onClick={() => setShowDel(true)} style={{ background: C.pinkPale, color: C.pink, border: `1.5px solid ${C.pinkLight}`, padding: '10px 24px', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 14, fontFamily: 'DM Sans' }}>
          🗑️ Delete My Account
        </button>
      </Card>

      {showDel && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 36, maxWidth: 400, width: '100%', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>⚠️</div>
            <h3 style={{ fontFamily: 'Playfair Display', marginBottom: 10, color: C.dark, fontSize: '1.3rem' }}>Delete Account?</h3>
            <p style={{ color: C.greyDark, fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>This will permanently delete your account and all chat history. <strong>This cannot be undone.</strong></p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={() => setShowDel(false)} style={{ flex: 1, padding: 13, borderRadius: 10, background: C.grey, border: 'none', cursor: 'pointer', fontWeight: 700, fontFamily: 'DM Sans' }}>Cancel</button>
              <button onClick={deleteAccount} style={{ flex: 1, padding: 13, borderRadius: 10, background: C.pink, color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700, fontFamily: 'DM Sans' }}>Delete Forever</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
