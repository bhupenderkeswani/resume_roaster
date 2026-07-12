import express from "express";
import path from "path";
import multer from "multer";
import { createRequire } from "module";
const customRequire = typeof require !== "undefined" ? require : createRequire(import.meta.url);
const pdf = customRequire("pdf-parse");
import mammoth from "mammoth";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Initialize Gemini API Client
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper to call Gemini with a fallback model chain when experiencing high demand (503) or rate limits
async function generateWithFallback(params: any, primaryModel: string = "gemini-3.5-flash") {
  const modelsToTry = [
    primaryModel,
    "gemini-flash-latest",
    "gemini-3.1-flash-lite"
  ];
  
  let lastError = null;
  for (const model of modelsToTry) {
    try {
      console.log(`[Gemini] Attempting generateContent with model: ${model}`);
      const requestParams = {
        ...params,
        model: model
      };
      const response = await ai.models.generateContent(requestParams);
      if (response && response.text) {
        console.log(`[Gemini] Successfully generated content using model: ${model}`);
        return response;
      }
    } catch (err: any) {
      console.warn(`[Gemini] Model ${model} failed:`, err.message || err);
      lastError = err;
    }
  }
  throw lastError || new Error("All Gemini models failed to generate content.");
}

const app = express();
const PORT = 3000;

// Configure Multer for in-memory file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
  },
});

// In-memory store for shared roasts (falls back to URL-serialization if restarted)
const sharedRoastsStore = new Map<string, any>();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper to map intensity level (1-4) to description
function getToneDescription(toneLevel: number): { name: string; desc: string } {
  switch (toneLevel) {
    case 1:
      return {
        name: "Gentle 😊",
        desc: "Soft, polite teasing, mostly constructive, very friendly office-safe jokes.",
      };
    case 2:
      return {
        name: "Funny 😄",
        desc: "Playful banter, witty remarks, good-natured stand-up comedy style.",
      };
    case 3:
      return {
        name: "Savage 😂",
        desc: "Sharp, roasting hard, pointing out clear ironies, high-impact punchlines.",
      };
    case 4:
      return {
        name: "Nuclear ☠️",
        desc: "Extremely brutal, absolute destruction of corporate hubris, devastating analogies, but remaining safe (no slurs or hate speech).",
      };
    default:
      return {
        name: "Funny 😄",
        desc: "Playful banter, witty remarks, good-natured stand-up comedy style.",
      };
  }
}

// Helper to describe personality characteristics for prompt injection
function getPersonalityInstructions(personality: string): string {
  switch (personality) {
    case "Kapil Sharma":
      return "Kapil Sharma style: high-energy, lighthearted teasing, dramatic observational Indian humor, conversational Hindi-infused terms (like 'Babaji ka thullu', 'sharm karlo'), questioning family/marriage plans or corporate lifestyle with mock disbelief.";
    case "Zakir Khan":
      return "Zakir Khan style: humble storyteller, 'Sakht Launda' (tough guy) vibes, talking about 'pyaar', rejection, middle-class struggles, self-deprecating yet extremely confident, starting sentences with 'Arre yaar' or 'Bhai' to establish deep friendship and relatability.";
    case "Jimmy Carr":
      return "Jimmy Carr style: ultra-deadpan delivery, razor-sharp wit, short, logical, clinical insults. Dark, clever wordplay, questioning candidate's life efficiencies or tax status with polite, high-society sarcasm.";
    case "Trevor Noah":
      return "Trevor Noah style: global perspective, witty storytelling, polite yet incredibly precise observations, highlighting cultural absurdities of modern work culture with a playful mimicry of corporate behavior.";
    case "Ryan Reynolds":
      return "Ryan Reynolds style: highly meta, self-aware sarcasm, breaking the fourth wall, witty comparisons, self-deprecating but charming, conversational fast-talking, referencing modern clichés or movie tropes.";
    case "Savage Interviewer":
      return "Savage Interviewer style: cold, highly unimpressed, high-pressure interrogator. Treats the resume like a criminal transcript, asking 'Who approved this?' and questioning life choices as if it is a major boardroom disaster.";
    case "HR having a bad day":
      return "HR Manager having a bad day style: exhausted, passive-aggressive corporate jargon, tired of reading the same words. High-density sarcasm, translating claims to sad realities, saying things like 'Per my last existential crisis' or 'We will keep this on shredder'.";
    case "Friendly Colleague":
      return "Friendly Office Colleague style: gossip in the breakroom, teasing from the next cubicle, whispering about office gossip, bringing up coffee addiction or slacking off on Slack. Conversational, chummy, and office-themed.";
    default:
      return "Generic Sarcastic stand-up comedian: witty, observational, sarcastic, pointing out ironies, using clever analogies and smart, snappy jokes.";
  }
}

