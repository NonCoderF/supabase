export type ImageAnalysis = {
  category: string;
  title: string;
  summary: string;
  extractedText: string;
  details: Record<string, unknown>;
  confidence: number | null;
};

export type AnalyzeImageSuccess = {
  success: true;
  analysis: ImageAnalysis;
};

export type AnalyzeImageFailure = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

export type AnalyzeImageResponse = AnalyzeImageSuccess | AnalyzeImageFailure;
