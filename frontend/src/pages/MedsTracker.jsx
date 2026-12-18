import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { C } from '../components/UI';

export default function MedsTracker() {
    const [meds, setMeds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [newMed, setNewMed] = useState({ name: '', dosage: '', frequency: '' });

    useEffect(() => {
        fetchMeds();
    }, []);

    const fetchMeds = async () => {
        try {
            const res = await api.getMeds();
            setMeds(res.medications || []);
        } catch (err) { }
        setLoading(false);
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newMed.name) return;
        setAdding(true);
        try {
            await api.addMed(newMed);
            setNewMed({ name: '', dosage: '', frequency: '' });
            fetchMeds();
        } catch (err) { }
        setAdding(false);
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this medication track?')) return;
        try {
            await api.deleteMed(id);
            fetchMeds();
        } catch (err) { }
    };

    return (
        <div className="page-enter" style={{ minHeight: '100vh', paddingTop: 80, padding: '80px 1.5rem 3rem', maxWidth: 800, margin: '0 auto' }}>
            <div style={{ marginBottom: 32 }}>
                <h1 style={{ fontFamily: 'Playfair Display', fontSize: '2.2rem', fontWeight: 700, color: C.dark }}>
                    💊 Smart Medication Tracker
                </h1>
                <p style={{ color: C.greyDark, marginTop: 8, fontSize: 14 }}>
                    Track your prescriptions and get AI-generated safety tips for each medicine.
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 32, alignItems: 'start' }}>
                {/* Form */}
                <div style={{ background: '#fff', border: `1px solid ${C.greyMid}`, borderRadius: 20, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: C.purple, marginBottom: 16 }}>Add New Medicine</h3>
                    <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                            <label style={{ fontSize: 12, fontWeight: 700, color: C.greyDark, display: 'block', marginBottom: 6 }}>Medicine Name</label>
                            <input
                                required
                                value={newMed.name}
                                onChange={e => setNewMed({ ...newMed, name: e.target.value })}
                                placeholder="e.g. Paracetamol"
                                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${C.greyMid}`, fontSize: 13, outline: 'none' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: 12, fontWeight: 700, color: C.greyDark, display: 'block', marginBottom: 6 }}>Dosage</label>
                            <input
                                value={newMed.dosage}
                                onChange={e => setNewMed({ ...newMed, dosage: e.target.value })}
                                placeholder="e.g. 500mg"
                                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${C.greyMid}`, fontSize: 13, outline: 'none' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: 12, fontWeight: 700, color: C.greyDark, display: 'block', marginBottom: 6 }}>Frequency</label>
                            <input
                                value={newMed.frequency}
                                onChange={e => setNewMed({ ...newMed, frequency: e.target.value })}
                                placeholder="e.g. Twice a day"
                                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${C.greyMid}`, fontSize: 13, outline: 'none' }}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={adding}
                            style={{ padding: '12px', borderRadius: 12, background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer', marginTop: 8 }}
                        >
                            {adding ? 'Generating Tips...' : 'Add Medication'}
                        </button>
                    </form>
                </div>

                {/* List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>Active Medications</h3>
                    {loading ? (
                        <p style={{ color: C.greyDark }}>Loading your meds...</p>
                    ) : meds.length === 0 ? (
                        <div style={{ padding: '40px 20px', textAlign: 'center', background: C.purplePale, borderRadius: 20, color: C.purple }}>
                            <div style={{ fontSize: 40, marginBottom: 12 }}>💊</div>
                            <p style={{ fontWeight: 600 }}>No medications tracked yet</p>
                        </div>
                    ) : (
                        meds.map(m => (
                            <div key={m.id} style={{ background: '#fff', border: `1.5px solid ${C.greyMid}`, borderRadius: 20, padding: 20, position: 'relative' }}>
                                <button onClick={() => handleDelete(m.id)} style={{ position: 'absolute', top: 16, right: 16, border: 'none', background: 'none', cursor: 'pointer', color: C.pink, fontSize: 18 }}>🗑️</button>
                                <div style={{ marginBottom: 12 }}>
                                    <div style={{ fontWeight: 800, fontSize: 17, color: C.dark }}>{m.name}</div>
                                    <div style={{ color: C.purple, fontSize: 13, fontWeight: 600 }}>{m.dosage} · {m.frequency}</div>
                                </div>
                                {m.safety_tips && (
                                    <div 
                                        style={{ background: C.purplePale, color: '#333', borderRadius: 12, padding: '14px 18px', fontSize: 13, lineHeight: 1.6 }}
                                        dangerouslySetInnerHTML={{ 
                                            __html: m.safety_tips.includes('<') 
                                                ? m.safety_tips 
                                                : `<strong>🤖 AI Safety Tip:</strong><br />${m.safety_tips}`
                                        }}
                                    />
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
