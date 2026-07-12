import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  FileText, 
  Sliders, 
  Sparkles, 
  Trash2, 
  Flame, 
  ShieldCheck, 
  HelpCircle,
  FileSpreadsheet
} from "lucide-react";
import { RoastConfig } from "../types";

interface ResumeUploadProps {
  onGenerate: (config: RoastConfig, file: File | null, pastedText: string) => void;
  loading: boolean;
}

const PERSONALITIES = [
  {
    id: "Generic Sarcastic",
    name: "SARCASTIC STANDUP",
    emoji: "🎤",
    desc: "Dry, observational humor targeting corporate clichés and resume bragging.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "DEFAULT"
  },
  {
    id: "Kapil Sharma",
    name: "KAPIL SHARMA",
    emoji: "🇮🇳",
    desc: "High-energy, friendly Indian relative style. Teasing about family, marriage & money.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "BOLLYWOOD"
  },
  {
    id: "Zakir Khan",
    name: "ZAKIR KHAN",
    emoji: "🌹",
    desc: "Sakht Launda struggles. Heartfelt, Urdu-infused, brotherly advice and gentle humors.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "SAKHT LAUNDA"
  },
  {
    id: "Jimmy Carr",
    name: "JIMMY CARR",
    emoji: "🇬🇧",
    desc: "Deadpan, brutal, clinical. Pure logical sarcasm and sharp career efficiency takedowns.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "DEADPAN"
  },
  {
    id: "Ryan Reynolds",
    name: "RYAN REYNOLDS",
    emoji: "🦸‍♂️",
    desc: "Meta, self-aware banter. Deadpool-level fourth-wall breaks and playful arrogance.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "META"
  },
  {
    id: "Savage Interviewer",
    name: "SAVAGE INTERVIEWER",
    emoji: "💼",
    desc: "Boardroom disaster investigator. Treats your resume like a corporate crime scene.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "CRUEL"
  },
  {
    id: "HR having a bad day",
    name: "WEARY HR MANAGER",
    emoji: "📋",
    desc: "Exhausted by reading corporate gibberish. Sighing, eye-rolling passive-aggression.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "CORPORATE"
  },
  {
    id: "Friendly Colleague",
    name: "BREAKROOM GOSSIP",
    emoji: "☕",
    desc: "Whispering from the adjacent cubicle about your coffee addiction and Slack slacking.",
    tint: "from-orange-600/20 to-orange-500/20 border-orange-600/30",
    badge: "CHUMMY"
  }
];

const TONES = [
  { level: 1, label: "GENTLE 😊", color: "text-zinc-400 bg-zinc-900 border-zinc-800", desc: "Constructive feedback wrapped in soft, friendly corporate jokes." },
  { level: 2, label: "FUNNY 😄", color: "text-orange-500 bg-zinc-900 border-zinc-800", desc: "Good-natured banter. Witty, standard stand-up comedy level." },
  { level: 3, label: "SAVAGE 😂", color: "text-orange-600 bg-orange-950/20 border-orange-800/30", desc: "Points out glaring ironies and resume inflation with sharp punchlines." },
  { level: 4, label: "NUCLEAR ☠️", color: "text-orange-500 bg-orange-950/40 border-orange-600/40", desc: "No mercy. Vaporizes your corporate buzzwords and career inflation. Safely!" }
];

