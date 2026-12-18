import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { C } from '../components/UI';
import VoiceAssistant from '../components/VoiceAssistant';

const T = {
  English: {
    score_title: "Wellness Score",
    score_sub: "Based on your vitals, labs, and history",
    insights: "Proactive Insights",
    roadmap_title: "Active Roadmap",
    next: "Next:",
    points: "PTS",
    loading_score: "Calculating Score...",
    error_score: "Unable to load score",
    try_again: "Try Again",
    chat_placeholder: "Describe symptoms… (English / हिंदी / any language) — Enter to send"
  },
  Hindi: {
    score_title: "स्वास्थ्य स्कोर",
    score_sub: "आपके विटल्स, लैब और इतिहास के आधार पर",
    insights: "सक्रिय अंतर्दृष्टि",
    roadmap_title: "सक्रिय रोडमैप",
    next: "अगला:",
    points: "पॉइंट्स",
    loading_score: "स्कोर की गणना हो रही है...",
    error_score: "स्कोर लोड करने में असमर्थ",
    try_again: "पुनः प्रयास करें",
    chat_placeholder: "लक्षणों का वर्णन करें… (English / हिंदी / मराठी) — भेजने के लिए एंटर दबाएं"
  },
  Marathi: {
    score_title: "आरोग्य स्कोर",
    score_sub: "तुमच्या विटल्स, लॅब आणि इतिहासावर आधारित",
    insights: "सक्रिय अंतर्दृष्टी",
    roadmap_title: "सक्रिय रोडमॅप",
    next: "पुढील:",
    points: "गुण",
    loading_score: "स्कोर मोजत आहे...",
    error_score: "स्कोर लोड होऊ शकला नाही",
    try_again: "पुनः प्रयत्न करा",
    chat_placeholder: "लक्षणांचे वर्णन करा… (English / हिंदी / मराठी) — पाठवण्यासाठी एंटर दाबा"
  }
};

