


export interface GenerationOptions {
  category: 'clothes' | 'shoes';
  referenceImageFiles: File[];
  numImages: number;
  aspectRatio: string;
  useModelFromDesign: boolean;
  ambiancePrompt: string;
  lightingStyle: string;
  useShotDirector: boolean;
  customShots: string;
}

export interface AspectRatio {
    value: string;
    label: string;
    className?: string;
}

export interface Option {
    value: string;
    label: string;
}

export interface GeminiPart {
    inlineData: {
        mimeType: string;
        data: string;
    }
}

export interface CustomModel {
  id: number;
  name: string;
  prompt: string;
  previewImageUrl: string;
  previewImagePart?: GeminiPart;
}

export interface Photoshoot {
  id: number;
  options: GenerationOptions;
  referenceImageUrls: string[];
  model?: CustomModel;
  generatedImages: (string | null)[];
  status: 'generating_preview' | 'preview' | 'generating' | 'completed' | 'error';
  error: string | null;
  isBulkDownloading?: boolean;
  isGeneratingMore?: boolean;
  productInsights?: string | null;
  shotSuggestions?: string[] | null;
  editHistory?: Record<number, string[]>;
  generatedModelUrl?: string;
}