import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { C } from '../components/UI';

function AIMessage({ parsed }) {
  if (!parsed) return null;
  const lvl = parsed.emergency_level || 'low';
  const lvlColor = { low: '#16a34a', moderate: '#d97706', high: C.pink };
  return (
    <div style={{ background: '#f9f7ff', borderRadius: 12, padding: '12px 14px', fontSize: 12, lineHeight: 1.6 }}>
      <span style={{ background: lvlColor[lvl], color: '#fff', padding: '2px 8px', borderRadius: 8, fontSize: 11, fontWeight: 700, marginRight: 8 }}>{lvl.toUpperCase()}</span>
      {parsed.symptom_summary && <span style={{ color: C.dark }}>{parsed.symptom_summary}</span>}
    </div>
  );
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [expandedData, setExpandedData] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [dlMsg, setDlMsg] = useState('');

  useEffect(() => {
    api.getHistory().then(d => setSessions(d.sessions || [])).catch(() => {});
  }, []);

  const filtered = sessions.filter(s => s.title.toLowerCase().includes(search.toLowerCase()));

  const toggle = async (id) => {
    if (expandedId === id) { setExpandedId(null); setExpandedData(null); return; }
    setExpandedId(id); setLoadingSession(true);
    try { const data = await api.getSession(id); setExpandedData(data); } catch {}
    setLoadingSession(false);
  };

  const del = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this chat session?')) return;
    await api.deleteSession(id).catch(() => {});
    setSessions(s => s.filter(x => x.id !== id));
    if (expandedId === id) { setExpandedId(null); setExpandedData(null); }
  };

  const downloadPDF = async () => {
    if (sessions.length === 0) return;
    setDownloading(true);
    setDlMsg('');
    try {
      // Call download endpoint — backend returns PDF
      const token = localStorage.getItem('mc_token');
      const res = await fetch('/api/download?format=pdf', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cd = res.headers.get('Content-Disposition') || '';
      const match = cd.match(/filename="?([^"]+)"?/);
      a.download = match ? match[1] : `MediCare_Report.pdf`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDlMsg('✅ PDF downloaded successfully!');
    } catch (e) {
      setDlMsg('❌ Download failed: ' + e.message);
    }
    setDownloading(false);
    setTimeout(() => setDlMsg(''), 4000);
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', paddingTop: 80, padding: '80px 2rem 2rem', position: 'relative', zIndex: 1, maxWidth: 900, margin: '0 auto' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: 'Playfair Display', fontSize: '2rem', fontWeight: 700, color: C.dark }}>📋 Chat History</h1>
          <p style={{ color: C.greyDark, marginTop: 4 }}>{sessions.length} conversation{sessions.length !== 1 ? 's' : ''} saved</p>
        </div>

        {/* PDF Download Card */}
        <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 16, padding: '16px 20px', border: `1px solid ${C.greyMid}`, boxShadow: '0 4px 16px rgba(107,33,168,0.08)', minWidth: 260 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.dark, marginBottom: 6 }}>📄 Download Health Report</div>
          <div style={{ fontSize: 11, color: C.greyDark, marginBottom: 12, lineHeight: 1.5 }}>
            Get your full consultation history as a beautifully formatted PDF — includes all symptoms, AI advice, risk levels, and medical notes.
          </div>
          <button
            onClick={downloadPDF}
            disabled={downloading || sessions.length === 0}
            style={{
              width: '100%', padding: '11px 0', borderRadius: 10, cursor: sessions.length > 0 ? 'pointer' : 'default',
              background: sessions.length > 0
                ? `linear-gradient(135deg, ${C.purple}, ${C.pink})`
                : C.greyMid,
              color: '#fff', border: 'none', fontWeight: 700, fontSize: 14,
              fontFamily: 'DM Sans', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: 8,
              boxShadow: sessions.length > 0 ? '0 4px 16px rgba(107,33,168,0.3)' : 'none',
              transition: 'all .2s'
            }}
          >
            {downloading ? (
              <>⏳ Generating PDF…</>
            ) : (
              <>⬇️ Download PDF Report</>
            )}
          </button>
          {dlMsg && (
            <div style={{ marginTop: 8, fontSize: 12, color: dlMsg.startsWith('✅') ? '#16a34a' : C.pink, textAlign: 'center', fontWeight: 500 }}>
              {dlMsg}
            </div>
          )}
          {sessions.length === 0 && (
            <div style={{ marginTop: 8, fontSize: 11, color: C.greyDark, textAlign: 'center' }}>
              Start a chat first to generate a report.
            </div>
          )}
        </div>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="🔍  Search conversations…"
        style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: `1.5px solid ${C.greyMid}`, outline: 'none', fontSize: 14, background: 'rgba(255,255,255,0.9)', marginBottom: 20, color: C.dark, fontFamily: 'DM Sans' }}
      />

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 0', color: C.greyDark }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>💬</div>
          <p>No chats found. Start a new conversation on the Dashboard!</p>
        </div>
      )}

      <div style={{ display: 'grid', gap: 12 }}>
        {filtered.map(s => (
          <div key={s.id}>
            <div
              style={{ background: 'rgba(255,255,255,0.9)', borderRadius: 14, padding: '16px 20px', border: `1px solid ${expandedId === s.id ? C.purpleLight : C.greyMid}`, boxShadow: expandedId === s.id ? `0 4px 20px rgba(107,33,168,0.12)` : '0 2px 8px rgba(0,0,0,0.04)', cursor: 'pointer', transition: 'all .2s' }}
              onClick={() => toggle(s.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, color: C.dark, fontSize: 15 }}>
                    {expandedId === s.id ? '▼' : '▶'} 💬 {s.title}
                  </div>
                  <div style={{ fontSize: 12, color: C.greyDark, marginTop: 4 }}>
                    {new Date(s.updated_at || s.created_at).toLocaleString()} · {s.message_count} messages
                  </div>
                </div>
                <button onClick={(e) => del(s.id, e)} style={{ background: C.pinkPale, color: C.pink, border: `1px solid rgba(225,29,72,0.2)`, padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'DM Sans' }}>🗑️ Delete</button>
              </div>
            </div>

            {expandedId === s.id && (
              <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: '0 0 14px 14px', padding: 20, border: `1px solid ${C.purpleLight}`, borderTop: 'none', maxHeight: 400, overflowY: 'auto' }}>
                {loadingSession ? (
                  <p style={{ color: C.greyDark, textAlign: 'center', padding: 20 }}>Loading…</p>
                ) : expandedData?.messages?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {expandedData.messages.map((m, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                        {m.role === 'user' ? (
                          <div style={{ background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, color: '#fff', padding: '10px 16px', borderRadius: '14px 14px 4px 14px', fontSize: 13, maxWidth: '70%' }}>{m.content}</div>
                        ) : <AIMessage parsed={m.parsed} />}
                      </div>
                    ))}
                  </div>
                ) : <p style={{ color: C.greyDark, textAlign: 'center' }}>No messages in this session.</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
