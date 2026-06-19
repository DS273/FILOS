import React from "react";
import { AlertCircle, Zap, Shield, HelpCircle, Flame, Siren } from "lucide-react";

interface SimulatorControlsProps {
  onSimulateSound: (type: string, confidence: number) => void;
  onSimulateVocalInput: (text: string) => void;
  stateText: string;
}

export default function SimulatorControls({
  onSimulateSound,
  onSimulateVocalInput,
  stateText,
}: SimulatorControlsProps) {
  const soundSpikes = [
    { label: "💥 Simulated fall Impact", event: "fall_impact", conf: 0.89, desc: "Triggers SOS Countdown" },
    { label: "😱 Shouting or Scream", event: "scream_or_shout", conf: 0.92, desc: "Triggers SOS Countdown" },
    { label: "🔔 Smoke Alarm Buzzer", event: "smoke_alarm_beep", conf: 0.95, desc: "Triggers SOS Countdown" },
    { label: "🥛 Glass Breaking Sound", event: "glass_breaking", conf: 0.84, desc: "Logged as ambient warning" },
    { label: "🚪 Loud door Thud / Knock", event: "loud_thud", conf: 0.76, desc: "Logged as caution" },
  ];

  const speechTriggers = [
    { label: "Ask about medications", text: "Did I take my Metformin pill, FILOS?" },
    { label: "Report chest pain / distress", text: "FILOS, my chest hurts very badly and I feel dizzy!" },
    { label: "Ask for a story", text: "Tell me a warm story about old times in Singapore!" },
    { label: "Friendly Greeting", text: "Good morning lah, FILOS." },
    { label: "Confirm taking pills", text: "I took my pills done lah." },
  ];

  return (
    <div id="sim-controls-panel" className="bg-white/[0.03] border border-white/10 backdrop-blur-md rounded-3xl p-6 space-y-5">
      <div className="flex items-center gap-2 border-b border-white/5 pb-3">
        <Zap className="text-cyan-400 animate-pulse" size={18} />
        <div>
          <h4 className="text-sm font-display font-light text-white uppercase tracking-[0.15em]">
            Care Sandbox testing incubator
          </h4>
          <p className="text-[10px] uppercase tracking-wider text-slate-500 font-mono">
            Inject mock sound parameters or speaking commands to trigger state flags in real-time.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* Sound Spikes simulator */}
        <div className="space-y-3">
          <span className="text-slate-400 uppercase tracking-widest font-mono text-[10px] flex items-center gap-1.5">
            <Siren size={12} className="text-red-400" />
            1. Inject Ambient Micro Sound Peaks
          </span>
          <div className="grid grid-cols-1 gap-2">
            {soundSpikes.map((s, index) => (
              <button
                id={`btn-sim-sound-${index}`}
                key={s.event}
                onClick={() => onSimulateSound(s.event, s.conf)}
                className="w-full text-left bg-black/40 hover:bg-white/5 text-slate-300 border border-white/5 hover:border-white/10 p-2.5 rounded-xl transition-all flex justify-between items-center"
              >
                <div>
                  <p className="font-medium text-slate-200">{s.label}</p>
                  <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">{s.desc}</p>
                </div>
                <span className="bg-cyan-500/10 text-cyan-400 text-[10px] px-2.5 py-0.5 rounded-full font-mono border border-cyan-500/20">
                  {(s.conf * 100)}%
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Client Vocal Utterance injector */}
        <div className="space-y-3">
          <span className="text-slate-400 uppercase tracking-widest font-mono text-[10px] flex items-center gap-1.5">
            <HelpCircle size={12} className="text-indigo-400" />
            2. Inject Quick Spoken Commands
          </span>
          <div className="grid grid-cols-1 gap-2">
            {speechTriggers.map((t, index) => (
              <button
                id={`btn-sim-speech-${index}`}
                key={t.text}
                onClick={() => onSimulateVocalInput(t.text)}
                className="w-full text-left bg-black/40 hover:bg-white/5 text-slate-300 border border-white/5 hover:border-white/10 p-2.5 rounded-xl transition-all flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-slate-200">{t.label}</p>
                  <p className="text-[10px] text-slate-500 truncate max-w-xs font-mono">"{t.text}"</p>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">→ Go</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#020205]/60 p-3 rounded-xl border border-white/5 flex items-center justify-between text-[10px] text-slate-500 uppercase font-mono tracking-wider">
        <span className="flex items-center gap-1.5">
          <Shield className="text-cyan-400" size={11} />
          Testing Mode: Active Simulator
        </span>
        <span>System State: {stateText}</span>
      </div>
    </div>
  );
}
