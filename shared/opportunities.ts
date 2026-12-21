export const campusCatalogs = ['events', 'projects', 'initiatives', 'career', 'clubs', 'achievements', 'announcements'] as const;
export type CampusCatalog = typeof campusCatalogs[number];

export interface CampusOpportunity {
  id: string;
  title: string;
  description: string;
  category: string;
  categorySlug?: string;
  city: string;
  tags: string[];
  date?: string;
  startsAt?: string;
  time?: string;
  place?: string;
  organizer?: string;
  format?: string;
  openRole?: string;
  capacity?: number;
  deadline?: string;
  response?: string;
  audience?: string;
  agenda?: string;
  speakers?: string;
  requirements?: string;
  responsibilities?: string;
  conditions?: string;
  problem?: string;
  goals?: string;
  github?: string;
  figma?: string;
  createdAt?: string;
  status?: string;
  externalUrl?: string;
  photo?: string;
  owner?: number;
  author?: string;
  authorAvatar?: string;
  demo?: boolean;
  hidden?: boolean;
  past?: boolean;
  participants?: number;
  support?: number;
  members?: { id: number; name: string; avatar?: string }[];
  history?: { status: string; createdAt: string }[];
}

export type CampusAction = 'bookmark' | 'register' | 'apply' | 'vote' | 'join';
export interface CampusParticipation { catalog: CampusCatalog; id: string; action: CampusAction; status: string; createdAt: string }
export interface CampusNotification { id: number; title: string; path: string; createdAt: string; readAt: string | null; actorName?: string; actorAvatar?: string }

export const campusLabels: Record<CampusCatalog, string> = {
  events: 'Мероприятия', projects: 'Проекты', initiatives: 'Идеи студентов', career: 'Карьера',
  clubs: 'Студенческие клубы', achievements: 'Достижения', announcements: 'Объявления',
};
export const initiativeStatuses = ['На модерации', 'Опубликована', 'На рассмотрении', 'Принята', 'Запланирована', 'В реализации', 'Реализована', 'Отклонена'];
export const campusPath = (catalog: CampusCatalog, id: string) => '/' + (catalog === 'initiatives' ? 'ideas' : catalog) + '/' + encodeURIComponent(id);

export interface RankedProject {
  project: CampusOpportunity;
  score: number;
  rank: number | null;
  likes: number;
  commenters: number;
  members: number;
}
export interface CampusFriend {
  id: number;
  avatar?: string;
  name: string;
  city: string;
  college: string;
  state: 'friend' | 'incoming' | 'outgoing' | 'none';
  about: string;
  skills: string;
  interests?: string;
  program: string;
  sameCity: boolean;
  reason?: string;
  matchScore?: number;
}

export interface CampusCommunity {
  slug: string; title: string; summary: string; icon: string; accent: string; rules: string;
  members: number; joined: boolean; notifications: boolean; topics: CampusOpportunity[];
}
export interface CampusHome {
  totals: { events: number; teams: number };
  events: CampusOpportunity[];
  ranking: RankedProject[];
  people: CampusFriend[];
  teams: CampusOpportunity[];
  discussions: (CampusOpportunity & { comments: number; latest?: string; latestAt?: string })[];
  communities: CampusCommunity[];
  news: { catalog: CampusCatalog; item: CampusOpportunity }[];
  activity: CampusParticipation[];
}
