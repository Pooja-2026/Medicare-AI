import { useState, useEffect, useRef } from 'react';
import { C } from '../components/UI';

// ─── Colour helpers ────────────────────────────────────────────────────────────
const STATUS_COLOR = {
  normal:       { bg: '#F0FDF4', border: '#86EFAC', text: '#16A34A', badge: '#DCFCE7' },
  low:          { bg: '#EFF6FF', border: '#93C5FD', text: '#1D4ED8', badge: '#DBEAFE' },
  high:         { bg: '#FFF7ED', border: '#FCA5A5', text: '#DC2626', badge: '#FEE2E2' },
  critical_low: { bg: '#FFF1F2', border: '#F43F5E', text: '#9F1239', badge: '#FFE4E6' },
  critical_high:{ bg: '#FFF1F2', border: '#F43F5E', text: '#9F1239', badge: '#FFE4E6' },
};

const STATUS_LABEL = {
  normal:       '✅ Normal',
  low:          '⬇️ Low',
  high:         '⬆️ High',
  critical_low: '🚨 Critical Low',
  critical_high:'🚨 Critical High',
};

const RISK_COLOR = {
  low:      { bg: '#F0FDF4', text: '#16A34A', border: '#86EFAC' },
  moderate: { bg: '#FFFBEB', text: '#D97706', border: '#FCD34D' },
  high:     { bg: '#FFF7ED', text: '#EA580C', border: '#FCA5A5' },
  critical: { bg: '#FFF1F2', text: '#9F1239', border: '#F43F5E' },
};

const CATEGORY_ICONS = {
  'CBC':             '🩸',
  'Blood Sugar':     '🍬',
  'Lipid Profile':   '💧',
  'Liver Function':  '🫁',
  'Kidney Function': '🫘',
  'Thyroid':         '🦋',
  'Iron Studies':    '⚙️',
  'Vitamins':        '💊',
  'Electrolytes':    '⚡',
};

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ label, value, color }) {
  return (
    <div style={{ background: '#fff', border: `1.5px solid ${C.greyMid}`, borderRadius: 14, padding: '16px 20px', textAlign: 'center', minWidth: 100 }}>
      <div style={{ fontSize: 28, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 12, color: C.greyDark, marginTop: 3 }}>{label}</div>
    </div>
  );
}

