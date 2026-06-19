import React, { useState } from "react";
import { User, Activity, AlertOctagon, Heart, Settings, ShieldAlert, Award, RefreshCw } from "lucide-react";
import { Medication, Contact, AlertLog } from "../types";

interface FamilyTabProps {
  seniorName: string;
  medications: Medication[];
  alertHistory: AlertLog[];
  familyContacts: Contact[];
  steps: number;
  heartRateAvg: number;
  bp: string;
  onUpdateConfig: (newConfig: any) => void;
  triggerSyncVitals: () => void;
  triggerCalibration: () => void;
}

export default function FamilyTab({
  seniorName,
  medications,
  alertHistory,
  familyContacts,
  steps,
  heartRateAvg,
  bp,
  onUpdateConfig,
  triggerSyncVitals,
  triggerCalibration,
}: FamilyTabProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [newName, setNewName] = useState(seniorName);
  const [contactsString, setContactsString] = useState(
    familyContacts.map((c) => `${c.name}:${c.number}`).join(", ")
  );

  // SVG-based Mock 7-day mood activity trend report
  const moodTrendData = [
    { day: "Mon", score: 80, color: "#2ECC71", mood: "Happy" },
    { day: "Tue", score: 90, color: "#2ECC71", mood: "Great" },
    { day: "Wed", score: 60, color: "#3498DB", mood: "Tired" },
    { day: "Thu", score: 85, color: "#2ECC71", mood: "Good" },
    { day: "Fri", score: 75, color: "#2ECC71", mood: "Okay" },
    { day: "Sat", score: 40, color: "#E74C3C", mood: "Pain" },
    { day: "Sun", score: 70, color: "#3498DB", mood: "Tired" },
  ];

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedContacts = contactsString.split(",").map((item) => {
      const [name, num] = item.split(":");
      return { name: (name || "").trim(), number: (num || "").trim() };
    });

    onUpdateConfig({
      seniorName: newName,
      familyContacts: formattedContacts,
    });
    setShowSettings(false);
  };

  return (
    <div id="family-tab-container" className="flex-1 bg-white/[0.03] border border-white/10 text-slate-200 p-6 space-y-6 rounded-3xl backdrop-blur-md relative">
      
      {/* Settings Modal Dialog Overlay */}
      {showSettings && (
        <div id="settings-dlg" className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6">
          <form
            onSubmit={handleSaveSettings}
            className="bg-[#09090f]/95 border border-white/10 rounded-3xl w-full max-w-lg p-8 space-y-6 shadow-[0_0_50px_rgba(0,0,0,0.8)]"
          >
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <h3 className="text-xl font-display font-light text-cyan-400 flex items-center gap-2 uppercase tracking-wide">
                <Settings className="animate-spin text-cyan-400" size={20} />
                CONFIGURATION MATRIX
              </h3>
              <button
                type="button"
                id="btn-close-settings"
                onClick={() => setShowSettings(false)}
                className="text-slate-500 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-slate-400 text-xs font-mono uppercase tracking-wider mb-1.5">
                  Senior Name:
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 px-4 py-3 rounded-xl focus:outline-none focus:ring-1 focus:ring-cyan-500 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-mono uppercase tracking-wider mb-1.5">
                  Family Emergency Contacts (Form: Name:Number, separated by comma):
                </label>
                <textarea
                  value={contactsString}
                  onChange={(e) => setContactsString(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 px-4 py-3 rounded-xl focus:outline-none focus:ring-1 focus:ring-cyan-500 text-sm h-24 font-mono leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-mono uppercase tracking-wider mb-1.5">
                  Ambient Fall Trigger Threshold:
                </label>
                <p className="text-[10px] text-slate-500 mb-2">
                  Increasing this reduces false warning alarms in high ambient noise rooms.
                </p>
                <div className="flex items-center gap-4 text-xs font-mono">
                  <span className="text-slate-500">Sensitive</span>
                  <input
                    type="range"
                    min="50"
                    max="95"
                    defaultValue="75"
                    className="flex-1 accent-cyan-400 h-1 bg-white/10 rounded"
                  />
                  <span className="text-slate-300">Resistant</span>
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t border-white/5">
              <button
                type="button"
                id="btn-settings-cancel"
                onClick={() => setShowSettings(false)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 font-medium py-3 rounded-xl text-xs uppercase tracking-wider border border-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="btn-settings-save"
                className="flex-1 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-medium py-3 rounded-xl text-xs uppercase tracking-wider"
              >
                Apply Link Parameters
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Header Info */}
      <div className="flex justify-between items-center pb-4 border-b border-white/5">
        <div>
          <h2 className="text-xl font-display font-light text-white uppercase tracking-[0.2em]">
            COGNITIVE SAFETY CONSOLE
          </h2>
          <p className="text-slate-500 text-[10px] uppercase tracking-widest mt-1">
            Real-time biometric data feed from FILOS room nodes
          </p>
        </div>

        <button
          id="btn-trigger-settings"
          onClick={() => setShowSettings(true)}
          className="bg-white/5 border border-white/10 hover:bg-white/10 text-white font-medium p-3 px-5 rounded-xl text-xs font-mono uppercase tracking-wider transition-colors flex items-center gap-2"
        >
          <Settings size={14} className="text-cyan-400" />
          Config Matrix
        </button>
      </div>

      {/* 3-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* LEFTSIDE COLUMN: STATUS & ANNOTATED WEEKLY MOOD CANVAS */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-400 font-semibold border-b border-white/5 pb-2">
              ● BIOMETRIC MATRIX
            </h3>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-sans text-base font-light tracking-wide text-slate-100">
                  {seniorName} Status: <span className="text-emerald-400 uppercase font-mono font-medium">SAFE</span>
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-mono">
                ROOM MIC SENSORS: ONLINE / 24DB DB
              </p>
            </div>

            <div className="bg-[#020205]/40 border border-white/5 p-4 rounded-xl space-y-1">
              <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Last spoken vocal text:</span>
              <p className="text-sm italic font-sans text-slate-300">
                "Standby - waiting for voice command..."
              </p>
            </div>

            {/* SVG Mood Graph Chart */}
            <div className="space-y-3">
              <span className="text-[10px] uppercase tracking-widest text-[#FF6B47] font-mono block font-display">
                7-Day Health Mood Index
              </span>
              
              <div className="bg-[#020205]/40 border border-white/5 p-3 rounded-2xl">
                <svg viewBox="0 0 280 120" className="w-full h-28">
                  {moodTrendData.map((d, index) => {
                    const spacing = 280 / 7;
                    const x = index * spacing + 10;
                    const height = (d.score / 100) * 80;
                    const y = 90 - height;
                    const isHappy = d.mood === "Happy" || d.mood === "Great" || d.mood === "Good";
                    const isMellow = d.mood === "Tired" || d.mood === "Okay";
                    const barColor = isHappy ? "#06b6d4" : isMellow ? "#6366f1" : "#ef4444";
                    return (
                      <g key={d.day}>
                        {/* Bar */}
                        <rect
                          x={x}
                          y={y}
                          width={14}
                          height={height}
                          fill={barColor}
                          rx={3}
                          opacity={0.8}
                        />
                        {/* Score Text */}
                        <text
                          x={x + 7}
                          y={y - 4}
                          fill="#94a3b8"
                          fontSize="7"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          {d.mood.toUpperCase()}
                        </text>
                        {/* Axis tag */}
                        <text
                          x={x + 7}
                          y={106}
                          fill="#64748b"
                          fontSize="9"
                          fontFamily="monospace"
                          textAnchor="middle"
                          fontWeight="bold"
                        >
                          {d.day.toUpperCase()}
                        </text>
                      </g>
                    );
                  })}
                  {/* Bottom Floor line */}
                  <line x1="5" y1="94" x2="275" y2="94" stroke="#334155" strokeWidth="1" />
                </svg>
              </div>
            </div>
          </div>

          <button
            id="btn-calibrate-mic"
            onClick={triggerCalibration}
            className="w-full bg-white/5 hover:bg-white/10 text-white text-[10px] font-mono py-3.5 rounded-xl uppercase tracking-widest border border-white/5 mt-4"
          >
            Calibrate MIC Sensitivity
          </button>
        </div>

        {/* CENTER COLUMN: ACTIVE MEDICATIONS & VITAL DEVICE COUPLERS */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-400 font-semibold border-b border-white/5 pb-2">
              💊 MEDICATIONS REGISTER
            </h3>

            <div className="space-y-3.5 max-h-[170px] overflow-y-auto pr-1">
              {medications.map((med) => (
                <div key={med.name} className="flex justify-between items-center text-sm border-b border-white/5 pb-2.5">
                  <div className="space-y-0.5">
                    <p className="font-light text-slate-200">{med.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">Dose time: {med.time}</p>
                  </div>
                  <span
                    className={`text-[9px] uppercase tracking-wider px-2.5 py-1 rounded-full font-bold font-mono ${
                      med.taken
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : "bg-amber-500/10 text-amber-500 border border-amber-500/25 animate-pulse"
                    }`}
                  >
                    {med.taken ? "✓ Taken" : "⏳ Missed / Pending"}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-4 pt-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#FF6B47] block font-display">
                📉 Wearable Diagnostics
              </span>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#020205]/40 border border-white/5 p-4 rounded-xl text-center">
                  <span className="text-[9px] text-slate-500 uppercase block font-mono">Daily Steps</span>
                  <span className="text-xl font-display font-light text-cyan-400">{steps.toLocaleString()}</span>
                </div>
                <div className="bg-[#020205]/40 border border-white/5 p-4 rounded-xl text-center">
                  <span className="text-[9px] text-slate-500 uppercase block font-mono">Heart Rate</span>
                  <span className="text-xl font-display font-light text-cyan-400">{heartRateAvg} bpm</span>
                </div>
              </div>
              <div className="bg-[#020205]/60 px-4 py-2.5 rounded-xl text-[10px] font-mono text-center border border-white/5">
                BP Average: <strong className="text-slate-300 font-normal">{bp}</strong>
              </div>
            </div>
          </div>

          <button
            id="btn-force-wearable-sync"
            onClick={triggerSyncVitals}
            className="w-full bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-450 hover:to-indigo-550 text-white text-[10px] font-mono py-3.5 rounded-xl uppercase tracking-widest mt-4 flex items-center justify-center gap-2"
          >
            <RefreshCw size={11} className="animate-spin" />
            Vitals Synchronizer
          </button>
        </div>

        {/* RIGHTSIDE COLUMN: CARE RECENT LOGS & DIRECT CARDS */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#FF6B47] font-semibold border-b border-white/5 pb-2">
              🚨 Incident Logs
            </h3>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {alertHistory.length === 0 ? (
                <p className="text-slate-500 text-xs italic py-4 text-center">
                  No notifications recorded today. Room is quiet.
                </p>
              ) : (
                alertHistory.slice(0, 5).map((log, i) => {
                  const isSos = log.type === "SOS";
                  return (
                    <div
                      key={i}
                      className={`text-xs p-3.5 rounded-xl border flex flex-col gap-1 transition-all ${
                        isSos
                          ? "bg-red-500/10 border-red-500/20 text-red-200 shadow-[0_0_15px_rgba(239,68,68,0.15)]"
                          : "bg-white/[0.02] border-white/5 text-slate-200"
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className={`font-mono text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                          isSos ? "bg-red-500/20 text-red-400" : "bg-cyan-500/20 text-cyan-400"
                        }`}>
                          {log.type.toUpperCase()}
                        </span>
                        <span className="text-slate-500 font-mono text-[9px]">
                          {log.timestamp.includes("T") ? log.timestamp.split("T")[1].slice(0, 5) : log.timestamp}
                        </span>
                      </div>
                      
                      <p className="font-semibold text-slate-100 uppercase tracking-wide">
                        {log.event.replace(/_/g, " ")}
                      </p>

                      {log.confidence > 0 && (
                        <span className="text-[9px] text-slate-500 font-mono">
                          Confidence: {(log.confidence * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-[#020205]/40 p-4 border border-white/5 rounded-xl mt-4">
            <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold font-mono mb-2">
              Socio-Guard WhatsApp Dispatchees:
            </span>
            <div className="flex justify-between text-xs text-stone-200 gap-2 font-mono">
              {familyContacts.map((c) => (
                <div key={c.name} className="flex-1 bg-black/40 p-2 rounded-lg border border-white/5 text-center">
                  <p className="font-sans font-medium text-slate-300 text-[11px] truncate">{c.name}</p>
                  <p className="text-[9px] text-slate-500 truncate">{c.number}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
