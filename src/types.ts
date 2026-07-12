export interface RoastData {
  name: string;
  score: string | number;
  summary: string;
  sections: {
    career: string;
    skills: string;
    experience: string;
    buzzwords: string;
    achievements: string;
  };
  overallVerdict: string;
  funnySuggestions: string[];
  atsScoreHumorous: string;
  resumeImprovements: string[];
  parsedInfo: {
    skillsCount: string;
    experienceYears: string;
    repeatedBuzzwords: string[];
    formattingQuality: string;
  };
  memeIdea: {
    template: string;
    topText: string;
    bottomText: string;
  };
}

export interface Message {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}

export interface RoastConfig {
  personality: string;
  tone: number;
}
