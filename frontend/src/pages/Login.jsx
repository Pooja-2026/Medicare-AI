import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AuthCard, Input, PrimaryBtn, ErrBox } from '../components/UI';

export default function LoginPage({ setPage }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleLogin = async () => {
    if (!email || !password) return setErr('Please fill all fields.');
    setErr(''); setLoading(true);
    try {
      await login(email, password);
      setPage('dashboard');
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Welcome Back" subtitle="Sign in to your MediCare AI account">
      <Input label="Email Address" type="email" value={email} onChange={setEmail} placeholder="john@email.com" icon="✉️" />
      <Input label="Password" type="password" value={password} onChange={setPassword} placeholder="Your password" icon="🔒" />
      <div style={{ textAlign: 'right', marginBottom: 20, marginTop: -8 }}>
        <span onClick={() => setPage('forgot')} style={{ fontSize: 13, color: '#6B21A8', cursor: 'pointer', fontWeight: 500 }}>Forgot Password?</span>
      </div>
      <ErrBox msg={err} />
      <PrimaryBtn onClick={handleLogin} loading={loading}>Sign In →</PrimaryBtn>
      <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: '#6B7280' }}>
        Don't have an account?{' '}
        <span onClick={() => setPage('signup')} style={{ color: '#6B21A8', fontWeight: 600, cursor: 'pointer' }}>Sign Up</span>
      </p>
    </AuthCard>
  );
}
