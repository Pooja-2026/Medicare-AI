import { useState } from 'react';
import { api } from '../services/api';
import { AuthCard, Input, PrimaryBtn, ErrBox, Select } from '../components/UI';

export default function SignupPage({ setPage }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', lang: 'English' });
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const f = (k) => (v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.password || !form.confirm) return setErr('All fields are required.');
    if (form.password !== form.confirm) return setErr('Passwords do not match.');
    if (form.password.length < 6) return setErr('Password must be at least 6 characters.');
    if (!agree) return setErr('Please accept the medical disclaimer.');
    setErr(''); setLoading(true);
    try {
      await api.register({ name: form.name, email: form.email, password: form.password, lang: form.lang });
      setPage('login');
    } catch (e) {
      if (e.message.includes('registered')) setErr('This email is already registered. Please login instead.');
      else setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Create Account" subtitle="Join MediCare AI for free health guidance">
      <Input label="Full Name" type="text" value={form.name} onChange={f('name')} placeholder="John Doe" icon="👤" />
      <Input label="Email Address" type="email" value={form.email} onChange={f('email')} placeholder="john@email.com" icon="✉️" />
      <Input label="Password" type="password" value={form.password} onChange={f('password')} placeholder="Min 6 characters" icon="🔒" />
      <Input label="Confirm Password" type="password" value={form.confirm} onChange={f('confirm')} placeholder="Repeat password" icon="🔒" />
      <Select label="Preferred Language" value={form.lang} onChange={f('lang')} options={['English', 'Hindi', 'Marathi', 'Spanish', 'French', 'German', 'Arabic']} />
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 20, cursor: 'pointer' }}>
        <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} style={{ marginTop: 2 }} />
        <span style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.5 }}>
          I understand this app provides general health information and is <strong>not a substitute for professional medical advice</strong>.
        </span>
      </label>
      <ErrBox msg={err} />
      <PrimaryBtn onClick={handleSubmit} loading={loading}>Create Account →</PrimaryBtn>
      <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: '#6B7280' }}>
        Already have an account?{' '}
        <span onClick={() => setPage('login')} style={{ color: '#6B21A8', fontWeight: 600, cursor: 'pointer' }}>Sign In</span>
      </p>
    </AuthCard>
  );
}
