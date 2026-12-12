export type NavSection = 'home' | 'archive' | 'create' | 'recap' | 'profile';

export type FragmentType = 'photo' | 'thought' | 'music' | 'place' | 'emotion';

export type MoodType =
  | 'calm'
  | 'nostalgic'
  | 'inspired'
  | 'melancholic'
  | 'warm'
  | 'focused';

export interface FragmentItem {
  id: string;
  issueNumber: string; // e.g., "NO. 001"
  type: FragmentType;
  title: string;
  subtitle?: string;
  content: string;
  imageData?: string; // URL path or base64 DataURL stored in IndexedDB
  imageCaption?: string;
  musicTitle?: string;
  musicArtist?: string;
  placeName?: string;
  mood: MoodType;
  tags: string[];
  isFavorite: boolean;
  isFeatured: boolean;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface FragmentCollection {
  id: string;
  title: string;
  description?: string;
  coverImageData?: string;
  fragmentIds: string[];
  order: number;
  createdAt: string;
  updatedAt: string;
}

export const COLLECTION_NAME_SUGGESTIONS: string[] = [
  '여름의 조각',
  '좋아하는 공간',
  '오래 기억하고 싶은 순간',
  '나의 취향',
  '여행의 기록',
];

export type ThemePreference = 'light' | 'dark' | 'system';

export interface CuratorProfile {
  name: string;
  archiveTitle: string;
  editionLabel: string;
  bio: string;
  motto: string;
  avatarData?: string;
  theme: ThemePreference;
  updatedAt: string;
}

export interface ArchiveExportBundle {
  version: number;
  exportedAt: string;
  profile: CuratorProfile;
  fragments: FragmentItem[];
  collections?: FragmentCollection[];
}

export const NAV_ITEMS: {
  id: NavSection;
  labelKo: string;
  labelEn: string;
  description: string;
}[] = [
  {
    id: 'home',
    labelKo: '홈',
    labelEn: 'Home',
    description: '오늘의 호와 큐레이션된 조각들',
  },
  {
    id: 'archive',
    labelKo: '아카이브',
    labelEn: 'Archive',
    description: '수집한 모든 기록의 매거진 인덱스',
  },
  {
    id: 'create',
    labelKo: '기록하기',
    labelEn: 'Create',
    description: '새로운 일상의 조각 남기기',
  },
  {
    id: 'recap',
    labelKo: '회고',
    labelEn: 'Recap',
    description: '감정과 취향의 월간 에디션 리캡',
  },
  {
    id: 'profile',
    labelKo: '마이페이지',
    labelEn: 'Profile',
    description: '아카이브 설정 및 백업 관리',
  },
];

export const FRAGMENT_TYPE_META: Record<
  FragmentType,
  { labelKo: string; labelEn: string; promptHint: string }
> = {
  photo: {
    labelKo: '사진',
    labelEn: 'Photography',
    promptHint: '빛과 구도, 그 순간의 공기감을 기록해 보세요.',
  },
  thought: {
    labelKo: '문장',
    labelEn: 'Essay & Note',
    promptHint: '스쳐 지나간 문장이나 짧은 사유를 남겨 보세요.',
  },
  music: {
    labelKo: '음악',
    labelEn: 'Soundtrack',
    promptHint: '오늘의 장면을 완성한 선율과 가사를 적어 보세요.',
  },
  place: {
    labelKo: '장소',
    labelEn: 'Space & Walk',
    promptHint: '머물렀던 공간의 온도와 냄새를 기억해 보세요.',
  },
  emotion: {
    labelKo: '감정',
    labelEn: 'Inner Mood',
    promptHint: '마음의 결을 솔직하게 꺼내어 보관해 보세요.',
  },
};

export const MOOD_META: Record<
  MoodType,
  { labelKo: string; labelEn: string; accentClass: string }
> = {
  calm: {
    labelKo: '고요한',
    labelEn: 'Calm',
    accentClass: 'text-[#5C6650] dark:text-[#A8B09C]',
  },
  nostalgic: {
    labelKo: '아련한',
    labelEn: 'Nostalgic',
    accentClass: 'text-[#736556] dark:text-[#C9BFAF]',
  },
  inspired: {
    labelKo: '영감받은',
    labelEn: 'Inspired',
    accentClass: 'text-[#A34B3E] dark:text-[#D47A6C]',
  },
  melancholic: {
    labelKo: '사색적인',
    labelEn: 'Melancholic',
    accentClass: 'text-[#525252] dark:text-[#B5B0A6]',
  },
  warm: {
    labelKo: '온기있는',
    labelEn: 'Warm',
    accentClass: 'text-[#8C4A3A] dark:text-[#CFA092]',
  },
  focused: {
    labelKo: '몰입한',
    labelEn: 'Focused',
    accentClass: 'text-[#242424] dark:text-[#E3DFD6]',
  },
};