function ParameterRow({ result }) {
  const [open, setOpen] = useState(false);
  const sc = STATUS_COLOR[result.status] || STATUS_COLOR.normal;
  const isAbnormal = result.status !== 'normal';

  // Build gauge bar (0-100%)
  const gaugePercent = (() => {
    if (!result.ref_min && !result.ref_max) return 50;
    const min = result.ref_min ?? 0;
    const max = result.ref_max ?? result.value * 2;
    const range = max - min;
    if (range === 0) return 50;
    // Map value into 0-100 scale where min=20%, max=80%
    const normalized = ((result.value - min) / range) * 60 + 20;
    return Math.max(2, Math.min(98, normalized));
  })();

  return (
    <div style={{ border: `1.5px solid ${isAbnormal ? sc.border : C.greyMid}`, borderRadius: 12, overflow: 'hidden', background: isAbnormal ? sc.bg : '#fff', marginBottom: 8 }}>
      {/* Main row */}
      <div
        onClick={() => isAbnormal && setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', gap: 12, cursor: isAbnormal ? 'pointer' : 'default' }}
      >
        {/* Parameter name */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: C.dark, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {result.simple_name}
          </div>
          <div style={{ fontSize: 11, color: C.greyDark, marginTop: 2 }}>
            Normal: {result.ref_min ?? '—'} – {result.ref_max ?? '—'} {result.unit}
          </div>
        </div>

        {/* Gauge bar */}
        <div style={{ width: 100, flexShrink: 0 }}>
          <div style={{ height: 6, background: C.greyMid, borderRadius: 4, position: 'relative' }}>
            {/* Normal zone */}
            <div style={{ position: 'absolute', left: '20%', right: '20%', height: '100%', background: '#BBF7D0', borderRadius: 4 }} />
            {/* Current value dot */}
            <div style={{
              position: 'absolute', top: -3, width: 12, height: 12, borderRadius: '50%',
              background: sc.text, border: '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
              left: `calc(${gaugePercent}% - 6px)`,
              transition: 'left 0.5s ease'
            }} />
          </div>
        </div>

        {/* Value */}
        <div style={{ fontWeight: 800, fontSize: 16, color: sc.text, minWidth: 70, textAlign: 'right' }}>
          {result.value} <span style={{ fontSize: 11, fontWeight: 400 }}>{result.unit}</span>
        </div>

        {/* Status badge */}
        <div style={{ background: sc.badge, color: sc.text, padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', minWidth: 90, textAlign: 'center' }}>
          {STATUS_LABEL[result.status]}
        </div>

        {isAbnormal && <div style={{ color: C.greyDark, fontSize: 12 }}>{open ? '▲' : '▼'}</div>}
      </div>

      {/* Expanded explanation */}
      {open && isAbnormal && (
        <div style={{ borderTop: `1px solid ${sc.border}`, padding: '14px 16px', background: '#fff' }}>
          <p style={{ fontSize: 13, color: C.dark, lineHeight: 1.7, marginBottom: 10 }}>
            {result.status.includes('low') ? result.low_meaning : result.high_meaning}
          </p>
          {result.advice && (
            <div style={{ background: C.purplePale, borderRadius: 8, padding: '10px 14px', fontSize: 13, color: C.purple, lineHeight: 1.6 }}>
              <strong>💡 What to do:</strong><br />{result.advice}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CategorySection({ name, data }) {
  const icon = CATEGORY_ICONS[name] || '🔬';
  const abnormal = data.results.filter(r => r.status !== 'normal').length;

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 20 }}>{icon}</span>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>{name}</h3>
        {abnormal > 0 && (
          <span style={{ background: '#FEE2E2', color: '#DC2626', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10 }}>
            {abnormal} abnormal
          </span>
        )}
      </div>
      {data.results.map((r, i) => <ParameterRow key={i} result={r} />)}
    </div>
  );
}

// ─── Upload Zone ───────────────────────────────────────────────────────────────
function UploadZone({ onUpload, loading }) {
  const [dragOver, setDragOver] = useState(false);
  const [gender, setGender] = useState('common');
  const [reportType, setReportType] = useState('Auto-Detect');
  const fileRef = useRef();

  const handleFile = (file) => {
    if (!file) return;
    onUpload(file, gender, reportType);
  };

  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      {/* Options row */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 160 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: C.greyDark, display: 'block', marginBottom: 6 }}>Patient Gender</label>
          <select value={gender} onChange={e => setGender(e.target.value)}
            style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${C.greyMid}`, fontSize: 13, color: C.dark, background: '#fff', fontFamily: 'DM Sans' }}>
            <option value="common">Not specified</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: C.greyDark, display: 'block', marginBottom: 6 }}>Report Type</label>
          <select value={reportType} onChange={e => setReportType(e.target.value)}
            style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: `1.5px solid ${C.greyMid}`, fontSize: 13, color: C.dark, background: '#fff', fontFamily: 'DM Sans' }}>
            {['Auto-Detect','CBC / Blood Count','Blood Sugar','Lipid Profile','Liver Function (LFT)','Kidney Function (KFT)','Thyroid','Iron Studies','Full Body Checkup'].map(t => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => !loading && fileRef.current?.click()}
        style={{
          border: `2.5px dashed ${dragOver ? C.purple : C.greyMid}`,
          borderRadius: 20,
          padding: '52px 24px',
          textAlign: 'center',
          cursor: loading ? 'default' : 'pointer',
          background: dragOver ? C.purplePale : '#fff',
          transition: 'all .2s',
        }}
      >
        <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.bmp,.tiff,.webp" style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])} />

        {loading ? (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>⚙️</div>
            <p style={{ fontWeight: 700, color: C.purple, fontSize: 15 }}>Analyzing your report…</p>
            <p style={{ color: C.greyDark, fontSize: 13, marginTop: 6 }}>Extracting values and comparing with normal ranges</p>
          </>
        ) : (
          <>
            <div style={{ fontSize: 56, marginBottom: 14 }}>🧪</div>
            <p style={{ fontWeight: 700, color: C.dark, fontSize: 16 }}>Drop your lab report here</p>
            <p style={{ color: C.greyDark, fontSize: 13, marginTop: 6 }}>or click to browse files</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
              {['📄 PDF', '🖼️ JPG', '🖼️ PNG'].map(t => (
                <span key={t} style={{ background: C.purplePale, color: C.purple, padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>{t}</span>
              ))}
            </div>
            <p style={{ color: C.greyDark, fontSize: 11, marginTop: 14 }}>Supports: CBC, Blood Sugar, Lipid Profile, LFT, KFT, Thyroid, Vitamins and more</p>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Results View ──────────────────────────────────────────────────────────────
function ResultsView({ result, onReset }) {
  const { analysis, ai_summary, filename, parameters_found } = result;
  const summary = analysis.summary;
  const risk = analysis.overall_risk;
  const rc = RISK_COLOR[risk] || RISK_COLOR.low;
  const [aiOpen, setAiOpen] = useState(true);

  return (
    <div>
      {/* Critical alert */}
      {analysis.critical_alerts?.length > 0 && (
        <div style={{ background: '#FFF1F2', border: '2px solid #F43F5E', borderRadius: 14, padding: '16px 20px', marginBottom: 20 }}>
          <div style={{ fontWeight: 800, color: '#9F1239', fontSize: 15, marginBottom: 8 }}>🚨 CRITICAL VALUES DETECTED — See a doctor immediately</div>
          {analysis.critical_alerts.map((a, i) => (
            <div key={i} style={{ fontSize: 13, color: '#9F1239', marginBottom: 4 }}>• {a.simple_name}: {a.value} {a.unit}</div>
          ))}
        </div>
      )}

      {/* Summary header */}
      <div style={{ background: rc.bg, border: `1.5px solid ${rc.border}`, borderRadius: 16, padding: '20px 24px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: rc.text, textTransform: 'uppercase', letterSpacing: 1 }}>Overall Risk Level</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: rc.text, textTransform: 'capitalize' }}>{risk}</div>
          <div style={{ fontSize: 12, color: C.greyDark, marginTop: 2 }}>📄 {filename} — {parameters_found} parameters found</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <StatCard label="Normal" value={summary.normal} color="#16A34A" />
          <StatCard label="Abnormal" value={summary.low + summary.high} color="#EA580C" />
          <StatCard label="Critical" value={summary.critical} color="#9F1239" />
        </div>
      </div>

      {/* AI Explanation */}
      {ai_summary && (
        <div style={{ background: C.purplePale, border: `1.5px solid ${C.purpleLight}`, borderRadius: 14, marginBottom: 24, overflow: 'hidden' }}>
          <div
            onClick={() => setAiOpen(o => !o)}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', cursor: 'pointer' }}
          >
            <div style={{ fontWeight: 700, color: C.purple, fontSize: 14 }}>🤖 AI Doctor Explanation (Simple Language)</div>
            <span style={{ color: C.purple }}>{aiOpen ? '▲' : '▼'}</span>
          </div>
          {aiOpen && (
            <div style={{ padding: '0 18px 18px', fontSize: 13, color: C.dark, lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>
              {ai_summary}
            </div>
          )}
        </div>
      )}

      {/* Category results */}
      {Object.entries(analysis.categories).map(([name, data]) => (
        <CategorySection key={name} name={name} data={data} />
      ))}

      {/* Disclaimer */}
      <div style={{ background: '#FFF7ED', border: '1px solid #FCD34D', borderRadius: 12, padding: '14px 18px', marginTop: 8, fontSize: 12, color: '#92400E', lineHeight: 1.7 }}>
        ⚠️ <strong>Important Disclaimer:</strong> This analysis is for educational purposes only. MediCare AI is not a certified diagnostic tool. Always consult a qualified doctor or pathologist before making any health decisions based on this report.
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
        <button onClick={onReset} style={{ padding: '11px 24px', borderRadius: 12, background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans', fontSize: 14 }}>
          🧪 Analyze Another Report
        </button>
      </div>
    </div>
  );
}

// ─── History Panel ─────────────────────────────────────────────────────────────
function HistoryPanel({ onLoad }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('mc_token');
    fetch('/api/lab/history', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setHistory(d.history || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const del = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this report?')) return;
    const token = localStorage.getItem('mc_token');
    await fetch(`/api/lab/history/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setHistory(h => h.filter(x => x.id !== id));
  };

  if (loading) return <p style={{ color: C.greyDark, textAlign: 'center', padding: 20 }}>Loading history…</p>;
  if (!history.length) return (
    <div style={{ textAlign: 'center', padding: '40px 0', color: C.greyDark }}>
      <div style={{ fontSize: 40, marginBottom: 10 }}>🧪</div>
      <p>No lab reports analyzed yet.<br />Upload your first report above!</p>
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {history.map(h => {
        const rc = RISK_COLOR[h.overall_risk] || RISK_COLOR.low;
        return (
          <div key={h.id} onClick={() => onLoad(h.id)}
            style={{ background: '#fff', border: `1.5px solid ${C.greyMid}`, borderRadius: 12, padding: '14px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, transition: 'border .15s' }}
          >
            <div style={{ fontSize: 28 }}>🧾</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: C.dark, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.filename}</div>
              <div style={{ fontSize: 11, color: C.greyDark, marginTop: 2 }}>
                {h.report_type} · {new Date(h.uploaded_at).toLocaleDateString()}
              </div>
            </div>
            <div style={{ background: rc.bg, color: rc.text, border: `1px solid ${rc.border}`, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
              {h.overall_risk} risk
            </div>
            <div style={{ fontSize: 11, color: C.greyDark, whiteSpace: 'nowrap' }}>
              ✅{h.summary?.normal || 0} ⚠️{(h.summary?.low || 0) + (h.summary?.high || 0)}
            </div>
            <button onClick={e => del(h.id, e)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: C.pink, fontSize: 16, padding: '4px 6px' }}>🗑️</button>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function LabAnalyzerPage() {
  const [tab, setTab] = useState('upload');  // upload | results | history
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleUpload = async (file, gender, reportType) => {
    setError('');
    setLoading(true);
    try {
      const token = localStorage.getItem('mc_token');
      const formData = new FormData();
      formData.append('file', file);
      formData.append('gender', gender);
      formData.append('report_type', reportType);

      const res = await fetch('/api/lab/analyze', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Analysis failed. Please try a clearer PDF or image.');
      } else {
        setResult(data);
        setTab('results');
      }
    } catch (e) {
      setError('Cannot connect to backend. Make sure python app.py is running.');
    }
    setLoading(false);
  };

  const loadHistoryReport = async (id) => {
    const token = localStorage.getItem('mc_token');
    try {
      const res = await fetch(`/api/lab/history/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setResult({
        analysis:          data.analysis,
        ai_summary:        data.ai_summary,
        filename:          data.filename,
        parameters_found:  data.analysis?.results?.length || 0,
      });
      setTab('results');
    } catch {}
  };

  return (
    <div className="page-enter" style={{ minHeight: '100vh', paddingTop: 80, padding: '80px 1.5rem 3rem', position: 'relative', zIndex: 1, maxWidth: 900, margin: '0 auto' }}>

      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: 'Playfair Display', fontSize: '2rem', fontWeight: 700, color: C.dark }}>
          🧪 Lab Report Analyzer
        </h1>
        <p style={{ color: C.greyDark, marginTop: 6, fontSize: 14 }}>
          Upload your CBC, Blood Sugar, Lipid Profile, LFT, KFT, Thyroid or any lab report — AI will explain it in simple language.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 28 }}>
        {[
          { key: 'upload',  label: '⬆️ Upload Report' },
          { key: 'results', label: '📊 Results',  disabled: !result },
          { key: 'history', label: '🗂️ Past Reports' },
        ].map(t => (
          <button key={t.key}
            onClick={() => !t.disabled && setTab(t.key)}
            disabled={t.disabled}
            style={{
              padding: '9px 18px', borderRadius: 10, border: 'none', cursor: t.disabled ? 'default' : 'pointer',
              fontWeight: 600, fontSize: 13, fontFamily: 'DM Sans',
              background: tab === t.key ? `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})` : 'rgba(255,255,255,0.9)',
              color: tab === t.key ? '#fff' : t.disabled ? C.greyDark : C.dark,
              opacity: t.disabled ? 0.5 : 1,
              boxShadow: tab === t.key ? `0 4px 14px rgba(107,33,168,0.25)` : 'none',
              transition: 'all .2s'
            }}
          >{t.label}</button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#FFF1F2', border: '1.5px solid #F43F5E', borderRadius: 12, padding: '14px 18px', marginBottom: 20, color: '#9F1239', fontSize: 13, lineHeight: 1.6 }}>
          ❌ {error}
        </div>
      )}

      {/* Tab content */}
      {tab === 'upload' && (
        <>
          <UploadZone onUpload={handleUpload} loading={loading} />

          {/* Supported tests info */}
          {!loading && (
            <div style={{ maxWidth: 640, margin: '32px auto 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
              {[
                { icon: '🩸', label: 'CBC / Blood Count', sub: 'Hb, WBC, RBC, Platelets' },
                { icon: '🍬', label: 'Blood Sugar', sub: 'Fasting, PP, HbA1c' },
                { icon: '💧', label: 'Lipid Profile', sub: 'Cholesterol, LDL, HDL, TG' },
                { icon: '🫁', label: 'Liver Function', sub: 'SGPT, SGOT, Bilirubin' },
                { icon: '🫘', label: 'Kidney Function', sub: 'Creatinine, Urea, Uric Acid' },
                { icon: '🦋', label: 'Thyroid', sub: 'TSH, T3, T4' },
                { icon: '💊', label: 'Vitamins', sub: 'B12, Vitamin D' },
                { icon: '⚙️', label: 'Iron Studies', sub: 'Ferritin, Serum Iron' },
              ].map(card => (
                <div key={card.label} style={{ background: 'rgba(255,255,255,0.9)', border: `1px solid ${C.greyMid}`, borderRadius: 12, padding: '14px', textAlign: 'center' }}>
                  <div style={{ fontSize: 24, marginBottom: 6 }}>{card.icon}</div>
                  <div style={{ fontWeight: 600, fontSize: 12, color: C.dark }}>{card.label}</div>
                  <div style={{ fontSize: 11, color: C.greyDark, marginTop: 3 }}>{card.sub}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'results' && result && (
        <ResultsView result={result} onReset={() => setTab('upload')} />
      )}

      {tab === 'history' && (
        <HistoryPanel onLoad={loadHistoryReport} />
      )}
    </div>
  );
}
