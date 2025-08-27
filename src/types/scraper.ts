export interface ScrapedContent {
  url: string;
  title: string;
  description?: string;
  content: string;
  metadata: Record<string, string>;
  wordCount: number;
  readingTime: number;
  scrapedAt: string;
}

export interface AIQuestion {
  question: string;
  type: 'factuelle' | 'analyse' | 'synthèse' | 'réflexion';
  difficulty: 'facile' | 'moyen' | 'difficile';
  suggestedAnswer?: string;
}

export interface ScrapingRequest {
  url: string;
  generateQuestions?: boolean;
  aiService?: 'DeepSeek' | 'OpenAI' | 'Claude';
}

export interface ScrapingResult {
  content: ScrapedContent;
  questions: AIQuestion[];
  success: boolean;
  error?: string;
}
