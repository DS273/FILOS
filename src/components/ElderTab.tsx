import React, { useState, useEffect, useRef } from "react";
import { Mic, Phone, Flame, HeartPulse, RefreshCw, Volume2, X, AlertTriangle } from "lucide-react";
import { Medication, Contact } from "../types";

// Dynamic Audio Beep generator in client browser!
function playWarningBeep() {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(650, audioCtx.currentTime); // Alarm-like pitch
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15); // Short warning burst
  } catch (e) {
    console.error("Audio Context beep error:", e);
  }
}

interface ElderTabProps {
  seniorName: string;
  appState: "STANDBY" | "LISTENING" | "THINKING" | "SPEAKING";
  lastResponse: string;
  lastHeard: string;
  medications: Medication[];
  familyContacts: Contact[];
  isSosActive: boolean;
  sosCountdown: number;
  sosTrigger: string;
  onStateChange: (newState: any) => void;
  triggerVoiceInteractions: (manualText?: string) => void;
  triggerSosAlert: (triggerName: string) => void;
  markMedsTaken: (name: string) => void;
}

export default function ElderTab({
  seniorName,
  appState,
  lastResponse,
  lastHeard,
  medications,
  familyContacts,
  isSosActive,
  sosCountdown,
  sosTrigger,
  onStateChange,
  triggerVoiceInteractions,
  triggerSosAlert,
  markMedsTaken,
}: ElderTabProps) {
  const [showMedsModal, setShowMedsModal] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Animate the Sound Waveform on Canvas exactly as requested
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let timeStep = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barCount = 36;
      const barWidth = canvas.width / barCount;
      const rmsAmplify = appState === "LISTENING" ? 1.6 : appState === "SPEAKING" ? 1.4 : 0.4;

      const waveGradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
      waveGradient.addColorStop(0, "#06b6d4"); // Neon cyan
      waveGradient.addColorStop(0.5, "#6366f1"); // Indigo
      waveGradient.addColorStop(1, "#06b6d4"); // Neon cyan
      ctx.fillStyle = waveGradient;
      for (let i = 0; i < barCount; i++) {
        // Compute procedural height based on sine wave logic mimicking room noise
        const phase = i * 0.15 + timeStep;
        let h = Math.abs(Math.sin(phase) * Math.cos(phase * 0.5) * 35 * rmsAmplify);
        h = Math.max(4, h); // minimum baseline size

        const x = i * barWidth + 3;
        const y = canvas.height / 2 - h / 2;
        ctx.fillRect(x, y, barWidth - 6, h);
      }
      timeStep += 0.08;
      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [appState]);

  // Audio Beeper Alarm Trigger during Crimson countdown
  useEffect(() => {
    if (isSosActive && sosCountdown > 0) {
      playWarningBeep();
    }
  }, [isSosActive, sosCountdown]);

  const handleSpeakText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    triggerVoiceInteractions(typedInput.trim());
    setTypedInput("");
  };

  const speakRetroSong = () => {
    const songTrigger = "Playing your retro classics Uncle! Row row row your boat lah!";
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(songTrigger));
    }
    alert("🎵 Playing Classic: 'Di Tanjong Katong' / 'Singapore Retro Live Classics'");
  };

  return (
    <div id="elder-tab-container" className="flex-1 bg-white/[0.03] border border-white/10 backdrop-blur-md min-h-[600px] flex flex-col justify-between rounded-3xl shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] overflow-hidden relative text-slate-300">
      {/* FULL SCREEN SOS OVERLAY */}
      {isSosActive && (
        <div id="sos-overlay" className="absolute inset-0 z-50 bg-[#210502]/95 backdrop-blur-md flex flex-col items-center justify-center text-white p-8">
          <div className="max-w-2xl text-center space-y-8 animate-pulse">
            <h1 className="text-5xl md:text-6xl font-display font-light tracking-[0.1em] flex items-center justify-center gap-4 text-red-400">
              <AlertTriangle className="h-16 w-16 text-yellow-500 animate-spin" />
              EMERGENCY ALERT ACTIVE
            </h1>
            
            <p className="text-2xl md:text-3xl font-sans text-stone-300">
              Trigger Event Source: <strong className="text-yellow-500 underline font-mono">{sosTrigger.toUpperCase()}</strong>
            </p>

            <div className="space-y-4">
              <p className="text-3xl text-zinc-300 uppercase tracking-widest">
                Calling Family and Dispatch in:
              </p>
              <div className="text-8xl md:text-9xl font-display font-light text-red-500 tracking-wider">
                {sosCountdown}
              </div>
              <p className="text-2xl text-zinc-400 uppercase tracking-widest">seconds</p>
            </div>

            <button
              id="btn-cancel-sos"
              onClick={() => onStateChange({ isSosActive: false })}
              className="w-full max-w-lg bg-emerald-600 hover:bg-emerald-500 font-sans text-2xl font-semibold py-6 px-12 rounded-2xl shadow-[0_0_30px_rgba(16,185,129,0.3)] transition-all border border-white/20 active:scale-95"
            >
              ✓ I AM OKAY — CANCEL SOS
            </button>

            <div className="space-y-2 pt-6">
              <p className="text-stone-400 text-sm uppercase tracking-wider">Family Contacts Notified:</p>
              <div className="flex justify-center gap-4 flex-wrap">
                {familyContacts.map((c) => (
                  <span key={c.name} className="bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-xs font-mono tracking-wider">
                    {c.name} ({c.number})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MEDICATION LIST MODAL OVERLAY */}
      {showMedsModal && (
        <div id="meds-modal" className="absolute inset-0 z-40 bg-black/80 backdrop-blur-md flex items-center justify-center p-6">
          <div className="bg-[#09090f]/95 border border-white/10 rounded-3xl w-full max-w-xl p-8 text-slate-200 shadow-[0_0_50px_rgba(0,0,0,0.8)] relative">
            <button
              id="btn-close-meds"
              onClick={() => setShowMedsModal(false)}
              className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/5 text-slate-450 text-slate-400 transition-colors"
            >
              <X size={24} />
            </button>

            <h3 className="text-3xl font-display font-light text-cyan-400 mb-2 uppercase tracking-wide">
              Time for your medicine!
            </h3>
            <p className="text-slate-400 text-lg mb-6 tracking-wide">
              Take care, {seniorName} lah:
            </p>

            <div className="space-y-4 mb-8">
              {medications.map((med) => (
                <div key={med.name} className="flex items-center justify-between p-4 bg-white/[0.03] rounded-2xl border border-white/5">
                  <span className="text-xl font-medium text-slate-200">
                    {med.name} <span className="text-sm font-mono text-slate-500">({med.time})</span>
                  </span>
                  
                  <button
                    id={`btn-take-${med.name.replace(/\s+/g, '-').toLowerCase()}`}
                    onClick={() => markMedsTaken(med.name)}
                    disabled={med.taken}
                    className={`text-sm font-bold px-5 py-2.5 rounded-xl uppercase tracking-wider transition-all ${
                      med.taken
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
                        : "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white hover:from-cyan-400 hover:to-indigo-500 cursor-hand"
                    }`}
                  >
                    {med.taken ? "Completed ✓" : "I took this"}
                  </button>
                </div>
              ))}
            </div>

            <button
              id="btn-submit-meds-check"
              onClick={() => {
                setShowMedsModal(false);
                // Simulate speaking appreciation
                if (typeof window !== "undefined" && window.speechSynthesis) {
                  window.speechSynthesis.speak(new SpeechSynthesisUtterance("Good job Uncle! Your medications have been logged perfectly in our care journal lah!"));
                }
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xl font-semibold py-5 rounded-2xl transition-all shadow-md active:scale-95 border border-white/10"
            >
              ✓ COMPLETED CHECKLIST
            </button>
          </div>
        </div>
      )}

      {/* Primary Body Canvas container */}
      <div className="p-8 space-y-6 flex-1 flex flex-col justify-between">
        
        {/* Header Section */}
        <div className="flex justify-between items-center pb-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <span className="text-xl font-light tracking-[0.25em] uppercase text-slate-200">
              ● NEURAL WATCH
            </span>
            <span className="text-slate-500 font-sans text-sm tracking-widest uppercase ml-2 select-none">| {seniorName} is Home</span>
          </div>

          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            ACTIVE SYNC
          </span>
        </div>

        {/* Central Speech Card Prompt */}
        <div id="speech-prompt-card" className="bg-[#020205]/40 border border-white/10 rounded-3xl p-8 flex-1 flex flex-col justify-center items-center text-center relative overflow-hidden my-4 min-h-[260px] backdrop-blur-sm">
          {/* Subtle orb glow background */}
          <div className="absolute w-44 h-44 bg-gradient-to-tr from-cyan-500/10 to-indigo-500/10 rounded-full blur-2xl animate-pulse"></div>

          {appState === "STANDBY" && (
            <div className="space-y-4 relative z-10">
              <button 
                id="btn-trigger-stt"
                onClick={() => triggerVoiceInteractions()}
                className="hover:scale-105 transition-transform"
              >
                <h2 className="text-3xl md:text-4xl font-display font-light tracking-[0.15em] text-white">
                  TAP CARD OR SAY "FILOS"
                </h2>
              </button>
              <div className="text-slate-400 text-xl max-w-xl mx-auto italic leading-normal px-4">
                {lastResponse ? `"${lastResponse}"` : "(Watching and listening for voice commands 24/7)"}
              </div>
            </div>
          )}

          {appState === "LISTENING" && (
            <div className="space-y-4 relative z-10">
              <div className="h-14 w-14 bg-cyan-500/10 border border-cyan-500/25 rounded-full flex items-center justify-center mx-auto text-cyan-400 animate-bounce">
                <Mic size={24} />
              </div>
              <h2 className="text-3xl md:text-4xl font-display font-light tracking-[0.15em] text-cyan-400">
                LISTENING...
              </h2>
              <p className="text-slate-500 text-lg uppercase tracking-wider">
                "Go ahead, talk to me. I am monitoring..."
              </p>
            </div>
          )}

          {appState === "THINKING" && (
            <div className="space-y-4 relative z-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-400 mx-auto" />
              <h2 className="text-3xl md:text-4xl font-display font-light tracking-[0.15em] text-indigo-400">
                PROCESSING...
              </h2>
              <p className="text-slate-500 text-lg uppercase tracking-wider">
                Consulting diagnostic pipeline...
              </p>
            </div>
          )}

          {appState === "SPEAKING" && (
            <div className="space-y-4 relative z-10">
              <div className="h-14 w-14 bg-emerald-500/10 border border-emerald-500/25 rounded-full flex items-center justify-center mx-auto text-emerald-400 animate-pulse">
                <Volume2 size={24} />
              </div>
              <h2 className="text-3xl md:text-4xl font-display font-light tracking-[0.15em] text-emerald-400">
                FILOS SPEAKER
              </h2>
              <p className="text-slate-200 text-xl md:text-2xl max-w-2xl font-sans font-light px-4 leading-relaxed">
                {lastResponse}
              </p>
            </div>
          )}
        </div>

        {/* Real-time Waveform Canvas */}
        <div className="space-y-2">
          <div className="flex justify-between text-slate-500 text-xs uppercase tracking-widest font-mono">
            <span>● Dynamic Environment Audio</span>
            <span>Energy Baseline: {appState === "STANDBY" ? "Ambient" : "Voice Signals Active"}</span>
          </div>
          <canvas
            id="audio-wave-canvas"
            ref={canvasRef}
            width={800}
            height={60}
            className="w-full bg-[#030308]/60 rounded-2xl border border-white/5 h-[60px]"
          />
        </div>

        {/* Tactile Grid Operations */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <button
            id="btn-dashboard-meds"
            onClick={() => setShowMedsModal(true)}
            className="bg-white/[0.03] border border-white/10 hover:bg-white/[0.08] text-cyan-400 font-sans text-xl py-6 rounded-2xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 cursor-pointer uppercase tracking-widest font-light"
          >
            💊 MEDICINES
          </button>
          
          <button
            id="btn-dashboard-call"
            onClick={() => {
              if (typeof window !== "undefined" && window.speechSynthesis) {
                window.speechSynthesis.speak(new SpeechSynthesisUtterance("I will establish calling lines for Son Raj and Daughter Priya via Whatsapp dialers immediately Uncle! Stay put lah!"));
              }
              alert(`Calling Family contacts:\n${familyContacts.map(c => `- ${c.name} (${c.number})`).join('\n')}`);
            }}
            className="bg-white/[0.03] border border-white/10 hover:bg-white/[0.08] text-emerald-400 font-sans text-xl py-6 rounded-2xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 cursor-pointer uppercase tracking-widest font-light"
          >
            📞 CALL FAMILY
          </button>

          <button
            id="btn-dashboard-sos"
            onClick={() => triggerSosAlert("Manual button trigger")}
            className="bg-red-500/10 border border-red-500/25 hover:bg-red-500/20 text-red-500 font-sans text-xl py-6 rounded-2xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 cursor-pointer uppercase tracking-widest font-light"
          >
            🆘 SOS NOW
          </button>

          <button
            id="btn-dashboard-music"
            onClick={speakRetroSong}
            className="bg-white/[0.03] border border-white/10 hover:bg-white/[0.08] text-amber-400 font-sans text-xl py-6 rounded-2xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 cursor-pointer uppercase tracking-widest font-light"
          >
            🎵 PLAY CLASSIC
          </button>
        </div>

        {/* Easy Keyboard Keyboard Fallback */}
        <form onSubmit={handleSpeakText} className="flex gap-2 pt-2">
          <input
            id="manual-dialogue-input"
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Type your message here for vocal neural response..."
            className="flex-1 bg-white/[0.03] border border-white/10 px-4 py-3.5 text-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-cyan-500 text-base font-sans placeholder-slate-600"
          />
          <button
            id="manual-dialogue-submit"
            type="submit"
            className="bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-medium tracking-wide uppercase px-6 py-3.5 rounded-xl hover:from-cyan-400 hover:to-indigo-500 transition-colors text-sm"
          >
            Transmit
          </button>
        </form>

      </div>
    </div>
  );
}
