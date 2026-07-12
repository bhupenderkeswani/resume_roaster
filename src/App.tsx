import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Flame, ShieldAlert, Cpu, Sparkles } from "lucide-react";
import ResumeUpload from "./components/ResumeUpload";
import RoastResult from "./components/RoastResult";
import { RoastData, RoastConfig } from "./types";

const LOADING_CAPTIONS = [
  "Stoking the roaster furnace...",
  "Sifting through 'highly motivated' buzzwords...",
  "Translating 'synergized operations' to normal English...",
  "Checking for 'expert in everything' syndrome...",
  "Calculating instant ATS reject probability...",
  "Drafting passive-aggressive corporate sighs...",
  "Consulting selected professional career bullies...",
  "Converting vague bullet points into witty comedy...",
  "Wiping off the excessive executive-level polish...",
  "Almost ready to deliver the burn..."
];

export default function App() {
  const [roast, setRoast] = useState<RoastData | null>(null);
  const [config, setConfig] = useState<RoastConfig>({ personality: "Generic Sarcastic", tone: 2 });
  const [loading, setLoading] = useState(false);
  const [loadingCaptionIndex, setLoadingCaptionIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Check for URL-shared roasts on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get("share");
    const statelessData = params.get("roast_data");

    if (shareId) {
      setLoading(true);
      fetch(`/api/share/${shareId}`)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Server returned status ${res.status}`);
          }
          return res.json();
        })
        .then((data) => {
          if (data.roast) {
            setRoast(data.roast);
            setConfig({
              personality: "Shared Roast",
              tone: 3
            });
          } else {
            setErrorMessage("Shared roast was not found or has expired.");
          }
        })
        .catch((err) => {
          console.error("Failed to load shared roast:", err);
          setErrorMessage("Failed to download the shared roast from the server.");
        })
        .finally(() => {
          setLoading(false);
        });
    } else if (statelessData) {
      try {
        const decoded = JSON.parse(decodeURIComponent(atob(statelessData)));
        // Reconstruct fields from shortened keys
        const reconstructed: RoastData = {
          name: decoded.n || "Candidate",
          score: decoded.s || "7.5",
          summary: decoded.sum || "A shared resume roast.",
          sections: decoded.sec || {
            career: "",
            skills: "",
            experience: "",
            buzzwords: "",
            achievements: ""
          },
          overallVerdict: decoded.ver || "",
          funnySuggestions: decoded.sug || [],
          atsScoreHumorous: decoded.ats || "10%",
          resumeImprovements: decoded.imp || [],
          parsedInfo: decoded.inf || {
            skillsCount: "N/A",
            experienceYears: "N/A",
            repeatedBuzzwords: [],
            formattingQuality: "Shared"
          },
          memeIdea: decoded.meme || { template: "Drake", topText: "", bottomText: "" }
        };
        setRoast(reconstructed);
        setConfig({ personality: "Shared Roast", tone: 3 });
      } catch (err) {
        console.error("Failed to parse stateless roast data:", err);
        setErrorMessage("Failed to reconstruct shared roast from the URL.");
      }
    }
  }, []);

  // 2. Cycle loading captions during active roasting
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingCaptionIndex((prev) => (prev + 1) % LOADING_CAPTIONS.length);
      }, 2200);
    } else {
      setLoadingCaptionIndex(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleGenerateRoast = async (
    userConfig: RoastConfig,
    file: File | null,
    pastedText: string
  ) => {
    setLoading(true);
    setErrorMessage(null);
    setConfig(userConfig);

    try {
      const formData = new FormData();
      formData.append("personality", userConfig.personality);
      formData.append("tone", userConfig.tone.toString());

      if (file) {
        formData.append("resume", file);
      } else {
        formData.append("text", pastedText);
      }

      const res = await fetch("/api/roast", {
        method: "POST",
        body: formData
      });

      if (!res.ok) {
        let errorMsg = "The server failed to parse or roast this resume.";
        try {
          const errData = await res.json();
          if (errData && errData.error) {
            errorMsg = errData.error;
          }
        } catch (_) {
          errorMsg = `Server error (${res.status}): ${res.statusText || "Internal Server Error"}`;
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();
      if (data && !data.error) {
        setRoast(data);
      } else {
        throw new Error(data?.error || "The server failed to parse or roast this resume.");
      }
    } catch (err: any) {
      console.error("Roast error:", err);
      setErrorMessage(err.message || "An unexpected network error occurred while generating the roast.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    // Clear URL parameters cleanly without page refresh
    window.history.pushState({}, document.title, window.location.pathname);
    setRoast(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between font-sans selection:bg-amber-500 selection:text-black">
      {/* Visual background ambient gradient blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/3 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -right-20 w-[400px] h-[400px] bg-rose-500/5 rounded-full blur-3xl"></div>
      </div>

      {/* Main Container */}
      <main className="flex-grow z-10">
        {/* Simple Global Header */}
        <header className="border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 font-display text-lg font-extrabold text-white hover:text-amber-500 transition-colors cursor-pointer"
            >
              <Flame className="w-5 h-5 text-amber-500 fill-amber-500/20" />
              <span>ResumeRoaster</span>
            </button>
            <div className="flex items-center gap-4 text-xs font-mono text-zinc-500">
              <span className="hidden sm:inline">V1.2.0 • Server-Side Gemini</span>
              <a
                href="#upload-container"
                onClick={handleReset}
                className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 rounded-lg text-zinc-300 font-semibold border border-zinc-800 transition-all cursor-pointer"
              >
                Reset
              </a>
            </div>
          </div>
        </header>

        {/* Global Error Banner */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-red-500/10 border-b border-red-500/20 text-red-400 text-sm font-semibold"
            >
              <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                <button
                  onClick={() => setErrorMessage(null)}
                  className="text-xs hover:text-white underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content Stages */}
        <div className="py-6">
          {loading ? (
            /* Loading State Stage */
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 max-w-md mx-auto text-center space-y-6">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                className="w-16 h-16 border-4 border-amber-500/10 border-t-amber-500 rounded-full flex items-center justify-center pulse-glow"
              >
                <Flame className="w-7 h-7 text-amber-500 fill-amber-500/20 animate-pulse" />
              </motion.div>
              
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white font-display">Preparing the Roast</h3>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingCaptionIndex}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="text-sm text-zinc-400 font-mono italic"
                  >
                    {LOADING_CAPTIONS[loadingCaptionIndex]}
                  </motion.p>
                </AnimatePresence>
              </div>

              {/* Humorous background logs */}
              <div className="w-full bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl text-left text-[10px] font-mono text-zinc-600 h-28 overflow-hidden space-y-1 select-none">
                <p className="text-amber-500/50">&gt; npm run roast-candidate</p>
                <p>&gt; [INFO] connecting to gemini-3.5-flash...</p>
                <p>&gt; [DEBUG] analyzing executive summarization clichés...</p>
                <p>&gt; [DEBUG] parsing unrealistic language certifications...</p>
                <p>&gt; [DEBUG] compiling sarcasm module based on {config.personality}...</p>
                <p>&gt; [DEBUG] warning: jargon density exceeds stable levels...</p>
              </div>
            </div>
          ) : roast ? (
            /* Roast Result Stage */
            <RoastResult
              roast={roast}
              config={config}
              onBack={handleReset}
              onRegenerate={(latestConfig) => {
                // If regenerating, we need some content to work with, we return to upload
                handleReset();
              }}
            />
          ) : (
            /* Default Upload/Config Stage */
            <ResumeUpload onGenerate={handleGenerateRoast} loading={loading} />
          )}
        </div>
      </main>

      {/* Humble Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950/80 backdrop-blur-md py-6 text-center text-xs text-zinc-600 font-sans z-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Resume Roaster • All comedy generated server-side securely.</p>
          <div className="flex gap-4">
            <span className="hover:text-zinc-400 transition-colors">Safe Playful Humor</span>
            <span>•</span>
            <span className="hover:text-zinc-400 transition-colors">Constructive Insights</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
