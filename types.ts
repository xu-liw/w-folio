export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export type ContentBlock =
  | { id: string; type: 'text'; content: string }
  | { id: string; type: 'image'; url: string; caption?: string };
  | { id: string; type: 'video'; url: string; caption?: string };
  
export interface GuideEntry {
  id: string | number;
  name: string;
  mapLink: string;
  guideRating: number;
  guideReview: string | ContentBlock[];
  photoUrl: string;
  photos?: string[];
  timestamp?: number;
  updatedAt?: number;
  coordinates?: { lat: number; lng: number };
  country?: string;
  city?: string;
  address?: string;
  cuisine?: string;
  category: 'dining' | 'travel' | 'story';
  featured?: boolean;
}

export interface LinkItem {
  id: number;
  label: string;
  url: string;
}

export interface AppSettings {
  coverImageUrl?: string;
  aboutCoverImageUrl?: string;
  authorIntro?: string;
  aboutContent?: ContentBlock[];
  socialLinks?: LinkItem[];
}

export interface GeminiResponse {
  text: string;
  groundingMetadata?: any;
}