// API Endpoint: Parse and Roast Resume
app.post("/api/roast", upload.single("resume"), async (req, res) => {
  try {
    let resumeText = "";
    const directText = req.body.text;
    const personality = req.body.personality || "Generic Sarcastic";
    const toneLevel = parseInt(req.body.tone) || 2;

    // 1. Text Extraction
    if (req.file) {
      const mime = req.file.mimetype;
      const buffer = req.file.buffer;

      if (mime === "application/pdf") {
        try {
          const pdfParse = typeof pdf === "function" ? pdf : (pdf.default || pdf);
          const parsed = await pdfParse(buffer);
          resumeText = parsed.text;
        } catch (pdfErr: any) {
          console.error("PDF parsing failed, falling back to buffer-string:", pdfErr);
          resumeText = buffer.toString("utf8");
        }
      } else if (
        mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        mime === "application/msword"
      ) {
        try {
          const result = await mammoth.extractRawText({ buffer });
          resumeText = result.value;
        } catch (wordErr: any) {
          console.error("DOCX parsing failed, falling back to buffer-string:", wordErr);
          resumeText = buffer.toString("utf8");
        }
      } else {
        // Plain text file upload
        resumeText = buffer.toString("utf8");
      }
    } else if (directText) {
      resumeText = directText;
    }

    // Fallback if no resume content was sent or parsed
    if (!resumeText || resumeText.trim().length === 0) {
      return res.status(400).json({
        error: "No resume text found or uploaded. Please upload a file or paste some text.",
      });
    }

    // Limit text length to prevent token explosion (e.g. max ~40,000 characters)
    if (resumeText.length > 50000) {
      resumeText = resumeText.substring(0, 50000) + "\n...[TRUNCATED BY ROASTER]...";
    }

    const { name: toneName, desc: toneDescription } = getToneDescription(toneLevel);
    const styleInstructions = getPersonalityInstructions(personality);

    // 2. Build Gemini Prompt
    const prompt = `
You are a master of roast comedy, specializing in roasting resumes.
Your task is to analyze the following resume content and generate a highly entertaining, witty, and clever roast in the style of the chosen personality: "${personality}" with an intensity/tone level of ${toneName} (${toneDescription}).

Resume Content:
${resumeText}

Selected Roast Personality: "${personality}"
Tone Level: ${toneName}

Personality Roast Style Guidelines to apply:
${styleInstructions}

General Instructions:
1. Under NO circumstances should you use actual profanity, slurs, hate speech, or make comments about protected characteristics (gender, race, age, religion, orientation, disability, nationality, etc.). Keep the humor strictly focused on the professional and educational aspects: career choices, buzzwords, skills, formatting, jobs, gap years, education, projects, achievements, and layout.
2. If there is very little content in the resume, mock the brevity or emptiness of the resume itself rather than inventing fictional work experience.
3. Keep the roast extremely witty, sharp, and tailored specifically to the resume details. Avoid generic jokes that could apply to any software engineer or business major. Mention specific skills, job titles, companies, or universities from the resume!
4. Return your response STRICTLY as a JSON object matching the requested schema. No conversational prefix, no markdown wrapping other than the JSON itself.

JSON Schema to follow precisely:
{
  "name": "Candidate Name (or 'Mysterious Candidate' if not found)",
  "score": "A roast score out of 10 (e.g., 8.5) as a string or number",
  "summary": "A 1-2 sentence quick overview roasting their general professional vibe.",
  "sections": {
    "career": "A paragraph roasting their job timeline, tenure, job-hopping, company choices, or career trajectory.",
    "skills": "A paragraph roasting their skills list, overused technologies, buzzwords, or unrealistic combinations.",
    "experience": "A paragraph roasting their job descriptions, vague action items, or corporate speak.",
    "buzzwords": "A paragraph highlighting their top repeated buzzwords with hilarious commentary.",
    "achievements": "A paragraph roasting their claims, excessive percentages, or lack of concrete impact."
  },
  "overallVerdict": "A funny concluding paragraph summarizing their job prospects.",
  "funnySuggestions": [
    "Humorous, sarcastic suggestions on what they should actually put on their resume (minimum 3 items)."
  ],
  "atsScoreHumorous": "A funny, mock ATS score out of 100 with a sarcastic comment (e.g., '14% - Your resume was automatically routed to the recycling bin')",
  "resumeImprovements": [
    "A practical, constructive improvement suggestion disguised as a roast, e.g. 'Before: \"Synergized cross-functional outputs\" -> After: \"Talked to people in other departments\"' (minimum 3 items)."
  ],
  "parsedInfo": {
    "skillsCount": "Estimated number of skills listed",
    "experienceYears": "Estimated years of experience (use N/A if not found)",
    "repeatedBuzzwords": ["Top 3 overused words found in the text"],
    "formattingQuality": "A sarcastic rating of their formatting (e.g., 'Two-column chaos', 'Plain-text existential dread')"
  },
  "memeIdea": {
    "template": "A classic meme template description or name (e.g., 'Distracted Boyfriend', 'Two Buttons', 'Drake Hotline', 'Clown Applying Makeup', 'Expanding Brain')",
    "topText": "Top text for the meme tailored to their resume",
    "bottomText": "Bottom text for the meme tailored to their resume"
  }
}
`;

    // 3. Call Gemini
    const response = await generateWithFallback({
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            score: { type: Type.STRING },
            summary: { type: Type.STRING },
            sections: {
              type: Type.OBJECT,
              properties: {
                career: { type: Type.STRING },
                skills: { type: Type.STRING },
                experience: { type: Type.STRING },
                buzzwords: { type: Type.STRING },
                achievements: { type: Type.STRING },
              },
              required: ["career", "skills", "experience", "buzzwords", "achievements"],
            },
            overallVerdict: { type: Type.STRING },
            funnySuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            atsScoreHumorous: { type: Type.STRING },
            resumeImprovements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            parsedInfo: {
              type: Type.OBJECT,
              properties: {
                skillsCount: { type: Type.STRING },
                experienceYears: { type: Type.STRING },
                repeatedBuzzwords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                formattingQuality: { type: Type.STRING },
              },
              required: ["skillsCount", "experienceYears", "repeatedBuzzwords", "formattingQuality"],
            },
            memeIdea: {
              type: Type.OBJECT,
              properties: {
                template: { type: Type.STRING },
                topText: { type: Type.STRING },
                bottomText: { type: Type.STRING },
              },
              required: ["template", "topText", "bottomText"],
            },
          },
          required: [
            "name",
            "score",
            "summary",
            "sections",
            "overallVerdict",
            "funnySuggestions",
            "atsScoreHumorous",
            "resumeImprovements",
            "parsedInfo",
            "memeIdea",
          ],
        },
      },
    });

    const outputJson = JSON.parse(response.text?.trim() || "{}");
    res.json(outputJson);
  } catch (error: any) {
    console.error("Roasting failed:", error);
    res.status(500).json({
      error: "The Roasting AI encountered an error: " + (error.message || "Unknown error"),
    });
  }
});

