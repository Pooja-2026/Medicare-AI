import { useState, useRef, useEffect } from 'react';
import { C } from './UI';

/**
 * VoiceAssistant
 * Uses the Web Speech API (SpeechRecognition + SpeechSynthesis).
 * Works in Chrome, Edge, Safari 17+. Firefox needs flag.
 *
 * Props:
 *   onTranscript(text) — called when speech recognised; parent puts it in chat input
 *   onSend(text)       — called to send immediately (auto-send after voice)
 *   lastAIResponse     — string from the last AI message; will be read aloud
 */
export default function VoiceAssistant({ onTranscript, onSend, lastAIResponse }) {
  const [state, setState] = useState('idle'); // idle | listening | processing | speaking
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [volume, setVolume] = useState(Array(12).fill(2));
  const [supported, setSupported] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [autoSend, setAutoSend] = useState(true);

  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const animFrameRef = useRef(null);
  const volumeTimerRef = useRef(null);

  // Check browser support
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setSupported(false); }
    return () => {
      stopListening();
      synthRef.current?.cancel();
      cancelAnimationFrame(animFrameRef.current);
      clearInterval(volumeTimerRef.current);
    };
  }, []);

  // Auto-speak AI response
  useEffect(() => {
    if (lastAIResponse && !isMuted && state === 'idle') {
      speakText(lastAIResponse);
    }
  }, [lastAIResponse]);

  // Animate volume bars during listening
  const startVolumeAnimation = () => {
    volumeTimerRef.current = setInterval(() => {
      setState(s => {
        if (s === 'listening') {
          setVolume(Array.from({ length: 12 }, () => 2 + Math.random() * 28));
        }
        return s;
      });
    }, 80);
  };

  const stopVolumeAnimation = () => {
    clearInterval(volumeTimerRef.current);
    setVolume(Array(12).fill(2));
  };

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    synthRef.current?.cancel(); // stop any TTS
    setError('');
    setTranscript('');

    const recognition = new SR();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setState('listening');
      startVolumeAnimation();
    };

    recognition.onresult = (event) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      setTranscript(final || interim);
    };

    recognition.onend = () => {
      stopVolumeAnimation();
      setState(prev => {
        if (prev === 'listening') {
          // grab the latest transcript
          setTranscript(t => {
            if (t.trim()) {
              if (autoSend) {
                setState('processing');
                setTimeout(() => {
                  onSend(t.trim());
                  setState('idle');
                  setTranscript('');
                }, 400);
              } else {
                onTranscript(t.trim());
                setState('idle');
              }
            } else {
              setState('idle');
            }
            return t;
          });
        }
        return 'idle';
      });
    };

    recognition.onerror = (e) => {
      stopVolumeAnimation();
      setState('idle');
      if (e.error === 'no-speech') setError('No speech detected. Try again.');
      else if (e.error === 'not-allowed') setError('Microphone access denied. Please allow microphone in browser settings.');
      else setError(`Error: ${e.error}`);
    };

    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    stopVolumeAnimation();
  };

  const speakText = (text) => {
    if (!synthRef.current || isMuted) return;
    synthRef.current.cancel();
    // Strip markdown/symbols for cleaner speech
    const clean = text
      .replace(/[🩺💊🚨⚠️✅❌📋🌡️💓🍬❤️🫁🔒✉️👤📊]/gu, '')
      .replace(/\*\*/g, '')
      .replace(/#{1,6}/g, '')
      .slice(0, 600); // limit length

    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = 0.92;
    utter.pitch = 1.05;
    utter.volume = 1;
    // Prefer a good voice
    const voices = synthRef.current.getVoices();
    const preferred = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en'))
      || voices.find(v => v.lang.startsWith('en') && !v.name.includes('compact'))
      || voices[0];
    if (preferred) utter.voice = preferred;

    utter.onstart = () => setState('speaking');
    utter.onend = () => setState('idle');
    utter.onerror = () => setState('idle');
    synthRef.current.speak(utter);
  };

  const toggle = () => {
    if (state === 'listening') stopListening();
    else if (state === 'speaking') { synthRef.current?.cancel(); setState('idle'); }
    else startListening();
  };

  const stateConfig = {
    idle:       { icon: '🎤', label: 'Tap to Speak', bg: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, pulse: false },
    listening:  { icon: '⏹', label: 'Listening…', bg: `linear-gradient(135deg, ${C.pink}, #f43f5e)`, pulse: true },
    processing: { icon: '⏳', label: 'Processing…', bg: `linear-gradient(135deg, #d97706, #f59e0b)`, pulse: false },
    speaking:   { icon: '🔊', label: 'Speaking…', bg: `linear-gradient(135deg, #16a34a, #22c55e)`, pulse: true },
  };
  const cfg = stateConfig[state];

  if (!supported) return (
    <div style={{ padding: '10px 14px', background: C.pinkPale, borderRadius: 10, fontSize: 12, color: C.pink, border: `1px solid ${C.pinkLight}` }}>
      🎤 Voice input not supported in this browser. Try Chrome or Edge.
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Main mic button + waveform */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {/* Mic button */}
        <button onClick={toggle} title={cfg.label} style={{
          width: 48, height: 48, borderRadius: '50%', border: 'none',
          background: cfg.bg, cursor: 'pointer', fontSize: 18,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: state === 'listening' ? `0 0 0 6px rgba(225,29,72,0.2)` : `0 4px 16px rgba(107,33,168,0.3)`,
          animation: cfg.pulse ? 'pulse-ring 1.2s infinite' : 'none',
          transition: 'all .2s', flexShrink: 0
        }}>
          {cfg.icon}
        </button>

        {/* Waveform (listening) or label */}
        {state === 'listening' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, height: 32 }}>
            {volume.map((h, i) => (
              <div key={i} style={{
                width: 3, height: `${Math.max(3, h * 0.8)}px`, borderRadius: 2,
                background: C.pink, transition: 'height 0.1s ease',
                opacity: 0.7 + (i / volume.length) * 0.3
              }} />
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 12, color: C.greyDark }}>{cfg.label}</div>
        )}

        {/* Mute TTS button */}
        <button onClick={() => { setIsMuted(m => !m); synthRef.current?.cancel(); }} title={isMuted ? 'Unmute AI voice' : 'Mute AI voice'} style={{
          width: 30, height: 30, borderRadius: '50%', border: `1.5px solid ${C.greyMid}`,
          background: isMuted ? C.pinkPale : C.purplePale, cursor: 'pointer', fontSize: 14,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>{isMuted ? '🔇' : '🔊'}</button>
      </div>

      {/* Transcript bubble */}
      {transcript && (
        <div style={{
          background: C.purplePale, borderRadius: 10, padding: '8px 12px',
          fontSize: 13, color: C.dark, border: `1px solid rgba(107,33,168,0.2)`,
          fontStyle: 'italic'
        }}>
          "{transcript}"
        </div>
      )}

      {/* Auto-send toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div onClick={() => setAutoSend(a => !a)} style={{
          width: 32, height: 18, borderRadius: 9,
          background: autoSend ? C.purple : C.greyMid,
          position: 'relative', cursor: 'pointer', transition: 'background .2s'
        }}>
          <div style={{
            position: 'absolute', top: 2, left: autoSend ? 14 : 2,
            width: 14, height: 14, borderRadius: '50%', background: '#fff',
            transition: 'left .2s'
          }} />
        </div>
        <span style={{ fontSize: 11, color: C.greyDark }}>Auto-send after speaking</span>
      </div>

      {error && <div style={{ fontSize: 11, color: C.pink, background: C.pinkPale, padding: '6px 10px', borderRadius: 8 }}>{error}</div>}

      <style>{`
        @keyframes pulse-ring {
          0%   { box-shadow: 0 0 0 0 rgba(225,29,72,0.35); }
          70%  { box-shadow: 0 0 0 10px rgba(225,29,72,0); }
          100% { box-shadow: 0 0 0 0 rgba(225,29,72,0); }
        }
      `}</style>
    </div>
  );
}
