
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { C } from '../components/UI';
import { useAuth } from '../context/AuthContext';

const T = {
  English: {
    roadmap: "Health Roadmap",
    journey: "Active Journey",
    points: "HEALTH POINTS",
    progress: "Progress",
    day: "DAY",
    achieved: "Goal Achieved!",
    tip_msg: "Tip: Complete daily goals to earn Health Points and improve your chronic risk score!",
    sidebar_title: "Quick Health Tips",
    iron_title: "Iron-Rich Diet",
    iron_body: "Eat spinach, beans, and eggs. Pro-tip: Combine with Vitamin C (lemon) for 2x absorption.",
    sugar_title: "For High Sugar",
    sugar_body: "Focus on complex carbs (oats) and veggies. Avoid white bread and sugary drinks.",
    chol_title: "For High Cholesterol",
    chol_body: "Increase soluble fiber (oats, barley). Replace butter with healthy olive oil.",
    ai_update: "Tip: Your AI roadmap updates these tasks automatically based on your latest lab results."
  },
  Hindi: {
    roadmap: "स्वास्थ्य रोडमैप",
    journey: "सक्रिय यात्रा",
    points: "हेल्थ पॉइंट्स",
    progress: "प्रगति",
    day: "दिन",
    achieved: "लक्ष्य प्राप्त हुआ!",
    tip_msg: "सुझाव: हेल्थ पॉइंट्स अर्जित करने और अपने स्वास्थ्य स्कोर को सुधारने के लिए दैनिक लक्ष्यों को पूरा करें!",
    sidebar_title: "त्वरित स्वास्थ्य सुझाव",
    iron_title: "आयरन से भरपूर आहार",
    iron_body: "पालक, बीन्स और अंडे खाएं। टिप: बेहतर अवशोषण के लिए विटामिन सी (नींबू) के साथ लें।",
    sugar_title: "उच्च शुगर के लिए",
    sugar_body: "कॉम्प्लेक्स कार्ब्स (ओट्स) और सब्जियों पर ध्यान दें। सफेद ब्रेड और मीठे ड्रिंक्स से बचें।",
    chol_title: "उच्च कोलेस्ट्रॉल के लिए",
    chol_body: "घुलनशील फाइबर (ओट्स, जौ) बढ़ाएं। मक्खन की जगह जैतून के तेल का उपयोग करें।",
    ai_update: "सुझाव: आपका AI रोडमैप आपकी नवीनतम लैब रिपोर्ट के आधार पर इन कार्यों को अपडेट करता है।"
  },
  Marathi: {
    roadmap: "आरोग्य रोडमॅप",
    journey: "सक्रिय प्रवास",
    points: "आरोग्य गुण",
    progress: "प्रगती",
    day: "दिवस",
    achieved: "ध्येय पूर्ण झाले!",
    tip_msg: "टीप: आरोग्य गुण मिळवण्यासाठी आणि आपल्या आरोग्यात सुधारणा करण्यासाठी दैनंदिन ध्येय पूर्ण करा!",
    sidebar_title: "त्वरित आरोग्य टिप्स",
    iron_title: "लोहयुक्त आहार",
    iron_body: "ईट स्पिनॅच (Spinach), कडधान्ये, अंडी आणि डाळिंब. टीप: जीवनसत्व C (लिंबू) सोबत घेतल्यास लोह लवकर शोषले जाते. जेवणानंतर चहा/कॉफी टाळा.",
    sugar_title: "डायबिटीज/शुगरसाठी",
    sugar_body: "काय खावे: पालेभाज्या, ओट्स, नाचणी, मेथी. काय टाळावे: साखर, पांढरा ब्रेड, गोड फळे आणि मैदा.",
    chol_title: "कोलेस्ट्रॉलसाठी",
    chol_body: "काय खावे: अक्रोड, बदाम, ओट्स, लसूण आणि मासळी (ओमेगा-३). काय टाळावे: तळलेले पदार्थ, भरपूर लोणी आणि वनस्पती तूप.",
    ai_update: "टीप: तुमचा AI रोडमॅप तुमच्या लॅब रिपोर्टनुसार अधिक सविस्तर माहिती देईल."
  }
};

