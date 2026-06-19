import React, { useState, useEffect } from "react";
import { Folder, FileCode, Copy, Check, Download } from "lucide-react";

interface CodeFile {
  name: string;
  folder: string;
  path: string;
  content: string;
}

export default function SourceCodeExplorer() {
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<CodeFile | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/source-code")
      .then((res) => res.json())
      .then((data) => {
        setFiles(data);
        if (data.length > 0) {
          // Default to main.py
          const mainFile = data.find((f: CodeFile) => f.path === "main.py") || data[0];
          setSelectedFile(mainFile);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load source files:", err);
        setLoading(false);
      });
  }, []);

  const handleCopy = () => {
    if (!selectedFile) return;
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZip = () => {
    // We can allow users to download files individually as a .py file
    if (!selectedFile) return;
    const blob = new Blob([selectedFile.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = selectedFile.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div id="loading-matrix-explorer" className="flex flex-col items-center justify-center p-12 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mb-4" />
        <p className="font-mono text-xs uppercase tracking-wider">Parsing Python system tree...</p>
      </div>
    );
  }

  // Group files by folder
  const folders: { [key: string]: CodeFile[] } = {
    Root: [],
    core: [],
    agents: [],
    gui: [],
  };

  files.forEach((file) => {
    if (file.folder === "core") folders.core.push(file);
    else if (file.folder === "agents") folders.agents.push(file);
    else if (file.folder === "gui") folders.gui.push(file);
    else folders.Root.push(file);
  });

  return (
    <div id="sources-matrix-explorer" className="grid grid-cols-1 md:grid-cols-4 gap-0 h-[600px] border border-white/10 rounded-3xl overflow-hidden bg-white/[0.03] backdrop-blur-md">
      {/* Sidebar File Tree */}
      <div className="col-span-1 border-r border-white/5 p-4 overflow-y-auto bg-black/25">
        <h4 className="font-mono text-[10px] uppercase tracking-widest text-slate-500 mb-4 px-2">
          filos/ repository index
        </h4>

        <div className="space-y-4 text-xs font-mono text-slate-300">
          {/* Core folder */}
          <div>
            <div className="flex items-center gap-2 text-cyan-450 text-cyan-400 font-semibold px-2 uppercase text-[10px] tracking-wider">
              <Folder size={14} className="text-cyan-400" />
              <span>core/</span>
            </div>
            <div className="ml-3 mt-1.5 space-y-1 border-l border-white/5 pl-2">
              {folders.core.map((f, i) => (
                <button
                  id={`btn-src-core-${i}`}
                  key={f.path}
                  onClick={() => setSelectedFile(f)}
                  className={`flex items-center gap-2 w-full text-left py-1 px-2 rounded-lg transition-colors ${
                    selectedFile?.path === f.path
                      ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                      : "hover:bg-white/5 text-slate-400"
                  }`}
                >
                  <FileCode size={12} />
                  <span className="truncate">{f.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Agents folder */}
          <div>
            <div className="flex items-center gap-2 text-indigo-450 text-indigo-400 font-semibold px-2 uppercase text-[10px] tracking-wider">
              <Folder size={14} className="text-indigo-400" />
              <span>agents/</span>
            </div>
            <div className="ml-3 mt-1.5 space-y-1 border-l border-white/5 pl-2">
              {folders.agents.map((f, i) => (
                <button
                  id={`btn-src-agents-${i}`}
                  key={f.path}
                  onClick={() => setSelectedFile(f)}
                  className={`flex items-center gap-2 w-full text-left py-1 px-2 rounded-lg transition-colors ${
                    selectedFile?.path === f.path
                      ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                      : "hover:bg-white/5 text-slate-400"
                  }`}
                >
                  <FileCode size={12} />
                  <span className="truncate">{f.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* GUI folder */}
          <div>
            <div className="flex items-center gap-2 text-pink-400 font-semibold px-2 uppercase text-[10px] tracking-wider">
              <Folder size={14} className="text-pink-400" />
              <span>gui/</span>
            </div>
            <div className="ml-3 mt-1.5 space-y-1 border-l border-white/5 pl-2">
              {folders.gui.map((f, i) => (
                <button
                  id={`btn-src-gui-${i}`}
                  key={f.path}
                  onClick={() => setSelectedFile(f)}
                  className={`flex items-center gap-2 w-full text-left py-1 px-2 rounded-lg transition-colors ${
                    selectedFile?.path === f.path
                      ? "bg-[#FF6B47]/10 text-[#FF6B47] border border-[#FF6B47]/20"
                      : "hover:bg-white/5 text-slate-400"
                  }`}
                >
                  <FileCode size={12} />
                  <span className="truncate">{f.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Root files */}
          <div className="space-y-1 px-2 pt-2 border-t border-white/5">
            {folders.Root.map((f, i) => (
              <button
                id={`btn-src-root-${i}`}
                key={f.path}
                onClick={() => setSelectedFile(f)}
                className={`flex items-center gap-2 w-full text-left py-1.5 px-2 rounded-lg transition-colors ${
                  selectedFile?.path === f.path
                    ? "bg-white/10 text-white border border-white/10"
                    : "hover:bg-white/5 text-slate-400"
                }`}
              >
                <FileCode size={12} />
                <span className="truncate">{f.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Code Display Area */}
      <div className="col-span-3 flex flex-col h-full bg-black/15">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-white/5 bg-black/45">
          <div className="flex items-center gap-3">
            <span className="text-slate-500 text-xs font-mono uppercase">Current:</span>
            <span className="text-cyan-400 text-xs font-mono">
              filos/{selectedFile?.path}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-copy-code"
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs bg-white/5 hover:bg-white/10 text-slate-300 px-3 py-1.5 rounded-xl border border-white/5 transition-colors font-mono uppercase text-[10px]"
            >
              {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
              <span>{copied ? "Copied" : "Copy Target"}</span>
            </button>
            <button
              id="btn-download-src"
              onClick={handleDownloadZip}
              className="flex items-center gap-1.5 text-xs bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-450 hover:to-indigo-550 text-white px-4 py-1.5 rounded-xl transition-colors font-mono uppercase text-[10px] tracking-wider"
            >
              <Download size={11} />
              <span>Download file</span>
            </button>
          </div>
        </div>

        {/* Text View Body */}
        <div className="flex-1 overflow-auto p-6 font-mono text-[12.5px] leading-relaxed text-slate-300 selection:bg-cyan-500/20">
          <pre className="whitespace-pre overflow-x-auto text-left select-text">
            <code>{selectedFile?.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
