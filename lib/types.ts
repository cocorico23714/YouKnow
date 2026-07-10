export type ThemeId = string;

export interface Article {
  id: string;
  title: string;
  description: string;
  url: string;
  image?: string;
  publishedAt: string;
  source: {
    name: string;
    url?: string;
  };
  theme: ThemeId;
}

export interface Reference {
  title: string;
  url: string;
  source: string;
}

export interface Scenario {
  label: string;
  text: string;
}

export interface AnalysisView {
  label: string;
  text: string;
  references: Reference[];
}

export interface ErrolAnalysis {
  views: AnalysisView[];
  scenarios: Scenario[];
  questions: string[];
  conclusion: string;
  confidence_note: string;
  generatedAt: string;
}
