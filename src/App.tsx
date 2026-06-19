import React, { useState, useEffect, useRef } from "react";
import { Coffee, Shield, Phone, FileCode, Users, HeartHandshake } from "lucide-react";
import { Medication, Contact, AlertLog, FilosState } from "./types";

import ElderTab from "./components/ElderTab";
import FamilyTab from "./components/FamilyTab";
import SourceCodeExplorer from "./components/SourceCodeExplorer";
import SimulatorControls from "./components/SimulatorControls";

// Text to speech vocal output generator
function vocalizeSpeak(text: string) {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel(); // Clear queued statements first
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95; // Friendly, paced speed
    window.speechSynthesis.speak(utterance);
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"elder" | "family" | "source">("elder");

  // Shared application state matching system specifications
  const [seniorName, setSeniorName] = useState("Aunty Meena");
  const [appState, setAppState] = useState<"STANDBY" | "LISTENING" | "THINKING" | "SPEAKING">("STANDBY");
  const [lastResponse, setLastResponse] = useState("");
  const [lastHeard, setLastHeard] = useState("");
  
  const [medications, setMedications] = useState<Medication[]>([
    { time: "08:00", name: "Metformin 500mg", taken: false },
    { time: "13:00", name: "Amlodipine 5mg", taken: false },
    { time: "20:00", name: "Aspirin 100mg", taken: false },
  ]);

  const [familyContacts, setFamilyContacts] = useState<Contact[]>([
    { name: "Son - Raj", number: "+65 9123 4567" },
    { name: "Daughter - Priya", number: "+65 9876 5432" },
  ]);

  const [alertHistory, setAlertHistory] = useState<AlertLog[]>([
    {
      type: "wellness",
      event: "FILOS boot complete. Room mic diagnostic ready.",
      confidence: 1.0,
      timestamp: new Date().toISOString(),
    },
  ]);

  const [isSosActive, setIsSosActive] = useState(false);
  const [sosCountdown, setSosCountdown] = useState(30);
  const [sosTrigger, setSosTrigger] = useState("");

  // Health Wearable coupling metrics
  const [steps, setSteps] = useState(3142);
  const [heartRateAvg, setHeartRateAvg] = useState(72);
  const [bp, setBp] = useState("120/80 mmHg");

  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Countdown timer trigger when SOS screen is active
  useEffect(() => {
    if (isSosActive) {
      setSosCountdown(30);
      countdownIntervalRef.current = setInterval(() => {
        setSosCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current!);
            handleEscalateSos();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    }

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [isSosActive]);

  const handleEscalateSos = () => {
    setIsSosActive(false);
    const escalationLog: AlertLog = {
      type: "SOS",
      event: `SOS SENT to Raj & Priya (Trigger: ${sosTrigger.toUpperCase()})`,
      confidence: 1.0,
      timestamp: new Date().toISOString(),
    };
    setAlertHistory((prev) => [escalationLog, ...prev]);
    vocalizeSpeak("SOS Care alert dispatched via WhatsApp emergency servers. Help is on the way lah!");
    alert("🆘 [EMERGENCY SENT] WhatsApp escalation logs fired to all family contacts!");
  };

  // Sound spike injection simulation trigger from control center
  const simulateSoundSpike = (eventType: string, confidence: number) => {
    const isCritical = ["fall_impact", "scream_or_shout", "smoke_alarm_beep"].includes(eventType);
    
    const newLog: AlertLog = {
      type: isCritical ? "SOS" : "ambient",
      event: `Ambient Spike: ${eventType.replace(/_/g, " ")}`,
      confidence: confidence,
      timestamp: new Date().toISOString(),
    };
    setAlertHistory((prev) => [newLog, ...prev]);

    if (isCritical) {
      setSosTrigger(eventType);
      setIsSosActive(true);
      setSosCountdown(30);
      vocalizeSpeak(`Possible dynamic ${eventType.replace(/_/g, " ")} parsed lah! Please press the cancel button if you are safe.`);
    } else {
      vocalizeSpeak(`Notice: Sound spike detected. Room monitors logged ${eventType.replace(/_/g, " ")}.`);
    }
  };

  // Vocal STT simulation and dialogue processing with Gemini API
  const handleDialogueChat = async (userInput: string) => {
    if (!userInput.trim()) return;
    setLastHeard(userInput);
    setAppState("THINKING");

    // Gather history context for Gemini conversation thread
    const messageHistory = [
      { role: "user", content: userInput }
    ];

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          prompt: userInput,
          history: messageHistory,
          seniorName
        }),
      });

      const data = await response.json();
      
      setAppState("SPEAKING");
      setLastResponse(data.response);
      vocalizeSpeak(data.response);

      // Handle critical intents and markings on the browser
      if (data.intent === "emergency" || data.urgency === "emergency") {
        setTimeout(() => {
          simulateSoundSpike("vocal_emergency_distress", 1.0);
        }, 3000);
      }

      if (data.intent === "medication") {
        // Evaluate words to log medication status
        const lowercaseInput = userInput.toLowerCase();
        if (lowercaseInput.includes("took") || lowercaseInput.includes("had") || lowercaseInput.includes("done")) {
          // Identify matching medications and check them
          setMedications((prev) =>
            prev.map((med) => {
              if (lowercaseInput.includes(med.name.split(" ")[0].toLowerCase())) {
                return { ...med, taken: true };
              }
              return med;
            })
          );
        }
      }

      // Record wellness mood update log
      if (data.intent === "wellness" || data.mood_detected) {
        const moodEntry: AlertLog = {
          type: "wellness",
          event: `Wellness check-in: Mood identified as ${data.mood_detected || "neutral"}`,
          confidence: 0.85,
          timestamp: new Date().toISOString(),
        };
        setAlertHistory((prev) => [moodEntry, ...prev]);
      }

      // Complete spoken state transition after vocalization timeframe
      setTimeout(() => {
        setAppState("STANDBY");
      }, data.response.length * 60 + 2000);

    } catch (e) {
      setAppState("STANDBY");
      setLastResponse("Alamak, connection lost lah! Please speak again.");
      vocalizeSpeak("Connection lost. Please try again.");
    }
  };

  // Standard Voice listening controller (simulating offline STT trigger)
  const triggerVoiceListenState = (manualStatement?: string) => {
    if (manualStatement) {
      handleDialogueChat(manualStatement);
      return;
    }

    setAppState("LISTENING");
    
    // Check if SpeechRecognition is native in browser and start it
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = "en-SG"; // Use Singapore English for standard Singapore locatables!
      rec.start();
      rec.onresult = (e: any) => {
        const text = e.results[0][0].transcript;
        handleDialogueChat(text);
      };
      rec.onerror = () => {
        setAppState("STANDBY");
      };
      rec.onspeechend = () => {
        rec.stop();
      };
    } else {
      // Prompt user to Type easily as fallback on speech block
      const fallbackPrompt = prompt("Speak to FILOS (Simulation Input Box):", "Hello FILOS, how is the weather?");
      if (fallbackPrompt) {
        handleDialogueChat(fallbackPrompt);
      } else {
        setAppState("STANDBY");
      }
    }
  };

  const markMedAsTaken = (medName: string) => {
    setMedications((prev) =>
      prev.map((m) => (m.name === medName ? { ...m, taken: true } : m))
    );
    const log: AlertLog = {
      type: "medication",
      event: `Pill taken: ${medName}`,
      confidence: 1.0,
      timestamp: new Date().toISOString(),
    };
    setAlertHistory((prev) => [log, ...prev]);
  };

  const updateConfigurations = (newConfig: any) => {
    if (newConfig.seniorName) setSeniorName(newConfig.seniorName);
    if (newConfig.familyContacts) setFamilyContacts(newConfig.familyContacts);
    alert("⚙️ [Config update] Local values updated in-memory matching config.json structure!");
  };

  const handleDeviceSync = () => {
    const randomSteps = Math.floor(Math.random() * 2000) + 3000;
    const randomHR = Math.floor(Math.random() * 15) + 68;
    setSteps(randomSteps);
    setHeartRateAvg(randomHR);

    const syncLog: AlertLog = {
      type: "wellness",
      event: `Synced Wearable Data metrics: ${randomSteps} steps, ${randomHR} bpm average.`,
      confidence: 1.0,
      timestamp: new Date().toISOString(),
    };
    setAlertHistory((prev) => [syncLog, ...prev]);
  };

  const handleMicCalibration = () => {
    const calibLog: AlertLog = {
      type: "wellness",
      event: "Environment acoustic baseline recalibrated to 24dB.",
      confidence: 1.0,
      timestamp: new Date().toISOString(),
    };
    setAlertHistory((prev) => [calibLog, ...prev]);
  };

  return (
    <div className="min-h-screen bg-[#020205] text-slate-300 flex flex-col justify-between font-sans relative overflow-hidden">
      {/* Background Atmosphere */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/15 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-cyan-900/10 rounded-full blur-[120px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-blue-950/5 rounded-full blur-[150px]"></div>
      </div>

      {/* Global Navigation Header in Aura style */}
      <header className="relative z-20 border-b border-white/5 backdrop-blur-sm bg-[#020205]/40 py-5 px-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 shadow-[0_0_15px_rgba(6,182,212,0.5)]"></div>
            <div>
              <span className="text-xl font-light tracking-[0.4em] uppercase text-white">FILOS</span>
              <p className="text-[9px] text-slate-500 uppercase tracking-widest mt-0.5 font-mono">Senior Voice Guardian Link & Dashboard</p>
            </div>
          </div>

          <div className="flex gap-8 text-[10px] uppercase tracking-[0.2em] font-medium text-slate-500 bg-white/5 px-6 py-2.5 rounded-full border border-white/10 backdrop-blur-md">
            <button
              id="nav-elder"
              onClick={() => setActiveTab("elder")}
              className={`pb-0.5 tracking-[0.2em] uppercase font-bold transition-all ${
                activeTab === "elder" ? "text-cyan-400 border-b border-cyan-400" : "hover:text-slate-300"
              }`}
            >
              Neural Link
            </button>
            <button
              id="nav-family"
              onClick={() => setActiveTab("family")}
              className={`pb-0.5 tracking-[0.2em] uppercase font-bold transition-all ${
                activeTab === "family" ? "text-cyan-400 border-b border-cyan-400" : "hover:text-slate-300"
              }`}
            >
              Cognitive Map
            </button>
            <button
              id="nav-source"
              onClick={() => setActiveTab("source")}
              className={`pb-0.5 tracking-[0.2em] uppercase font-bold transition-all ${
                activeTab === "source" ? "text-cyan-400 border-b border-cyan-400" : "hover:text-slate-300"
              }`}
            >
              Deep Archives
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-slate-500 uppercase">Link Stability</span>
              <span className="text-xs text-cyan-400 font-mono">98.4 MS</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
              <div className="w-6 h-6 bg-slate-700 rounded-full bg-gradient-to-br from-[#FF6B47] to-indigo-600"></div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-6 pt-8 pb-10 flex-1 flex flex-col space-y-6">
        
        {/* Render Selected View Frame */}
        {activeTab === "elder" && (
          <div className="animate-fade-in">
            <ElderTab
              seniorName={seniorName}
              appState={appState}
              lastResponse={lastResponse}
              lastHeard={lastHeard}
              medications={medications}
              familyContacts={familyContacts}
              isSosActive={isSosActive}
              sosCountdown={sosCountdown}
              sosTrigger={sosTrigger}
              onStateChange={(state) => {
                if (state.isSosActive !== undefined) setIsSosActive(state.isSosActive);
              }}
              triggerVoiceInteractions={triggerVoiceListenState}
              triggerSosAlert={(triggerName) => {
                setSosTrigger(triggerName);
                setIsSosActive(true);
                setSosCountdown(30);
              }}
              markMedsTaken={markMedAsTaken}
            />
          </div>
        )}

        {activeTab === "family" && (
          <div className="animate-fade-in">
            <FamilyTab
              seniorName={seniorName}
              medications={medications}
              alertHistory={alertHistory}
              familyContacts={familyContacts}
              steps={steps}
              heartRateAvg={heartRateAvg}
              bp={bp}
              onUpdateConfig={updateConfigurations}
              triggerSyncVitals={handleDeviceSync}
              triggerCalibration={handleMicCalibration}
            />
          </div>
        )}

        {activeTab === "source" && (
          <div className="animate-fade-in space-y-4">
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md mb-2">
              <h3 className="text-lg font-display font-medium text-white mb-1 flex items-center gap-2">
                <FileCode size={20} className="text-cyan-400" />
                Python Tkinter Source Directory
              </h3>
              <p className="text-slate-400 text-xs text-[10px] uppercase tracking-widest">
                To run FILOS on a physical Raspberry Pi, senior tablet, or laptop, explore and copy or download the 15 production-ready files modeled below.
              </p>
            </div>
            <SourceCodeExplorer />
          </div>
        )}

        {/* Sandbox Simulator Controls Panel (Always visible below elder screen for easy testing) */}
        {activeTab === "elder" && (
          <SimulatorControls
            onSimulateSound={simulateSoundSpike}
            onSimulateVocalInput={triggerVoiceListenState}
            stateText={appState}
          />
        )}

      </main>

      {/* Footer credits in Aura design format */}
      <footer className="relative z-10 px-10 py-6 border-t border-white/5 backdrop-blur-md bg-[#020205]/40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-slate-500 uppercase tracking-widest font-mono">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></div>
            <span>Audio Render Frame: Spatial 3D Room Diagnostic Sensor</span>
          </div>
          <div className="text-slate-600">
            System v4.0.2 • Active Sync OK
          </div>
        </div>
      </footer>
    </div>
  );
}
