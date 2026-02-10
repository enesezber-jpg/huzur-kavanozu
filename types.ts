export interface Verse {
  text: string;
  source: string;
  note: string;
}

export type EmotionId = 
  | 'whyme' 
  | 'sad_yas' 
  | 'anxious' 
  | 'hopeless' 
  | 'lonely' 
  | 'angry' 
  | 'indecisive' 
  | 'tired' 
  | 'happy' 
  | 'grateful' 
  | 'scared' 
  | 'confused';

export interface Emotion {
  id: EmotionId;
  label: string;
  colorClass: string; // Tailwind bg class
  iconName: string; // Mapping for Lucide icons
}

export interface VerseResponse {
  verse: Verse;
  isAiGenerated: boolean;
}