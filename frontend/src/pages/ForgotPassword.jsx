import { useState } from 'react';
import { api } from '../services/api';
import { AuthCard, Input, PrimaryBtn, ErrBox } from '../components/UI';

export default function ForgotPage({ setPage }) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [realCode, setRealCode] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [codeInfo, setCodeInfo] = useState('');

  const handleSend = async () => {
    if (!email) return setErr('Please enter your email.');
    setErr(''); setLoading(true);
    try {
      const data = await api.forgotPassword({ email });
      setRealCode(data.demo_code);
      setCodeInfo(`Demo code: ${data.demo_code}`);
      setStep(2);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = () => {
    if (enteredCode !== realCode) return setErr('Invalid verification code. Try again.');
    setErr(''); setStep(3);
  };

  const handleReset = async () => {
    if (!newPass || !confirm) return setErr('Fill all fields.');
    if (newPass !== confirm) return setErr('Passwords do not match.');
    if (newPass.length < 6) return setErr('Min 6 characters.');
    setErr(''); setLoading(true);
    try {
      await api.resetPassword({ email, new_password: newPass });
      setStep(4);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Reset Password" subtitle={step === 4 ? 'Password updated!' : "We'll help you get back in"}>
      {/* Step indicator */}
      {step < 4 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 28, justifyContent: 'center' }}>
          {[1, 2, 3].map(s => (
            <div key={s} style={{ height: 4, width: 60, borderRadius: 2, background: s <= step ? '#6B21A8' : '#E2E0E8', transition: 'background .3s' }} />
          ))}
        </div>
      )}

      {step === 1 && <>
        <Input label="Registered Email Address" type="email" value={email} onChange={setEmail} placeholder="john@email.com" icon="✉️" />
        <ErrBox msg={err} />
        <PrimaryBtn onClick={handleSend} loading={loading}>Send Verification Code</PrimaryBtn>
      </>}

      {step === 2 && <>
        {codeInfo && <div style={{ background: '#F3E8FF', color: '#6B21A8', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16, border: '1px solid rgba(107,33,168,0.2)' }}>
          📧 Code sent! <strong>{codeInfo}</strong>
        </div>}
        <Input label="Enter 6-digit Verification Code" type="text" value={enteredCode} onChange={setEnteredCode} placeholder="000000" icon="🔢" />
        <ErrBox msg={err} />
        <PrimaryBtn onClick={handleVerify}>Verify Code</PrimaryBtn>
      </>}

      {step === 3 && <>
        <Input label="New Password" type="password" value={newPass} onChange={setNewPass} placeholder="Min 6 characters" icon="🔒" />
        <Input label="Confirm New Password" type="password" value={confirm} onChange={setConfirm} placeholder="Repeat new password" icon="🔒" />
        <ErrBox msg={err} />
        <PrimaryBtn onClick={handleReset} loading={loading}>Reset Password</PrimaryBtn>
      </>}

      {step === 4 && <>
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
          <p style={{ color: '#1E1B2E', fontWeight: 700, marginBottom: 8, fontSize: 18 }}>Password Reset!</p>
          <p style={{ color: '#6B7280', fontSize: 14 }}>You can now sign in with your new password.</p>
        </div>
        <PrimaryBtn onClick={() => setPage('login')}>Go to Login →</PrimaryBtn>
      </>}

      {step < 4 && (
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: '#6B7280' }}>
          <span onClick={() => setPage('login')} style={{ color: '#6B21A8', fontWeight: 600, cursor: 'pointer' }}>← Back to Login</span>
        </p>
      )}
    </AuthCard>
  );
}
