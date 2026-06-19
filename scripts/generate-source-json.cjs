// =====================================================
// FILOS — Pre-build: Generate source-files.json
// =====================================================
// Runs BEFORE `vite build`. Reads all Python source
// files from the /filos/ folder and writes them into
// /public/source-files.json so the Source Code
// Explorer tab can show them at runtime without
// needing a backend file-read.
//
// Usage: node scripts/generate-source-json.js

const fs   = require("fs");
const path = require("path");

const ROOT     = path.join(__dirname, "..");         // project root
const FILOS    = path.join(ROOT, "filos");           // Python source folder
const OUT_DIR  = path.join(ROOT, "public");
const OUT_FILE = path.join(OUT_DIR, "source-files.json");

const FILES = [
  { path: "requirements.txt",    name: "requirements.txt",    folder: "" },
  { path: "config.json",         name: "config.json",         folder: "" },
  { path: "main.py",             name: "main.py",             folder: "" },
  { path: "core/ambient.py",     name: "ambient.py",          folder: "core" },
  { path: "core/wake_word.py",   name: "wake_word.py",        folder: "core" },
  { path: "core/stt.py",         name: "stt.py",              folder: "core" },
  { path: "core/tts.py",         name: "tts.py",              folder: "core" },
  { path: "core/brain.py",       name: "brain.py",            folder: "core" },
  { path: "agents/alerts.py",    name: "alerts.py",           folder: "agents" },
  { path: "agents/medications.py", name: "medications.py",    folder: "agents" },
  { path: "agents/wellness.py",  name: "wellness.py",         folder: "agents" },
  { path: "agents/health_sync.py", name: "health_sync.py",   folder: "agents" },
  { path: "gui/elder_tab.py",    name: "elder_tab.py",        folder: "gui" },
  { path: "gui/family_tab.py",   name: "family_tab.py",       folder: "gui" },
  { path: "gui/app.py",          name: "app.py",              folder: "gui" },
];

// Ensure public/ exists
fs.mkdirSync(OUT_DIR, { recursive: true });

const result = FILES.map((file) => {
  const abs = path.join(FILOS, file.path);
  let content;
  try {
    content = fs.readFileSync(abs, "utf-8");
    console.log(`  ✓  ${file.folder ? file.folder + "/" : ""}${file.name}`);
  } catch {
    content = `# Could not read: ${file.path}\n# Make sure the filos/ directory is present.`;
    console.warn(`  ✗  ${file.path} — not found, placeholder used`);
  }
  return { name: file.name, folder: file.folder, path: file.path, content };
});

fs.writeFileSync(OUT_FILE, JSON.stringify(result, null, 2), "utf-8");
console.log(`\n✅  source-files.json written → ${OUT_FILE}\n`);
