export interface CapsuleRecord {
  id: string;
  slug: string;
  title: string;
  max_shots: number;
  reveal_at: string;
  created_by: string;
  created_at: string;
  has_pin?: boolean;
}

export interface PhotoRecord {
  id: string;
  capsule_id: string;
  guest_id: string;
  guest_name: string;
  r2_key: string;
  audio_r2_key?: string | null;
  caption?: string | null;
  reactions?: Record<string, number> | null;
  created_at: string;
}

export interface HostParticipantStat {
  guestName: string;
  count: number;
  lastShotAt: string;
}

export interface CapsuleDetailsResponse {
  capsule: CapsuleRecord;
  serverNow: string;
  isRevealed: boolean;
  totalPhotos: number;
  participantCount: number;
  guestShotsUsed: number;
  participants?: HostParticipantStat[];
}

export interface RevealedPhoto {
  id: string;
  guestId: string;
  guestName: string;
  url: string;
  audioUrl?: string | null;
  mediaType?: "image" | "video";
  filmLabel?: string;
  caption?: string | null;
  reactions?: Record<string, number>;
  myReactions?: string[];
  createdAt: string;
}

export interface RecentCapsuleEntry {
  slug: string;
  title: string;
  revealAt: string;
  createdBy: string;
  visitedAt: string;
}

export interface RevealedGalleryResponse {
  capsule: CapsuleRecord;
  serverNow: string;
  totalPhotos: number;
  participantCount: number;
  photos: RevealedPhoto[];
}

export interface GuestIdentity {
  guestId: string;
  guestName: string;
}
