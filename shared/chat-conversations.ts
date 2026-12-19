export const maxPinnedChats = 5;

interface ConversationPreview {
  peer: string;
  body?: string;
  createdAt?: string;
  authorId?: number;
  unread: number;
  pinnedAt: string | null;
  muted: boolean;
}

export interface DirectConversation extends ConversationPreview {
  id: number;
  peerId: number;
  peerAvatar?: string;
}

export interface CommunityConversation extends ConversationPreview {
  slug: string;
  city: string;
  icon: string;
}

export function communityChatRoute(slug: string, city: string) {
  return { path: '/chats', query: { community: slug, city } };
}