export default function RoadmapPage() {
  const { user } = useAuth();
  const lang = T[user?.preferred_lang] ? user.preferred_lang : 'English';
  const s = T[lang];

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchRoadmap();
  }, []);

  const fetchRoadmap = async () => {
    try {
      setLoading(true);
      const res = await api.getCurrentRoadmap();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await api.completeRoadmapTask(taskId);
      // Refresh to show points animation/update
      fetchRoadmap();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <div style={{ padding: '80px 20px', textAlign: 'center' }}>
      <div style={{ fontSize: 40, animation: 'pulse 1.5s infinite' }}>🗺️</div>
      <p style={{ color: C.greyDark, marginTop: 12 }}>Loading your personalized roadmap...</p>
    </div>
  );

  if (!data || !data.roadmap) return (
    <div style={{ padding: '100px 20px', textAlign: 'center', maxWidth: 600, margin: '0 auto' }}>
      <div style={{ fontSize: 60, marginBottom: 20 }}>🎯</div>
      <h2 style={{ fontFamily: 'Playfair Display', fontSize: 28, marginBottom: 12 }}>No Active Roadmap</h2>
      <p style={{ color: C.greyDark, lineHeight: 1.6 }}>
        Your health roadmap is generated automatically when we detect irregular lab results. 
        Upload a lab report or keep monitoring your vitals to trigger your personalized journey!
      </p>
    </div>
  );

  const { roadmap, tasks, health_points } = data;
  const completedCount = tasks.filter(t => t.is_completed).length;
  const progress = Math.round((completedCount / tasks.length) * 100);

  return (
    <div className="page-enter" style={{ padding: '90px 20px 40px', maxWidth: 1000, margin: '0 auto' }}>
      {/* Header Card */}
      <div style={{
        background: `linear-gradient(135deg, ${C.purple}, ${C.pink})`,
        borderRadius: 24, padding: '30px', color: '#fff',
        boxShadow: '0 20px 40px rgba(107,33,168,0.2)',
        marginBottom: 30, position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>{s.journey}</span>
              <h1 style={{ fontFamily: 'Playfair Display', fontSize: 32, fontWeight: 700, marginTop: 4 }}>{roadmap.title}</h1>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{health_points}</div>
              <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.8 }}>{s.points}</div>
            </div>
          </div>

          <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
            <span>{s.progress}</span>
            <span>{progress}%</span>
          </div>
          <div style={{ height: 8, background: 'rgba(255,255,255,0.2)', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: '#fff', width: `${progress}%`, transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }} />
          </div>
        </div>
        {/* Decorative Blob */}
        <div style={{
          position: 'absolute', top: '-20%', right: '-10%', width: 200, height: 200,
          background: 'rgba(255,255,255,0.1)', borderRadius: '50%', filter: 'blur(40px)'
        }} />
      </div>

      <div style={{ display: 'flex', gap: 30, flexWrap: 'wrap' }}>
        {/* Timeline (Left) */}
        <div style={{ flex: '1 1 500px', position: 'relative', paddingLeft: 30 }}>
          {/* Timeline line */}
          <div style={{
            position: 'absolute', left: 7, top: 0, bottom: 0, width: 2,
            background: `linear-gradient(to bottom, ${C.purple}, ${C.purpleLight}22)`
          }} />

          {tasks.map((task, idx) => (
            <div key={task.id} style={{ marginBottom: 30, position: 'relative' }}>
              {/* Timeline Dot */}
              <div style={{
                position: 'absolute', left: -30, top: 6, width: 16, height: 16,
                borderRadius: '50%', border: `3px solid ${task.is_completed ? C.green : C.purple}`,
                background: task.is_completed ? C.green : '#fff',
                zIndex: 2, boxShadow: '0 0 0 4px #fff'
              }}>
                {task.is_completed && <div style={{ color: '#fff', fontSize: 8, textAlign: 'center' }}>✓</div>}
              </div>

              {/* Task Card */}
              <div style={{
                background: '#fff', borderRadius: 18, padding: '20px',
                border: `1px solid ${task.is_completed ? C.green + '22' : 'transparent'}`,
                boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
                opacity: task.is_completed ? 0.8 : 1,
                transition: 'all 0.3s'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: C.purple, background: C.purplePale, padding: '2px 8px', borderRadius: 4 }}>{s.day} {task.day_number}</span>
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginTop: 6, color: C.dark }}>{task.title}</h3>
                  </div>
                  {!task.is_completed && (
                    <button 
                      onClick={() => handleCompleteTask(task.id)}
                      style={{
                        background: C.purple, color: '#fff', border: 'none',
                        padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                        cursor: 'pointer', boxShadow: '0 4px 10px rgba(107,33,168,0.2)'
                      }}
                    >
                      + {task.points_reward} pts
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 14, color: C.greyDark, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{task.description}</div>
                {task.is_completed && (
                  <div style={{ marginTop: 12, fontSize: 12, color: C.green, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    ✨ {s.achieved}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar Tips (Right) */}
        <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 20, boxShadow: '0 4px 15px rgba(0,0,0,0.03)', border: `1px solid ${C.purplePale}` }}>
             <h4 style={{ color: C.purple, fontSize: 14, fontWeight: 800, marginBottom: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
               🥗 {s.sidebar_title}
             </h4>
             
             <div style={{ marginBottom: 18 }}>
               <div style={{ fontSize: 13, fontWeight: 700, color: C.dark, marginBottom: 4 }}>🩸 {s.iron_title}</div>
               <p style={{ fontSize: 12, color: C.greyDark, lineHeight: 1.6, background: '#f5f3ff', padding: '10px', borderRadius: '8px' }}>
                 {s.iron_body}
               </p>
             </div>

             <div style={{ marginBottom: 18 }}>
               <div style={{ fontSize: 13, fontWeight: 700, color: C.dark, marginBottom: 4 }}>🍬 {s.sugar_title}</div>
               <p style={{ fontSize: 12, color: C.greyDark, lineHeight: 1.6, background: '#fef2f2', padding: '10px', borderRadius: '8px' }}>
                 {s.sugar_body}
               </p>
             </div>

             <div style={{ marginBottom: 0 }}>
               <div style={{ fontSize: 13, fontWeight: 700, color: C.dark, marginBottom: 4 }}>🍳 {s.chol_title}</div>
               <p style={{ fontSize: 12, color: C.greyDark, lineHeight: 1.6, background: '#fffbeb', padding: '10px', borderRadius: '8px' }}>
                 {s.chol_body}
               </p>
             </div>
          </div>

          <div style={{ background: C.purplePale, borderRadius: 16, padding: 20 }}>
             <p style={{ color: C.purple, fontSize: 12, fontWeight: 600, margin: 0 }}>
               💡 {s.ai_update}
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
