import { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { C, ErrBox, SuccessBox } from '../components/UI';

// ─── Mini sparkline SVG chart ────────────────────────────────────────────────
function Sparkline({ data, color, width = 120, height = 40, showDots = false }) {
  if (!data || data.length < 2) return <div style={{ width, height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.greyDark, fontSize: 11 }}>No data</div>;
  const vals = data.map(d => typeof d === 'object' ? d.value : d).filter(v => v != null);
  if (vals.length < 2) return null;
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = max - min || 1;
  const pad = 4;
  const pts = vals.map((v, i) => {
    const x = pad + (i / (vals.length - 1)) * (width - 2 * pad);
    const y = pad + ((max - v) / range) * (height - 2 * pad);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} style={{ overflow: 'visible' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {showDots && vals.map((v, i) => {
        const x = pad + (i / (vals.length - 1)) * (width - 2 * pad);
        const y = pad + ((max - v) / range) * (height - 2 * pad);
        return <circle key={i} cx={x} cy={y} r="3" fill={color} />;
      })}
    </svg>
  );
}

// ─── Full bar chart ───────────────────────────────────────────────────────────
function BarChart({ data, label, color, unit, width = 340, height = 120 }) {
  if (!data || data.length < 2) return <p style={{ fontSize: 12, color: C.greyDark, textAlign: 'center', padding: '20px 0' }}>Log more readings to see chart</p>;
  const vals = data.filter(d => d.value != null);
  if (vals.length < 2) return null;
  const max = Math.max(...vals.map(d => d.value));
  const min = Math.min(...vals.map(d => d.value));
  const range = max - min || 1;
  const pad = { top: 10, bottom: 30, left: 36, right: 8 };
  const chartW = width - pad.left - pad.right;
  const chartH = height - pad.top - pad.bottom;
  const barW = Math.max(4, Math.floor(chartW / vals.length) - 2);

  return (
    <svg width={width} height={height} style={{ fontFamily: 'DM Sans' }}>
      {/* Y-axis ticks */}
      {[0, 0.5, 1].map(t => {
        const y = pad.top + (1 - t) * chartH;
        const v = Math.round(min + t * range);
        return (
          <g key={t}>
            <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke={C.greyMid} strokeWidth={0.5} />
            <text x={pad.left - 4} y={y + 3} textAnchor="end" fontSize="9" fill={C.greyDark}>{v}</text>
          </g>
        );
      })}
      {/* Bars */}
      {vals.map((d, i) => {
        const x = pad.left + i * (chartW / vals.length) + 1;
        const barH = Math.max(2, ((d.value - min) / range) * chartH);
        const y = pad.top + chartH - barH;
        return (
          <g key={i}>
            <rect x={x} y={y} width={barW} height={barH} fill={color} rx={2} opacity={0.85} />
            {i % Math.ceil(vals.length / 6) === 0 && (
              <text x={x + barW / 2} y={height - 4} textAnchor="middle" fontSize="8" fill={C.greyDark} transform={`rotate(-30,${x + barW / 2},${height - 4})`}>
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ─── Line chart with prediction overlay ─────────────────────────────────────
function LineChart({ actual, predicted, color, predColor = '#f59e0b', unit, height = 130, width = 340 }) {
  const allData = [...(actual || []), ...(predicted || [])];
  if (allData.length < 2) return <p style={{ fontSize: 12, color: C.greyDark, textAlign: 'center', padding: 20 }}>Not enough data</p>;
  const vals = allData.map(d => d.value).filter(v => v != null);
  const min = Math.min(...vals) * 0.95, max = Math.max(...vals) * 1.05;
  const range = max - min || 1;
  const pad = { top: 10, bottom: 24, left: 36, right: 8 };
  const chartW = width - pad.left - pad.right;
  const chartH = height - pad.top - pad.bottom;

  const toXY = (arr, start = 0) => arr
    .filter(d => d.value != null)
    .map((d, i) => {
      const x = pad.left + ((start + i) / (allData.length - 1)) * chartW;
      const y = pad.top + ((max - d.value) / range) * chartH;
      return [x, y];
    });

  const pts = (coords) => coords.map(([x, y]) => `${x},${y}`).join(' ');
  const actualCoords = toXY(actual || []);
  const predCoords = toXY(predicted || [], (actual || []).length);

  return (
    <svg width={width} height={height} style={{ fontFamily: 'DM Sans' }}>
      {[0, 0.5, 1].map(t => {
        const y = pad.top + (1 - t) * chartH;
        const v = Math.round(min + t * range);
        return <g key={t}><line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke={C.greyMid} strokeWidth={0.5} /><text x={pad.left - 4} y={y + 3} textAnchor="end" fontSize="9" fill={C.greyDark}>{v}</text></g>;
      })}
      {/* Divider line between actual and predicted */}
      {actualCoords.length > 0 && predCoords.length > 0 && (
        <line x1={actualCoords[actualCoords.length - 1][0]} y1={pad.top} x2={actualCoords[actualCoords.length - 1][0]} y2={height - pad.bottom} stroke={C.greyMid} strokeWidth={1} strokeDasharray="4,3" />
      )}
      {actualCoords.length > 1 && <polyline points={pts(actualCoords)} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />}
      {predCoords.length > 1 && <polyline points={pts(predCoords)} fill="none" stroke={predColor} strokeWidth="2" strokeDasharray="5,3" strokeLinecap="round" />}
      {actualCoords.map(([x, y], i) => <circle key={'a' + i} cx={x} cy={y} r="3" fill={color} />)}
      {predCoords.map(([x, y], i) => <circle key={'p' + i} cx={x} cy={y} r="3" fill={predColor} stroke="#fff" strokeWidth="1.5" />)}
      {/* Legend */}
      <g transform={`translate(${pad.left}, ${height - 6})`}>
        <rect width="8" height="3" fill={color} rx="1" y="-2" />
        <text x="10" y="1" fontSize="8" fill={C.greyDark}>Actual</text>
        <rect x={55} width="8" height="3" fill={predColor} rx="1" y="-2" />
        <text x={65} y="1" fontSize="8" fill={C.greyDark}>Predicted</text>
      </g>
    </svg>
  );
}

// ─── Risk Gauge ───────────────────────────────────────────────────────────────
function RiskGauge({ score, level }) {
  const colors = { low: '#16a34a', moderate: '#d97706', high: C.pink, critical: '#991b1b' };
  const col = colors[level] || C.greyDark;
  const angle = -135 + (score / 100) * 270;
  const r = 36, cx = 50, cy = 52;
  const startRad = (-135 * Math.PI) / 180;
  const endRad = ((angle) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad), y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad), y2 = cy + r * Math.sin(endRad);
  const large = (angle - (-135)) > 180 ? 1 : 0;
  return (
    <svg width="100" height="64">
      {/* Track */}
      <path d={`M ${cx + r * Math.cos((-135 * Math.PI) / 180)} ${cy + r * Math.sin((-135 * Math.PI) / 180)} A ${r} ${r} 0 1 1 ${cx + r * Math.cos((135 * Math.PI) / 180)} ${cy + r * Math.sin((135 * Math.PI) / 180)}`} fill="none" stroke={C.greyMid} strokeWidth="6" strokeLinecap="round" />
      {/* Fill */}
      {score > 0 && <path d={`M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`} fill="none" stroke={col} strokeWidth="6" strokeLinecap="round" />}
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="13" fontWeight="700" fill={col}>{Math.round(score)}</text>
      <text x={cx} y={cy + 15} textAnchor="middle" fontSize="8" fill={C.greyDark}>{level?.toUpperCase()}</text>
    </svg>
  );
}

function ProfileForm({ onSave, initialData, loading }) {
  const [form, setForm] = useState(initialData || {
    date_of_birth: '', gender: 'common', blood_group: '',
    height_cm: '', weight_kg: '', allergies: '', chronic_conditions: '',
    emergency_contact_name: '', emergency_contact_phone: ''
  });

  const f = k => v => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      height_cm: form.height_cm ? parseFloat(form.height_cm) : null,
      weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
      allergies: typeof form.allergies === 'string' ? form.allergies.split(',').map(s => s.trim()).filter(Boolean) : form.allergies,
      chronic_conditions: typeof form.chronic_conditions === 'string' ? form.chronic_conditions.split(',').map(s => s.trim()).filter(Boolean) : form.chronic_conditions,
    };
    onSave(payload);
  };

  return (
    <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 16, padding: 22, border: `1px solid ${C.greyMid}` }}>
      <h3 style={{ fontFamily: 'Playfair Display', fontSize: '1.2rem', color: C.dark, marginBottom: 20 }}>👤 Patient Medical Profile</h3>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Date of Birth</label>
            <input type="date" value={form.date_of_birth || ''} onChange={e => f('date_of_birth')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Gender</label>
            <select value={form.gender || 'common'} onChange={e => f('gender')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }}>
              <option value="common">Not specified</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Blood Group</label>
            <input placeholder="e.g. O+" value={form.blood_group || ''} onChange={e => f('blood_group')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Height (cm)</label>
            <input type="number" value={form.height_cm || ''} onChange={e => f('height_cm')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Weight (kg)</label>
            <input type="number" value={form.weight_kg || ''} onChange={e => f('weight_kg')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Allergies (comma-separated)</label>
          <input value={Array.isArray(form.allergies) ? form.allergies.join(', ') : form.allergies || ''} onChange={e => f('allergies')(e.target.value)} placeholder="Peanuts, Penicillin..." style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chronic Conditions</label>
          <input value={Array.isArray(form.chronic_conditions) ? form.chronic_conditions.join(', ') : form.chronic_conditions || ''} onChange={e => f('chronic_conditions')(e.target.value)} placeholder="Diabetes, Hypertension..." style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Emergency Contact Name</label>
            <input value={form.emergency_contact_name || ''} onChange={e => f('emergency_contact_name')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Emergency Contact Phone</label>
            <input value={form.emergency_contact_phone || ''} onChange={e => f('emergency_contact_phone')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13 }} />
          </div>
        </div>

        <button type="submit" disabled={loading} style={{
          background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`,
          color: '#fff', border: 'none', padding: '11px 28px', borderRadius: 10,
          cursor: loading ? 'default' : 'pointer', fontWeight: 700, fontSize: 14,
          boxShadow: `0 4px 16px rgba(107,33,168,0.3)`
        }}>
          {loading ? '⏳ Updating…' : '💾 Save Profile'}
        </button>
      </form>
    </div>
  );
}

// ─── Vital Input Form ─────────────────────────────────────────────────────────
function VitalForm({ onSave, loading }) {
  const [form, setForm] = useState({
    temperature_c: '', bp_systolic: '', bp_diastolic: '', blood_sugar_mgdl: '',
    sugar_reading_type: 'fasting', heart_rate_bpm: '', spo2_percent: '',
    pain_scale: '', mood_scale: '', symptoms: '', notes: '',
    reading_date: new Date().toISOString().split('T')[0]
  });

  const f = k => v => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = () => {
    const payload = {
      reading_date: form.reading_date,
      temperature_c: form.temperature_c ? parseFloat(form.temperature_c) : null,
      bp_systolic: form.bp_systolic ? parseInt(form.bp_systolic) : null,
      bp_diastolic: form.bp_diastolic ? parseInt(form.bp_diastolic) : null,
      blood_sugar_mgdl: form.blood_sugar_mgdl ? parseFloat(form.blood_sugar_mgdl) : null,
      sugar_reading_type: form.sugar_reading_type,
      heart_rate_bpm: form.heart_rate_bpm ? parseInt(form.heart_rate_bpm) : null,
      spo2_percent: form.spo2_percent ? parseFloat(form.spo2_percent) : null,
      pain_scale: form.pain_scale ? parseInt(form.pain_scale) : null,
      mood_scale: form.mood_scale ? parseInt(form.mood_scale) : null,
      symptoms: form.symptoms ? form.symptoms.split(',').map(s => s.trim()).filter(Boolean) : [],
      notes: form.notes
    };
    onSave(payload);
  };

  const Field = ({ label, value, onChange, placeholder, unit, hint }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>{label} {unit && <span style={{ color: C.greyDark, fontWeight: 400 }}>({unit})</span>}</label>
      {hint && <span style={{ fontSize: 10, color: C.greyDark }}>{hint}</span>}
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} type="number" step="any" style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 14, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff' }} />
    </div>
  );

  return (
    <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 16, padding: 22, border: `1px solid ${C.greyMid}` }}>
      <h3 style={{ fontFamily: 'Playfair Display', fontSize: '1.05rem', color: C.dark, marginBottom: 16 }}>📋 Log Today's Vitals</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12, marginBottom: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>Date</label>
          <input type="date" value={form.reading_date} onChange={e => f('reading_date')(e.target.value)} style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff' }} />
        </div>
        <Field label="Temperature" unit="°C" value={form.temperature_c} onChange={f('temperature_c')} placeholder="36.6" hint="Normal: 36.1–37.2" />
        <Field label="BP Systolic" unit="mmHg" value={form.bp_systolic} onChange={f('bp_systolic')} placeholder="120" hint="Upper number" />
        <Field label="BP Diastolic" unit="mmHg" value={form.bp_diastolic} onChange={f('bp_diastolic')} placeholder="80" hint="Lower number" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>Blood Sugar <span style={{ color: C.greyDark, fontWeight: 400 }}>(mg/dL)</span></label>
          <input value={form.blood_sugar_mgdl} onChange={e => f('blood_sugar_mgdl')(e.target.value)} placeholder="90" type="number" style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 14, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff' }} />
          <select value={form.sugar_reading_type} onChange={e => f('sugar_reading_type')(e.target.value)} style={{ padding: '7px 10px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 12, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff' }}>
            <option value="fasting">Fasting</option>
            <option value="post_meal">Post Meal</option>
            <option value="random">Random</option>
          </select>
        </div>
        <Field label="Heart Rate" unit="bpm" value={form.heart_rate_bpm} onChange={f('heart_rate_bpm')} placeholder="72" hint="Normal: 60–100" />
        <Field label="SpO2" unit="%" value={form.spo2_percent} onChange={f('spo2_percent')} placeholder="98" hint="Normal: ≥95%" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>Pain Level <span style={{ color: C.greyDark, fontWeight: 400 }}>(1–10)</span></label>
          <input value={form.pain_scale} onChange={e => f('pain_scale')(e.target.value)} placeholder="1" type="number" min="1" max="10" style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 14, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: C.dark }}>Mood <span style={{ color: C.greyDark, fontWeight: 400 }}>(1–10)</span></label>
          <input value={form.mood_scale} onChange={e => f('mood_scale')(e.target.value)} placeholder="7" type="number" min="1" max="10" style={{ padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 14, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff' }} />
        </div>
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.dark, marginBottom: 4 }}>Symptoms (comma-separated)</label>
        <input value={form.symptoms} onChange={e => f('symptoms')(e.target.value)} placeholder="headache, fatigue, nausea" style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff' }} />
      </div>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.dark, marginBottom: 4 }}>Notes</label>
        <textarea value={form.notes} onChange={e => f('notes')(e.target.value)} placeholder="Any additional observations…" rows={2} style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${C.greyMid}`, fontSize: 13, outline: 'none', fontFamily: 'DM Sans', color: C.dark, background: '#fff', resize: 'vertical' }} />
      </div>
      <button onClick={handleSubmit} disabled={loading} style={{
        background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`,
        color: '#fff', border: 'none', padding: '11px 28px', borderRadius: 10,
        cursor: loading ? 'default' : 'pointer', fontWeight: 700, fontSize: 14,
        fontFamily: 'DM Sans', boxShadow: `0 4px 16px rgba(107,33,168,0.3)`
      }}>
        {loading ? '⏳ Saving…' : '💾 Save Reading'}
      </button>
    </div>
  );
}

// ─── Main Monitoring Page ─────────────────────────────────────────────────────
export default function MonitoringPage() {
  const [readings, setReadings] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [predInfo, setPredInfo] = useState({ status: 'Idle', debug: '' });
  const [alerts, setAlerts] = useState([]);
  const [trends, setTrends] = useState({});
  const [patientProfile, setPatientProfile] = useState(null);
  const [lastRisk, setLastRisk] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const fetchPredictions = async (readCount) => {
    if (readCount < 3) return;
    setPredInfo(p => ({ ...p, status: 'Calculating...' }));
    try {
      const pr = await api.predictVitals();
      setPredictions(pr.predictions || []);
      setPredInfo({ status: pr.status || 'Ready', debug: pr.debug || '' });
    } catch (e) {
      setPredInfo({ status: 'Error', debug: e.message || 'Failed to fetch predictions' });
    }
  };

  const load = async () => {
    setLoading(true); setErr('');
    try {
      const [v, a, t, p] = await Promise.all([
        api.getVitals(30),
        api.getAlerts(),
        api.getTrends(),
        api.getPatientProfile().catch(() => ({ profile: null }))
      ]);
      setReadings(v.readings || []);
      setAlerts((a.alerts || []).filter(x => !x.is_read));
      setTrends(t.trends || {});
      setPatientProfile(p.profile);
      
      // Async fetch predictions — non-blocking
      fetchPredictions((v.readings || []).length);
    } catch (e) {
      console.error(e);
      setErr("Failed to load health data. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (payload) => {
    setSaving(true); setErr(''); setMsg('');
    try {
      const res = await api.logVital(payload);
      setLastRisk(res.risk);
      setMsg('✅ Vital reading saved successfully!');
      await load();
    } catch (e) {
      setErr(e.message);
    }
    setSaving(false);
  };

  const handleSaveProfile = async (payload) => {
    setSaving(true); setErr(''); setMsg('');
    try {
      await api.savePatientProfile(payload);
      setMsg('✅ Medical profile updated successfully!');
      await load();
    } catch (e) {
      setErr(e.message);
    }
    setSaving(false);
  };

  // Prepare chart data
  const makeChartData = (key, label = 'date') =>
    [...readings].reverse().map(r => ({
      value: r[key],
      label: r.reading_date ? r.reading_date.slice(5) : ''
    })).filter(d => d.value != null);

  const makeWithPred = (actualKey, predKey) => ({
    actual: makeChartData(actualKey),
    predicted: predictions.map(p => ({
      value: p[predKey],
      label: p.predicted_for_date?.slice(5)
    })).filter(d => d.value != null)
  });

  const levelColor = { low: '#16a34a', moderate: '#d97706', high: C.pink, critical: '#991b1b' };
  const latestReading = readings[0];
  const unreadAlerts = alerts.filter(a => !a.is_read);

  const tabs = ['overview', 'profile', 'vitals', 'trends', 'predictions', 'history'];

  return (
    <div className="page-enter" style={{ minHeight: '100vh', paddingTop: 80, padding: '80px 1.5rem 2rem', position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: 'Playfair Display', fontSize: '2rem', fontWeight: 700, color: C.dark }}>🏥 Patient Monitoring</h1>
          <p style={{ color: C.greyDark, marginTop: 4 }}>Track vitals daily · AI trend prediction · Risk scoring</p>
        </div>
        {unreadAlerts.length > 0 && (
          <div style={{ background: C.pinkPale, border: `1.5px solid ${C.pink}`, borderRadius: 12, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>🚨</span>
            <div>
              <div style={{ fontWeight: 700, color: C.pink, fontSize: 13 }}>{unreadAlerts.length} Active Alert{unreadAlerts.length > 1 ? 's' : ''}</div>
              <div style={{ fontSize: 11, color: C.pink }}>{unreadAlerts[0]?.message?.slice(0, 50)}…</div>
            </div>
          </div>
        )}
      </div>

      <SuccessBox msg={msg} />
      <ErrBox msg={err} />

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: 40, animation: 'pulse 1s infinite', marginBottom: 12 }}>⏳</div>
          <p style={{ color: C.greyDark, fontSize: 14 }}>Fetching your health data...</p>
        </div>
      )}

      {/* Risk result after save */}
      {lastRisk && (
        <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 14, padding: '14px 18px', marginBottom: 16, border: `2px solid ${levelColor[lastRisk.risk_level] || C.greyMid}`, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <RiskGauge score={lastRisk.risk_score} level={lastRisk.risk_level} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, color: C.dark, marginBottom: 6 }}>Risk Assessment Result</div>
            {lastRisk.alerts?.length > 0 ? lastRisk.alerts.map((a, i) => (
              <div key={i} style={{ fontSize: 13, color: levelColor[a.severity === 'critical' ? 'critical' : a.severity === 'danger' ? 'high' : 'moderate'], marginBottom: 3 }}>
                {a.severity === 'critical' ? '🚨' : a.severity === 'danger' ? '⚠️' : '⚡'} {a.message}
              </div>
            )) : <span style={{ fontSize: 13, color: '#16a34a' }}>✅ All vitals within normal range</span>}
          </div>
          <button onClick={() => setLastRisk(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: C.greyDark }}>×</button>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, background: 'rgba(255,255,255,0.8)', borderRadius: 12, padding: 6, flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: activeTab === t ? 700 : 500, fontSize: 13, fontFamily: 'DM Sans',
            background: activeTab === t ? `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})` : 'transparent',
            color: activeTab === t ? '#fff' : C.greyDark, transition: 'all .2s',
            textTransform: 'capitalize'
          }}>{t === 'overview' ? '📊 Overview' : t === 'profile' ? '👤 Profile' : t === 'vitals' ? '📋 Log Vitals' : t === 'trends' ? '📈 Trends' : t === 'predictions' ? '🔮 AI Predictions' : '🗃️ History'}</button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ── */}
      {activeTab === 'overview' && (
        <div>
          {/* Stat cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
            {[
              { label: 'Temperature', key: 'temperature_c', icon: '🌡️', unit: '°C', color: '#f97316', normalRange: '36.1–37.2' },
              { label: 'Blood Pressure', icon: '💓', unit: 'mmHg', color: C.pink, custom: latestReading ? `${latestReading.bp_systolic || '—'}/${latestReading.bp_diastolic || '—'}` : '—/—', normalRange: '<120/80' },
              { label: 'Blood Sugar', key: 'blood_sugar_mgdl', icon: '🍬', unit: 'mg/dL', color: '#8b5cf6', normalRange: '<100 fasting' },
              { label: 'Heart Rate', key: 'heart_rate_bpm', icon: '❤️', unit: 'bpm', color: C.pink, normalRange: '60–100' },
              { label: 'SpO2', key: 'spo2_percent', icon: '🫁', unit: '%', color: '#06b6d4', normalRange: '≥95%' },
            ].map(card => {
              const val = card.custom || (latestReading && card.key ? latestReading[card.key] : null);
              const sparkData = card.key ? makeChartData(card.key) : null;
              const trend = card.key ? trends[card.key === 'temperature_c' ? 'temperature' : card.key === 'blood_sugar_mgdl' ? 'blood_sugar' : card.key === 'heart_rate_bpm' ? 'heart_rate' : card.key] : null;
              return (
                <div key={card.label} style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 14, padding: '16px', border: `1px solid ${C.greyMid}`, boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: 11, color: C.greyDark, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{card.icon} {card.label}</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: card.color, fontFamily: 'Playfair Display', marginTop: 4 }}>
                        {val != null ? val : '—'}
                        {val != null && <span style={{ fontSize: 12, fontWeight: 500, color: C.greyDark, marginLeft: 3 }}>{card.unit}</span>}
                      </div>
                    </div>
                    {sparkData?.length > 1 && <Sparkline data={sparkData} color={card.color} width={60} height={32} />}
                  </div>
                  <div style={{ fontSize: 10, color: C.greyDark, marginTop: 6 }}>Normal: {card.normalRange}</div>
                  {trend && (
                    <div style={{ fontSize: 11, color: trend.trend === 'increasing' ? C.pink : trend.trend === 'decreasing' ? '#16a34a' : C.greyDark, marginTop: 3 }}>
                      {trend.trend === 'increasing' ? '↑' : trend.trend === 'decreasing' ? '↓' : '→'} {trend.trend}
                    </div>
                  )}
                </div>
              );
            })}
            {/* Risk score card */}
            {latestReading?.risk_score != null && (
              <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 14, padding: '16px', border: `2px solid ${levelColor[latestReading.risk_level] || C.greyMid}`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ fontSize: 11, color: C.greyDark, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>⚕️ Risk Score</div>
                <RiskGauge score={parseFloat(latestReading.risk_score)} level={latestReading.risk_level} />
                <div style={{ fontSize: 11, color: C.greyDark, marginTop: 4 }}>{readings.length} reading{readings.length !== 1 ? 's' : ''} logged</div>
              </div>
            )}
          </div>

          {/* Active alerts */}
          {unreadAlerts.length > 0 && (
            <div style={{ background: C.pinkPale, borderRadius: 14, padding: 16, marginBottom: 16, border: `1px solid ${C.pinkLight}` }}>
              <h3 style={{ fontWeight: 700, color: C.pink, marginBottom: 12, fontSize: 14 }}>🚨 Active Alerts</h3>
              {unreadAlerts.slice(0, 4).map(a => (
                <div key={a.id} style={{ background: '#fff', borderRadius: 8, padding: '10px 14px', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: C.dark }}>{a.message}</span>
                  <button onClick={() => { api.markAlertRead(a.id); setAlerts(prev => prev.filter(x => x.id !== a.id)); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: C.purple, fontWeight: 600, fontFamily: 'DM Sans' }}>Dismiss</button>
                </div>
              ))}
            </div>
          )}

          {readings.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: C.greyDark, background: 'rgba(255,255,255,0.7)', borderRadius: 14 }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
              <p style={{ fontWeight: 600, color: C.dark }}>No readings yet</p>
              <p style={{ fontSize: 13, marginTop: 6 }}>Click "Log Vitals" tab to add your first reading.</p>
            </div>
          )}
        </div>
      )}

      {/* ── PROFILE TAB ── */}
      {activeTab === 'profile' && (
        <ProfileForm onSave={handleSaveProfile} initialData={patientProfile} loading={saving} />
      )}

      {/* ── LOG VITALS TAB ── */}
      {activeTab === 'vitals' && (
        <VitalForm onSave={handleSave} loading={saving} />
      )}

      {/* ── TRENDS TAB ── */}
      {activeTab === 'trends' && (
        <div>
          {readings.length < 2 ? (
            <div style={{ textAlign: 'center', padding: 40, color: C.greyDark, background: 'rgba(255,255,255,0.8)', borderRadius: 14 }}>
              <div style={{ fontSize: 40 }}>📈</div>
              <p style={{ marginTop: 12 }}>Log at least 2 readings to see trend charts.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
              {[
                { key: 'temperature_c', label: 'Temperature (°C)', color: '#f97316' },
                { key: 'bp_systolic', label: 'Systolic BP (mmHg)', color: C.pink },
                { key: 'blood_sugar_mgdl', label: 'Blood Sugar (mg/dL)', color: '#8b5cf6' },
                { key: 'heart_rate_bpm', label: 'Heart Rate (bpm)', color: '#e11d48' },
                { key: 'spo2_percent', label: 'SpO2 (%)', color: '#06b6d4' },
              ].map(chart => {
                const data = makeChartData(chart.key);
                const t = trends[chart.key === 'temperature_c' ? 'temperature' : chart.key === 'blood_sugar_mgdl' ? 'blood_sugar' : chart.key === 'heart_rate_bpm' ? 'heart_rate' : chart.key];
                return (
                  <div key={chart.key} style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 14, padding: 18, border: `1px solid ${C.greyMid}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <h4 style={{ fontWeight: 700, color: C.dark, fontSize: 13 }}>{chart.label}</h4>
                      {t && <span style={{ fontSize: 11, color: t.trend === 'increasing' ? C.pink : t.trend === 'decreasing' ? '#16a34a' : C.greyDark, fontWeight: 600 }}>
                        {t.trend === 'increasing' ? '↑ Increasing' : t.trend === 'decreasing' ? '↓ Decreasing' : '→ Stable'} · Avg: {t.avg}
                      </span>}
                    </div>
                    <BarChart data={data} color={chart.color} width={320} height={120} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── PREDICTIONS TAB ── */}
      {activeTab === 'predictions' && (
        <div>
          {predictions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: C.greyDark, background: 'rgba(255,255,255,0.8)', borderRadius: 14 }}>
              <div style={{ fontSize: 48 }}>🔮</div>
              <p style={{ fontWeight: 600, marginTop: 12, color: C.dark }}>
                {predInfo.status === 'Error' ? 'AI Forecasting Error' : 'Insufficient Data'}
              </p>
              <p style={{ fontSize: 13, marginTop: 6 }}>
                {predInfo.debug || `Logged ${readings.length} reading${readings.length !== 1 ? 's' : ''}. Need at least 3 for AI trends.`}
              </p>
            </div>
          ) : (
            <div>
              <div style={{ background: '#fff', borderRadius: 14, padding: '16px 20px', marginBottom: 20, border: `1px solid ${C.greyMid}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: C.purple, textTransform: 'uppercase', letterSpacing: 1 }}>Forecasting Status</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.dark, marginTop: 2 }}>{predInfo.status}</div>
                  </div>
                  <button 
                    onClick={() => fetchPredictions(readings.length)}
                    disabled={predInfo.status === 'Calculating...'}
                    style={{ background: C.purplePale, color: C.purple, border: 'none', padding: '6px 12px', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                  >
                    {predInfo.status === 'Calculating...' ? '⏳ Syncing...' : '🔄 Refresh Model'}
                  </button>
                </div>
                <div style={{ textAlign: 'right' }}>
                   <div style={{ fontSize: 13, color: C.greyDark }}>{predInfo.debug}</div>
                </div>
              </div>

              <div style={{ background: C.purplePale, borderRadius: 12, padding: '12px 16px', marginBottom: 16, border: `1px solid rgba(107,33,168,0.2)` }}>
                <p style={{ fontSize: 13, color: C.purple, fontWeight: 500 }}>
                  🤖 <strong>LSTM Model Predictions</strong> — Based on your last {readings.length} readings. Predictions degrade in confidence over time. Always consult a healthcare professional.
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>
                {[
                  { actualKey: 'temperature_c', predKey: 'pred_temperature', label: 'Temperature (°C)', color: '#f97316' },
                  { actualKey: 'bp_systolic', predKey: 'pred_bp_systolic', label: 'Systolic BP (mmHg)', color: C.pink },
                  { actualKey: 'blood_sugar_mgdl', predKey: 'pred_blood_sugar', label: 'Blood Sugar (mg/dL)', color: '#8b5cf6' },
                  { actualKey: 'heart_rate_bpm', predKey: 'pred_heart_rate', label: 'Heart Rate (bpm)', color: '#e11d48' },
                ].map(chart => {
                  const { actual, predicted } = makeWithPred(chart.actualKey, chart.predKey);
                  return (
                    <div key={chart.actualKey} style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 14, padding: 18, border: `1px solid ${C.greyMid}` }}>
                      <h4 style={{ fontWeight: 700, color: C.dark, fontSize: 13, marginBottom: 10 }}>{chart.label}</h4>
                      <LineChart actual={actual} predicted={predicted} color={chart.color} width={300} height={130} />
                    </div>
                  );
                })}
              </div>
              {/* Prediction table */}
              <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 14, padding: 18, border: `1px solid ${C.greyMid}` }}>
                <h4 style={{ fontWeight: 700, color: C.dark, marginBottom: 14 }}>📅 7-Day Forecast</h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: C.purplePale }}>
                        {['Date', 'Temp (°C)', 'BP Sys', 'BP Dia', 'Sugar', 'HR', 'Confidence'].map(h => (
                          <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 700, color: C.purple, borderBottom: `2px solid ${C.purpleLight}`, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {predictions.map((p, i) => (
                        <tr key={i} style={{ borderBottom: `1px solid ${C.greyMid}`, background: i % 2 ? '#fafafa' : '#fff' }}>
                          <td style={{ padding: '8px 12px', fontWeight: 600, color: C.dark }}>{p.predicted_for_date?.slice(5)}</td>
                          <td style={{ padding: '8px 12px', color: '#f97316' }}>{p.pred_temperature ?? '—'}</td>
                          <td style={{ padding: '8px 12px', color: C.pink }}>{p.pred_bp_systolic ?? '—'}</td>
                          <td style={{ padding: '8px 12px', color: C.pink }}>{p.pred_bp_diastolic ?? '—'}</td>
                          <td style={{ padding: '8px 12px', color: '#8b5cf6' }}>{p.pred_blood_sugar ?? '—'}</td>
                          <td style={{ padding: '8px 12px', color: '#e11d48' }}>{p.pred_heart_rate ?? '—'}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ background: C.greyMid, borderRadius: 4, height: 6, width: 60, overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${(p.confidence || 0) * 100}%`, background: p.confidence > 0.7 ? '#16a34a' : p.confidence > 0.5 ? '#d97706' : C.pink, borderRadius: 4 }} />
                            </div>
                            <span style={{ fontSize: 10, color: C.greyDark }}>{Math.round((p.confidence || 0) * 100)}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── HISTORY TAB ── */}
      {activeTab === 'history' && (
        <div>
          {readings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: C.greyDark, background: 'rgba(255,255,255,0.8)', borderRadius: 14 }}>
              <div style={{ fontSize: 48 }}>🗃️</div>
              <p style={{ marginTop: 12 }}>No readings yet. Log your first vital signs!</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, background: 'rgba(255,255,255,0.95)', borderRadius: 14, overflow: 'hidden' }}>
                <thead>
                  <tr style={{ background: C.purplePale }}>
                    {['Date', 'Temp', 'BP', 'Sugar', 'HR', 'SpO2', 'Risk', 'Symptoms', ''].map(h => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 700, color: C.purple, borderBottom: `2px solid ${C.purpleLight}`, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {readings.map((r, i) => (
                    <tr key={r.id} style={{ borderBottom: `1px solid ${C.greyMid}`, background: i % 2 ? '#fafafa' : '#fff' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 600, color: C.dark, whiteSpace: 'nowrap' }}>{r.reading_date}</td>
                      <td style={{ padding: '10px 14px', color: '#f97316' }}>{r.temperature_c ?? '—'}°C</td>
                      <td style={{ padding: '10px 14px', color: C.pink, whiteSpace: 'nowrap' }}>{r.bp_systolic && r.bp_diastolic ? `${r.bp_systolic}/${r.bp_diastolic}` : '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#8b5cf6' }}>{r.blood_sugar_mgdl ?? '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#e11d48' }}>{r.heart_rate_bpm ?? '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#06b6d4' }}>{r.spo2_percent ?? '—'}</td>
                      <td style={{ padding: '10px 14px' }}>
                        {r.risk_level && <span style={{ background: levelColor[r.risk_level] + '22', color: levelColor[r.risk_level], padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{r.risk_level}</span>}
                      </td>
                      <td style={{ padding: '10px 14px', color: C.greyDark, fontSize: 11 }}>{(r.symptoms || []).join(', ').slice(0, 30) || '—'}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <button onClick={async () => { await api.deleteVital(r.id); load(); }} style={{ background: C.pinkPale, color: C.pink, border: 'none', padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontFamily: 'DM Sans' }}>×</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
