import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import { BgBlobs } from './components/UI';
import LandingPage from './pages/Landing';
import SignupPage from './pages/Signup';
import LoginPage from './pages/Login';
import ForgotPage from './pages/ForgotPassword';
import DashboardPage from './pages/Dashboard';
import HistoryPage from './pages/History';
import SettingsPage from './pages/Settings';
import LabAnalyzerPage from './pages/LabAnalyzer';
import MonitoringPage from './pages/Monitoring';
import MedsTracker from './pages/MedsTracker';
import RoadmapPage from './pages/Roadmap';

const globalStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=DM+Sans:wght@300;400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'DM Sans', sans-serif; background: #F1F0F4; }
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: #F3E8FF; }
  ::-webkit-scrollbar-thumb { background: #9333EA; border-radius: 10px; }
  .page-enter { animation: fadeSlide .38s ease forwards; }
  @keyframes fadeSlide { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.35} }
  @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
  @keyframes blob { 0%,100%{border-radius:60% 40% 30% 70%/60% 30% 70% 40%} 50%{border-radius:30% 60% 70% 40%/50% 60% 30% 60%} }
`;

function AppInner() {
  const { loading } = useAuth();
  const [page, setPage] = useState('landing');
  const { user } = useAuth();

  const navigate = (p) => {
    if (['dashboard', 'history', 'settings', 'monitoring', 'medications', 'lab', 'roadmap'].includes(p) && !user) { setPage('login'); return; }
    setPage(p);
  };

  if (loading) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 44, marginBottom: 12, animation: 'pulse 1s infinite' }}>🩺</div>
        <p style={{ color: '#6B7280', fontFamily: 'DM Sans' }}>Loading MediCare AI…</p>
      </div>
    </div>
  );

  return (
    <>
      <style>{globalStyle}</style>
      <BgBlobs />
      {!['landing', 'signup', 'login'].includes(page) && <Navbar page={page} setPage={navigate} />}
      {page === 'landing' && <LandingPage setPage={navigate} />}
      {page === 'signup' && <SignupPage setPage={navigate} />}
      {page === 'login' && <LoginPage setPage={navigate} />}
      {page === 'forgot' && <ForgotPage setPage={navigate} />}
      {page === 'dashboard' && user && <DashboardPage />}
      {page === 'history' && user && <HistoryPage />}
      {page === 'settings' && user && <SettingsPage setPage={navigate} />}
      {page === 'monitoring' && user && <MonitoringPage />}
      {page === 'medications' && user && <MedsTracker />}
      {page === 'lab' && user && <LabAnalyzerPage />}
      {page === 'roadmap' && user && <RoadmapPage />}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
