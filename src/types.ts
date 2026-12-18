export interface SnapContent { image?: string; bg: string; emoji?: string; caption?: string }
export interface AvatarConfig { skin: number; hair: number; hairColor: number; eyes: number; brows: number; mouth: number; glasses: number; top: number; topColor: number; bg: number }
export interface DiscoverPost { id: string; authorId: string; author: Friend; image: string; caption?: string; ts: number; likes: number; liked: boolean }
export interface Friend { id: string; name: string; username: string; emoji: string; avatarUrl?: string | null; avatarConfig?: AvatarConfig | null; color: string; streak: number; newSnap: boolean; unread: number }
export interface Message { id: string; friendId: string; from: 'me' | 'them'; ts: number; text?: string; snap?: SnapContent; ephemeral?: boolean; opened?: boolean; senderId?: string; media?: MediaInfo }
export interface StoryItem extends SnapContent { id: string; ts: number }
export interface Story { authorId: string; items: StoryItem[]; seen: boolean }
export interface Settings { sound: boolean; notifications: boolean }
export interface Profile { name: string; username: string; score: number; emoji: string; avatarUrl?: string | null; avatarConfig?: AvatarConfig | null }
export interface AppState {
  profile: Profile; settings: Settings; friends: Friend[]; suggestions: Friend[];
  messages: Message[]; stories: Story[]; lastSnap: string | null; blocked: string[]; groups: ChatGroup[];
}
export interface Me { id: string; username: string; displayName: string; emoji: string; avatarUrl?: string | null; avatarConfig?: AvatarConfig | null; role: 'user' | 'admin'; banned: boolean; score: number }
export interface MediaInfo { path: string; type: 'image' | 'video' | 'audio' | 'file'; name: string; size: number }
export interface ChatGroup { id: string; name: string; ownerId: string; members: Friend[]; unread?: number }