export default function ResumeUpload({ onGenerate, loading }: ResumeUploadProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "paste">("upload");
  const [selectedPersonality, setSelectedPersonality] = useState("Generic Sarcastic");
  const [intensity, setIntensity] = useState(2);
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      const validTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"];
      if (validTypes.includes(droppedFile.type) || droppedFile.name.endsWith(".docx") || droppedFile.name.endsWith(".pdf") || droppedFile.name.endsWith(".txt")) {
        setFile(droppedFile);
      } else {
        alert("Unsupported file type! Please upload PDF, DOCX, or TXT.");
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === "upload" && !file) {
      alert("Please upload your resume file or switch to Paste Text tab.");
      return;
    }
    if (activeTab === "paste" && !pastedText.trim()) {
      alert("Please paste your resume content.");
      return;
    }
    onGenerate(
      { personality: selectedPersonality, tone: intensity },
      activeTab === "upload" ? file : null,
      activeTab === "paste" ? pastedText : ""
    );
  };

  return (
    <div id="upload-container" className="max-w-5xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="text-center mb-16">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-full text-xs font-bold tracking-widest uppercase mb-6"
        >
          <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500/20 animate-pulse" /> 100% Organic Bullsh*t-Free Teasing
        </motion.div>
        
        <motion.h1
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="text-5xl md:text-8xl font-black tracking-tighter uppercase italic text-white font-display mb-6"
        >
          Resume <span className="text-orange-500 text-stroke">Roaster</span> ⚡
        </motion.h1>
        
        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-lg text-zinc-400 max-w-2xl mx-auto font-sans font-medium"
        >
          Upload your resume, choose a professional bully, dial up the intensity, and get a hilarious, witty roast. Built to entertain—not offend!
        </motion.p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Input Panel */}
        <div className="lg:col-span-7 bg-[#111] border border-zinc-800 p-6 rounded-2xl space-y-6 shadow-2xl">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
            <h2 className="text-xs uppercase font-bold tracking-widest text-zinc-400 font-display flex items-center gap-2">
              <span className="text-orange-500 font-black">//</span> 1. PROVIDE RESUME
            </h2>
            <div className="flex bg-[#0d0d0d] p-1 rounded-lg border border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab("upload")}
                className={`px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-md transition-all ${
                  activeTab === "upload"
                    ? "bg-orange-600 text-black shadow-sm"
                    : "text-zinc-500 hover:text-white"
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("paste")}
                className={`px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-md transition-all ${
                  activeTab === "paste"
                    ? "bg-orange-600 text-black shadow-sm"
                    : "text-zinc-500 hover:text-white"
                }`}
              >
                Paste Text
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "upload" ? (
              <motion.div
                key="upload-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
                    isDragging
                      ? "border-orange-500 bg-orange-600/5 pulse-glow"
                      : "border-zinc-800 bg-[#0d0d0d] hover:bg-[#151515] hover:border-zinc-700"
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".pdf,.docx,.doc,.txt"
                    className="hidden"
                  />
                  {!file ? (
                    <div className="space-y-4">
                      <div className="inline-flex p-3 bg-[#111] border border-zinc-800 rounded-xl text-zinc-500">
                        <Upload className="w-8 h-8 text-orange-500 animate-bounce" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white uppercase tracking-wide">Drag & drop your resume file here</p>
                        <p className="text-xs text-zinc-500">Supports PDF, DOCX, or TXT up to 10MB</p>
                      </div>
                      <button
                        type="button"
                        className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white rounded-lg text-xs font-black uppercase tracking-widest transition-all"
                      >
                        Browse Files
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="inline-flex p-3 bg-orange-600/10 border border-orange-500/20 rounded-xl text-orange-500">
                        <FileSpreadsheet className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white truncate max-w-xs mx-auto">
                          {file.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for roasting
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearFile();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-bold uppercase tracking-wider transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove File
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="paste-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-2"
              >
                <label className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 block">
                  Paste resume text content
                </label>
                <textarea
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste your resume summary, experience, skills, and details here..."
                  rows={9}
                  className="w-full bg-[#0d0d0d] border border-zinc-800 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 rounded-xl p-4 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none resize-none"
                />
                <div className="flex justify-between text-xs text-zinc-600">
                  <span>Formatting is preserved automatically</span>
                  <span>{pastedText.length} characters</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Safety disclaimer */}
          <div className="p-4 bg-[#0d0d0d] border border-zinc-800 rounded-xl flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Safe & Constructive AI Policy</h4>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                Our roaster strictly analyzes career metrics, technologies, and formatting. We never target or generate humor about personal identifiers, race, gender, nationality, or orientation.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Roast Config & Trigger */}
        <div className="lg:col-span-5 space-y-6">
          {/* Personality Box */}
          <div className="bg-[#111] border border-zinc-800 p-6 rounded-2xl space-y-4 shadow-2xl">
            <h2 className="text-xs uppercase font-bold tracking-widest text-zinc-400 font-display flex items-center gap-2 border-b border-zinc-800 pb-3">
              <span className="text-orange-500 font-black">//</span> 2. SELECT PERSONALITY
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[350px] overflow-y-auto pr-1">
              {PERSONALITIES.map((p) => {
                const isSelected = selectedPersonality === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPersonality(p.id)}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? "bg-[#0d0d0d] border-2 border-orange-600 shadow-[0_0_20px_rgba(234,88,12,0.15)]"
                        : "bg-zinc-900 border-transparent text-zinc-400 hover:text-white hover:bg-zinc-800/80"
                    }`}
                  >
                    <div className="flex justify-between items-start w-full mb-1">
                      <span className="text-2xl">{p.emoji}</span>
                      <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                        isSelected ? "bg-orange-600 text-black" : "bg-[#0d0d0d] text-zinc-500"
                      }`}>
                        {p.badge}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white font-display leading-tight">{p.name}</h4>
                      <p className="text-[10px] text-zinc-400 leading-snug mt-1 font-sans">{p.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tone Level */}
          <div className="bg-[#111] border border-zinc-800 p-6 rounded-2xl space-y-4 shadow-2xl">
            <h2 className="text-xs uppercase font-bold tracking-widest text-zinc-400 font-display flex items-center gap-2 border-b border-zinc-800 pb-3">
              <span className="text-orange-500 font-black">//</span> 3. ROAST INTENSITY
            </h2>

            <div className="space-y-4">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-zinc-500 px-1">
                <span>GENTLE</span>
                <span>FUNNY</span>
                <span>SAVAGE</span>
                <span className="text-orange-500">NUCLEAR</span>
              </div>
              <div className="relative">
                <input
                  type="range"
                  min="1"
                  max="4"
                  step="1"
                  value={intensity}
                  onChange={(e) => setIntensity(parseInt(e.target.value))}
                  className="w-full h-1 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-orange-600 border border-zinc-800 focus:outline-none"
                />
              </div>

              {/* Active level description card */}
              <AnimatePresence mode="wait">
                {TONES.filter((t) => t.level === intensity).map((t) => (
                  <motion.div
                    key={t.level}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.15 }}
                    className={`p-3 rounded-lg border text-xs font-sans ${t.color}`}
                  >
                    <span className="font-black uppercase tracking-widest block mb-1">{t.label} INTENSITY</span>
                    <span className="text-zinc-300 font-medium">{t.desc}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Big roasting trigger */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={loading}
            className="w-full py-4 px-6 bg-orange-600 hover:bg-orange-500 text-black font-black uppercase text-sm tracking-widest flex items-center justify-center gap-2 shadow-xl hover:shadow-orange-500/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-black" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Stoking the fire...
              </>
            ) : (
              <>
                <Flame className="w-5 h-5 fill-black" />
                RE-HEAT THE OVEN
              </>
            )}
          </motion.button>
        </div>
      </form>
    </div>
  );
}

