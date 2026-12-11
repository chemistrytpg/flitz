export interface SnapContent { image?: string; bg: string; emoji?: string; caption?: string }
export interface Friend { id: string; name: string; username: string; emoji: string; avatarUrl?: string | null; color: string; streak: number; newSnap: boolean; unread: number }
export interface Message { id: string; friendId: string; from: 'me' | 'them'; ts: number; text?: string; snap?: SnapContent; ephemeral?: boolean; opened?: boolean }
export interface StoryItem extends SnapContent { id: string; ts: number }
export interface Story { authorId: string; items: StoryItem[]; seen: boolean }
export interface Settings { sound: boolean; notifications: boolean }
export interface Profile { name: string; username: string; score: number; emoji: string; avatarUrl?: string | null }
export interface AppState {
  profile: Profile; settings: Settings; friends: Friend[]; suggestions: Friend[];
  messages: Message[]; stories: Story[]; lastSnap: string | null; blocked: string[];
}
export interface Me { id: string; username: string; displayName: string; emoji: string; avatarUrl?: string | null; role: 'user' | 'admin'; banned: boolean; score: number }
