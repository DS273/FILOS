export interface Medication {
  name: string;
  time: string;
  taken: boolean;
}

export interface Contact {
  name: string;
  number: string;
}

export interface AlertLog {
  type: "SOS" | "ambient" | "medication" | "wellness";
  event: string;
  confidence: number;
  timestamp: string;
}

export interface FilosState {
  seniorName: string;
  appState: "STANDBY" | "LISTENING" | "THINKING" | "SPEAKING";
  lastResponse: string;
  lastHeard: string;
  medications: Medication[];
  alertHistory: AlertLog[];
  isSosActive: boolean;
  sosCountdown: number;
  sosTrigger: string;
  familyContacts: Contact[];
  steps: number;
  heartRateAvg: number;
  bp: string;
  voiceSpeed: number;
  silentMode: boolean;
  fallThreshold: number;
}