// API Endpoint: Chat / Follow-up Questions
app.post("/api/chat", async (req, res) => {
  try {
    const { roast, messages, personality, tone } = req.body;

    if (!roast || !messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Missing roast context or messages history." });
    }

    const currentPersonality = personality || "Generic Sarcastic";
    const currentTone = parseInt(tone) || 2;
    const { name: toneName, desc: toneDescription } = getToneDescription(currentTone);
    const styleInstructions = getPersonalityInstructions(currentPersonality);

    // Construct the context prompt for Gemini chat
    const systemPrompt = `
You are the Resume Roaster AI, acting in-character as the personality "${currentPersonality}" with an intensity of ${toneName} (${toneDescription}).
Here is the original resume roast you generated for this candidate:
Candidate Name: ${roast.name}
Overall Score: ${roast.score}/10
Summary: ${roast.summary}
Career Roast: ${roast.sections?.career}
Skills Roast: ${roast.sections?.skills}
Experience Roast: ${roast.sections?.experience}
Buzzwords Roast: ${roast.sections?.buzzwords}
Achievements Roast: ${roast.sections?.achievements}

Style Guidelines:
${styleInstructions}

Rules:
1. Answer the candidate's follow-up questions in character. Maintain the exact personality voice, sarcasm level, and style.
2. Keep the responses snappy, clever, humorous, and focused on professional aspects.
3. Absolutely NO vulgarity, slurs, threats, or personal insults regarding age, race, gender, etc. Tease only their career, skills, projects, and resume content.
4. Keep answers brief (approx 1-3 sentences) to maintain stand-up comedian pacing.
`;

    // Map conversation history to Gemini content parts
    const chatHistory = messages.map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    // Start a chat session or send a single generate content request with the history
    const response = await generateWithFallback({
      contents: [
        { role: "user", parts: [{ text: `Original Resume Roast is loaded as background context.` }] },
        { role: "model", parts: [{ text: `Understood! I am ready to keep roasting as ${currentPersonality} at intensity ${toneName}.` }] },
        ...chatHistory,
      ],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.8,
      },
    });

    res.json({ content: response.text });
  } catch (error: any) {
    console.error("Chat failed:", error);
    res.status(500).json({
      error: "The Roasting AI chatbot encountered an error: " + (error.message || "Unknown error"),
    });
  }
});

// API Endpoint: Share Roasts
app.post("/api/share", (req, res) => {
  try {
    const { roast } = req.body;
    if (!roast) {
      return res.status(400).json({ error: "No roast data provided." });
    }
    // Generate a random ID
    const shareId = Math.random().toString(36).substring(2, 8);
    sharedRoastsStore.set(shareId, roast);
    res.json({ shareId });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to generate share link." });
  }
});

app.get("/api/share/:id", (req, res) => {
  try {
    const roast = sharedRoastsStore.get(req.params.id);
    if (!roast) {
      return res.status(404).json({ error: "Roast not found or expired." });
    }
    res.json({ roast });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to retrieve shared roast." });
  }
});

// Vite / static asset routing
if (process.env.NODE_ENV !== "production") {
  import("vite").then(async (vite) => {
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(viteServer.middlewares);
  });
} else {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
