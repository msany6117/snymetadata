export type Platform = 'Adobe Stock' | 'Shutterstock' | 'Freepik' | 'Getty Images' | 'Draft';
export type AssetType = 'Photo' | 'Vector' | 'Illustration' | 'Video' | 'PSD';
export type AiProvider = 'Gemini' | 'Groq';
export type GeminiModelId = 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen';
export type GroqModelId =
  | 'auto'
  | 'meta-llama/llama-4-scout-17b-16e-instruct'
  | 'meta-llama/llama-4-maverick-17b-128e-instruct'
  | 'qwen/qwen3.8-27b'
  | 'meta-models/muse-spark-open';

export interface ApiKeyEntry {
  id: string;
  label: string;
  key: string;
  provider: AiProvider;
}

export interface GenerationSettings {
  platform: Platform;
  titleLength: string;
  keywordCount: number;
  prefix: string;
  suffix: string;
  negativeKeywords: string;
  transparentBackground?: boolean;
  includeFormatInTitle?: boolean;
  apiKeys: ApiKeyEntry[];
  activeKeyId: string | null;
  batchSpeed?: 'safe' | 'turbo';
  geminiModel?: GeminiModelId;
  groqModel?: GroqModelId | string;
}

export interface ImageMetadata {
  id: string;
  file?: File;
  fileName?: string;
  userId?: string;
  preview: string;
  type: AssetType;
  title: string;
  description: string;
  keywords: string[];
  status: 'idle' | 'processing' | 'completed' | 'error';
  error?: string;
  createdAt?: any;
}

export interface ApiResponse {
  title: string;
  description: string;
  keywords: string[];
}