function AIMessage({ content, parsed, emergency_level }) {
  const levelColor = { low: '#16a34a', moderate: '#d97706', high: C.pink };
  const levelBg = { low: '#f0fdf4', moderate: '#fffbeb', high: C.pinkPale };
  
  // Use emergency_level from prop (new) or parsed (old)
  const lvl = emergency_level || (parsed ? parsed.emergency_level : 'low');

  return (
    <div style={{ maxWidth: '82%', background: '#fff', border: `1px solid ${C.greyMid}`, borderRadius: '18px 18px 18px 4px', padding: '15px 18px', boxShadow: '0 2px 12px rgba(0,0,0,0.05)', fontSize: 13, lineHeight: 1.7 }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: levelBg[lvl], color: levelColor[lvl], padding: '4px 12px', borderRadius: 12, fontSize: 12, fontWeight: 700, marginBottom: 12 }}>
        {lvl === 'high' ? '🚨' : lvl === 'moderate' ? '⚠️' : '✅'} {lvl.toUpperCase()} RISK
      </div>
      
      {/* New Markdown-style Content Rendering */}
      {content && (
        <div style={{ whiteSpace: 'pre-wrap', color: C.dark }}>
          {content.split('\n').map((line, i) => {
            if (line.startsWith('###')) return <h3 key={i} style={{ fontSize: 14, fontWeight: 700, margin: '12px 0 6px', color: C.purple }}>{line.replace('###', '').trim()}</h3>;
            if (line.startsWith('##')) return <h2 key={i} style={{ fontSize: 16, fontWeight: 700, margin: '14px 0 8px', color: C.purple }}>{line.replace('##', '').trim()}</h2>;
            if (line.trim().startsWith('-') || line.trim().startsWith('*')) return <div key={i} style={{ display: 'flex', gap: 8, paddingLeft: 4, margin: '2px 0' }}><span style={{ color: C.purple }}>•</span><span>{line.trim().substring(1).trim()}</span></div>;
            return <p key={i} style={{ margin: '4px 0', color: C.greyDark }}>{line}</p>;
          })}
        </div>
      )}

      {/* Legacy JSON Support */}
      {parsed && !content && (
        <>
          {parsed.symptom_summary && <div style={{ marginBottom: 10 }}><strong style={{ color: C.dark }}>Summary:</strong><p style={{ color: C.greyDark, marginTop: 3 }}>{parsed.symptom_summary}</p></div>}
          {parsed.possible_causes?.length > 0 && <div style={{ marginBottom: 10 }}><strong style={{ color: C.dark }}>Possible Causes:</strong><ul style={{ color: C.greyDark, paddingLeft: 18, marginTop: 4 }}>{parsed.possible_causes.map((c, i) => <li key={i}>{c}</li>)}</ul></div>}
          {parsed.self_care_suggestions?.length > 0 && <div style={{ marginBottom: 10 }}><strong style={{ color: C.dark }}>Self-Care Tips:</strong><ul style={{ color: C.greyDark, paddingLeft: 18, marginTop: 4 }}>{parsed.self_care_suggestions.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
          {parsed.warning_signs?.length > 0 && <div style={{ marginBottom: 10 }}><strong style={{ color: C.pink }}>⚠️ Warning Signs:</strong><ul style={{ color: C.greyDark, paddingLeft: 18, marginTop: 4 }}>{parsed.warning_signs.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}
          {parsed.seek_medical_attention && <div style={{ background: C.purplePale, borderRadius: 8, padding: '8px 12px', color: C.purple, fontSize: 13, marginBottom: 10 }}><strong>🩺 Medical Advice:</strong> {parsed.seek_medical_attention}</div>}
          {parsed.disclaimer && <p style={{ fontSize: 11, color: C.greyDark, borderTop: `1px solid ${C.greyMid}`, paddingTop: 8, marginTop: 8 }}>ℹ️ {parsed.disclaimer}</p>}
        </>
      )}
    </div>
  );
}

// Loading dots with live timer so user knows Ollama is working
function LoadingBubble({ seconds }) {
  const msg = seconds < 10 ? 'Analyzing your symptoms…'
    : seconds < 30 ? `Still thinking… (${seconds}s) — Ollama can be slow for Hindi/regional languages`
      : seconds < 60 ? `Processing… (${seconds}s) — almost there, please wait`
        : `Still working… (${seconds}s) — large model takes time, please be patient`;
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', gap: 8, alignItems: 'flex-end' }}>
      <div style={{ width: 28, height: 28, borderRadius: '50%', background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>🩺</div>
      <div style={{ background: '#fff', border: `1px solid ${C.greyMid}`, padding: '12px 18px', borderRadius: '18px 18px 18px 4px', maxWidth: '60%' }}>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center', marginBottom: seconds > 5 ? 6 : 0 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: C.purpleLight, animation: `pulse 1.2s ${i * 0.2}s infinite` }} />
          ))}
        </div>
        {seconds > 5 && (
          <p style={{ fontSize: 11, color: C.greyDark, margin: 0, lineHeight: 1.5 }}>{msg}</p>
        )}
      </div>
    </div>
  );
}
function HealthScoreCard({ healthPoints, s }) {
    const [data, setData] = useState(null);
    const [err, setErr] = useState(false);
    const [loading, setLoading] = useState(false);

    const load = () => {
        setLoading(true); setErr(false);
        api.getHealthScore()
            .then(d => { setData(d); setLoading(false); })
            .catch(() => { setErr(true); setLoading(false); });
    };

    useEffect(() => { load(); }, []);

    if (loading) return (
        <div style={{ padding: '20px', textAlign: 'center', color: C.greyDark, fontSize: 12, background: '#fff', borderRadius: 16, border: `1px solid ${C.greyMid}` }}>
            🌟 {s.loading_score}
        </div>
    );

    if (err) return (
        <div style={{ padding: '20px', textAlign: 'center', background: '#fff', borderRadius: 16, border: `1px solid ${C.pinkLight}` }}>
            <div style={{ fontSize: 12, color: C.pink, marginBottom: 8 }}>{s.error_score}</div>
            <button onClick={load} style={{ padding: '5px 12px', borderRadius: 20, background: C.purplePale, color: C.purple, border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>{s.try_again}</button>
        </div>
    );

    if (!data) return null;

    const color = data.score > 80 ? '#16a34a' : data.score > 60 ? '#d97706' : C.pink;
    const bg = data.score > 80 ? '#f0fdf4' : data.score > 60 ? '#fffbeb' : C.pinkPale;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 360, marginTop: 16 }}>
            <div style={{ background: bg, border: `1px solid ${color}44`, borderRadius: 16, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16, width: '100%' }}>
                <div style={{ position: 'relative', width: 50, height: 50, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800, color, boxShadow: '0 2px 6px rgba(0,0,0,0.05)' }}>
                    {data.score}
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color }}>🌟 {s.score_title}: {data.status}</div>
                        <div style={{ fontSize: 11, fontWeight: 800, color: C.purple }}>{healthPoints} {s.points}</div>
                    </div>
                    <div style={{ fontSize: 11, color: C.greyDark, marginTop: 2 }}>{s.score_sub}</div>
                </div>
            </div>

            {data.insights?.length > 0 && (
                <div style={{ padding: '0 4px' }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: C.purple, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>🚀 {s.insights}</span>
                        <div style={{ flex: 1, height: 1, background: C.purplePale }}></div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {data.insights.map((ins, i) => (
                            <div key={i} style={{ background: 'rgba(255,255,255,0.7)', border: `1px solid ${C.greyMid}`, borderRadius: 10, padding: '8px 12px', fontSize: 11, color: C.dark, display: 'flex', gap: 8, textAlign: 'left' }}>
                                <span style={{ color: C.purple }}>✦</span>
                                <span>{ins}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function RoadmapWidget({ s }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setLoading(true);
        api.getCurrentRoadmap().then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
    }, []);

    if (loading || !data || !data.roadmap) return null;

    const completed = data.tasks.filter(t => t.is_completed).length;
    const nextTask = data.tasks.find(t => !t.is_completed) || data.tasks[data.tasks.length - 1];
    const progress = Math.round((completed / data.tasks.length) * 100);

    return (
        <div style={{ width: '100%', maxWidth: 360, marginTop: 20, padding: '16px', background: '#fff', borderRadius: 16, border: `1px solid ${C.purple}22`, boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: C.purple, textTransform: 'uppercase', letterSpacing: 0.5 }}>🗺️ {s.roadmap_title}</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: C.greyDark }}>{progress}%</div>
            </div>
            <div style={{ height: 6, background: C.purplePale, borderRadius: 10, marginBottom: 12, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: C.purple, width: `${progress}%`, transition: 'width 1s ease' }} />
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.dark }}>{data.roadmap.title}</div>
            <div style={{ fontSize: 11, color: C.greyDark, marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{s.next}</span>
                <span style={{ fontWeight: 600, color: C.purple }}>{nextTask?.title}</span>
            </div>
        </div>
    );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const lang = T[user?.preferred_lang] ? user.preferred_lang : 'English';
  const s = T[lang];
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSeconds, setLoadingSeconds] = useState(0);
  const [sessions, setSessions] = useState([]);
  const [healthPoints, setHealthPoints] = useState(0);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [showVoice, setShowVoice] = useState(false);
  const [lastAIText, setLastAIText] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    api.getHistory().then(d => setSessions(d.sessions || [])).catch(() => { });
    api.getCurrentRoadmap().then(d => setHealthPoints(d.health_points || 0)).catch(() => { });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Live second counter while Ollama is thinking
  useEffect(() => {
    if (loading) {
      setLoadingSeconds(0);
      timerRef.current = setInterval(() => setLoadingSeconds(s => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
      setLoadingSeconds(0);
    }
    return () => clearInterval(timerRef.current);
  }, [loading]);

  const startNew = () => { setMessages([]); setCurrentSessionId(null); };

  const loadSession = async (id) => {
    try {
      const s = await api.getSession(id);
      setMessages(s.messages || []);
      setCurrentSessionId(id);
    } catch { }
  };

  const send = async (textOverride) => {
    const text = (textOverride || input).trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', content: text };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setInput('');
    setLoading(true);

    try {
      const apiMsgs = newMsgs.map(m => ({ role: m.role, content: m.content }));

      // Use fetch directly with AbortController — 5 minute timeout
      // This is needed because Ollama can be slow for Hindi/multilingual text
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minutes

      let res;
      try {
        res = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('mc_token')}`
          },
          body: JSON.stringify({
            messages: apiMsgs,
            session_id: currentSessionId,
            session_title: text.slice(0, 50) + (text.length > 50 ? '…' : '')
          }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        if (fetchErr.name === 'AbortError') {
          throw new Error('Request timed out after 5 minutes. Try a faster model like phi3.');
        }
        throw new Error('Cannot reach backend at localhost:5000. Make sure python app.py is running.');
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        let msg = errData.error || `Server error: ${res.status}`;
        if (res.status === 422) msg = "Invalid session (422). Please logout and login again to refresh your security token.";
        throw new Error(msg);
      }

      const data = await res.json();
      const aiMsg = { 
        role: 'assistant', 
        content: data.response, 
        emergency_level: data.emergency_level 
      };
      setMessages([...newMsgs, aiMsg]);
      setCurrentSessionId(data.session_id);

      // Prepare text for voice read-back - use the content directly
      setLastAIText(data.response.slice(0, 300));

      const updated = await api.getHistory();
      setSessions(updated.sessions || []);

    } catch (err) {
      // Show the actual error message — not a generic "connection error"
      setMessages(m => [...m, {
        role: 'assistant',
        content: `❌ Error: ${err.message}\n\n- Make sure backend is running: python app.py\n- Make sure Ollama is installed and running\n- Check http://localhost:11434 in browser\n- If this is a medical emergency, call 112 immediately.`,
        emergency_level: 'low'
      }]);
    }

    setLoading(false);
  };

  const handleTranscript = (text) => { setInput(text); inputRef.current?.focus(); };
  const handleVoiceSend = (text) => { send(text); };
  const hasEmergency = messages.some(m => m.emergency_level === 'high' || m.parsed?.emergency_level === 'high');

  return (
    <div className="page-enter" style={{ display: 'flex', height: '100vh', paddingTop: 64, position: 'relative', zIndex: 1 }}>
      {/* Sidebar */}
      <aside style={{ width: 240, flexShrink: 0, background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(12px)', borderRight: `1px solid ${C.greyMid}`, padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto' }}>
        <button onClick={startNew} style={{ width: '100%', padding: '10px 14px', borderRadius: 10, background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'DM Sans' }}>+ New Chat</button>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.greyDark, textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 }}>Recent</div>
        {sessions.map(s => (
          <div key={s.id} onClick={() => loadSession(s.id)} style={{ padding: '9px 10px', borderRadius: 10, cursor: 'pointer', background: currentSessionId === s.id ? C.purplePale : 'transparent', border: `1px solid ${currentSessionId === s.id ? C.purpleLight : 'transparent'}`, transition: 'all .15s' }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: C.dark, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>💬 {s.title}</div>
            <div style={{ fontSize: 10, color: C.greyDark, marginTop: 2 }}>{s.message_count} msgs</div>
          </div>
        ))}
        {sessions.length === 0 && <p style={{ fontSize: 11, color: C.greyDark, textAlign: 'center', padding: '16px 0' }}>No chats yet</p>}

        {/* Ollama status hint */}
        <div style={{ marginTop: 'auto', background: C.purplePale, borderRadius: 8, padding: '8px 10px', fontSize: 10, color: C.purple, lineHeight: 1.5 }}>
          🦙 Using Ollama AI<br />
          <span style={{ color: C.greyDark }}>Better multi-language support active. Using Markdown responses.</span>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {hasEmergency && (
          <div style={{ background: C.pink, color: '#fff', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
            🚨 EMERGENCY DETECTED — Call emergency services immediately (911 / 112)
          </div>
        )}

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {messages.length === 0 && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: 60, marginBottom: 14 }}>🩺</div>
              <h3 style={{ fontFamily: 'Playfair Display', fontSize: '1.4rem', color: C.dark }}>Hello, {user?.name?.split(' ')[0]}!</h3>

              {/* Wellness Score & Proactive Insights */}
              <HealthScoreCard healthPoints={healthPoints} s={s} />

              {/* Roadmap Overview */}
              <RoadmapWidget s={s} />

              <div style={{ display: 'flex', gap: 8, marginTop: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
                {['I have a headache', 'मुझे सिरदर्द है', 'I have chest pain', 'मुझे बुखार है', 'I feel dizzy'].map(s => (
                  <button key={s} onClick={() => setInput(s)} style={{ background: C.purplePale, color: C.purple, border: `1px solid rgba(107,33,168,0.2)`, padding: '7px 14px', borderRadius: 20, cursor: 'pointer', fontSize: 12, fontWeight: 500, fontFamily: 'DM Sans' }}>{s}</button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8 }}>
              {m.role === 'assistant' && (
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>🩺</div>
              )}
              {m.role === 'user' ? (
                <div style={{ maxWidth: '68%', background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, color: '#fff', padding: '12px 16px', borderRadius: '18px 18px 4px 18px', fontSize: 14, lineHeight: 1.6 }}>{m.content}</div>
              ) : <AIMessage content={m.content} parsed={m.parsed} emergency_level={m.emergency_level} />}
            </div>
          ))}

          {loading && <LoadingBubble seconds={loadingSeconds} />}
          <div ref={bottomRef} />
        </div>

        {/* Voice panel */}
        {showVoice && (
          <div style={{ padding: '14px 20px', background: 'rgba(243,232,255,0.95)', backdropFilter: 'blur(10px)', borderTop: `1px solid rgba(107,33,168,0.15)`, flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.purple }}>🎤 Voice Assistant</span>
              <button onClick={() => setShowVoice(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: C.greyDark }}>×</button>
            </div>
            <VoiceAssistant onTranscript={handleTranscript} onSend={handleVoiceSend} lastAIResponse={lastAIText} />
          </div>
        )}

        {/* Input Bar */}
        <div style={{ padding: '12px 16px', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)', borderTop: `1px solid ${C.greyMid}`, display: 'flex', gap: 10, alignItems: 'flex-end', flexShrink: 0 }}>
          <button onClick={() => setShowVoice(v => !v)} title="Voice Assistant" style={{ width: 44, height: 44, borderRadius: 12, border: 'none', background: showVoice ? `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})` : C.purplePale, color: showVoice ? '#fff' : C.purple, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all .2s' }}>🎤</button>

          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={s.chat_placeholder}
            rows={1}
            disabled={loading}
            style={{ flex: 1, padding: '11px 14px', borderRadius: 12, border: `1.5px solid ${loading ? C.purpleLight : C.greyMid}`, outline: 'none', fontSize: 14, lineHeight: 1.5, resize: 'none', fontFamily: 'DM Sans', background: loading ? '#fafafa' : '#fff', color: C.dark }}
          />

          <button onClick={() => send()} disabled={loading || !input.trim()} style={{ width: 44, height: 44, borderRadius: 12, background: (loading || !input.trim()) ? C.greyMid : `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, border: 'none', cursor: (loading || !input.trim()) ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0, transition: 'background .2s' }}>
            {loading ? '⏳' : '📤'}
          </button>
        </div>

        {/* Status bar */}
        <div style={{ textAlign: 'center', padding: '5px 10px', fontSize: 10, color: loading ? C.purple : C.greyDark, background: loading ? C.purplePale : 'rgba(255,255,255,0.7)', flexShrink: 0, transition: 'all .3s' }}>
          {loading
            ? `🦙 Ollama AI is analyzing your symptoms… ${loadingSeconds > 0 ? `(${loadingSeconds}s)` : ''} — Please wait`
            : '⚠️ Not a medical diagnosis — always consult a qualified healthcare professional'}
        </div>
      </main>
    </div>
  );
}
