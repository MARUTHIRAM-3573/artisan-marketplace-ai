export interface LocalizedText {
  en: string;
  hi: string;
}

export type SupportedLanguage = 'en' | 'hi';

export interface Category {
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  icon?: string;
}

export interface Product {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  price: number;
  category: string;
  materials?: string[];
  artisanName: string;
  artisanLocation?: string;
  imageUrl?: string;
  inStock?: boolean;
}
