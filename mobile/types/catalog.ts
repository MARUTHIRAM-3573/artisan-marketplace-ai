export type CatalogStatus =
  | 'idle'
  | 'recording'
  | 'recorded'
  | 'generating'
  | 'generated'
  | 'failed';

export interface BilingualText {
  en: string;
  hi: string;
}

export interface CatalogDraft {
  audioUri?: string;
  audioDurationMs?: number;
  status: CatalogStatus;
  recognizedText?: string;
  title: BilingualText;
  description: BilingualText;
  category: string;
  materials: string[];
  keywords: string[];
  error?: string;
}

export interface GenerateCatalogRequest {
  audioUri?: string;
  imageUri?: string;
  sourceLanguage?: string;
}

export interface GenerateCatalogResult {
  recognizedText: string;
  title: BilingualText;
  description: BilingualText;
  category: string;
  materials: string[];
  keywords: string[];
  detectedLanguage: string;
}
