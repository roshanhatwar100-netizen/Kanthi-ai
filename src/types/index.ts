export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt?: string;
  suspended?: boolean;
}

export interface Generation {
  generationId: string;
  uid: string;
  prompt: string;
  negativePrompt?: string;
  model: string;
  aspectRatio: string;
  resolution: string;
  imageUrl: string;
  mediaType?: 'image' | 'video' | 'audio';
  mediaUrl?: string;
  duration?: string;
  audioVoice?: string;
  status: 'completed' | 'failed' | 'processing';
  createdAt: string;
  isPublic?: boolean;
  likes?: number;
  likedBy?: string[];
  authorName?: string;
  projectId?: string;
}

export interface Project {
  id: string;
  uid: string;
  name: string;
  description: string;
  coverImage?: string;
  /** Optional: the living influencer this story arc follows. */
  characterId?: string;
  createdAt: string;
  updatedAt: string;
}

export type EpisodeStatus = 'draft' | 'published';

/**
 * One episode in a living influencer's continuing story.
 * The episode video itself is NOT stored: it is re-rendered in the browser
 * from the character portrait + motion preset (see src/lib/animator.ts), so
 * the record keeps the motion/style needed to rebuild it, plus the voice
 * generation it was voiced with (the audio generation is stored server-side
 * as a Generation doc and its mediaUrl is kept here).
 */
export interface Episode {
  episodeId: string;
  uid: string;
  authorName?: string;
  characterId: string;
  characterName: string;
  characterFile: string;
  title: string;
  script: string;
  niche: string;
  topic: string;
  language: string;
  voiceGenerationId?: string;
  voiceUrl?: string;
  videoPrompts: string[];
  videoStyle: string;
  motion: string;
  seriesId?: string;
  episodeOrder: number;
  status: EpisodeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FollowInfo {
  characterId: string;
  createdAt: string;
}

export interface ModelConfig {
  id: string;
  name: string;
  description: string;
  recommended: boolean;
  category: string;
  supportedAspectRatios: string[];
  resolutions: string[];
}

export interface ServerConfig {
  appName: string;
  tagline: string;
  hasGeminiKey: boolean;
  supportedModels: ModelConfig[];
}
