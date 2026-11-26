export interface CapsuleRecord {
  id: string;
  slug: string;
  title: string;
  max_shots: number;
  reveal_at: string;
  created_by: string;
  created_at: string;
}

export interface PhotoRecord {
  id: string;
  capsule_id: string;
  guest_id: string;
  guest_name: string;
  r2_key: string;
  created_at: string;
}

export interface CapsuleDetailsResponse {
  capsule: CapsuleRecord;
  serverNow: string;
  isRevealed: boolean;
  totalPhotos: number;
  participantCount: number;
  guestShotsUsed: number;
}

export interface RevealedPhoto {
  id: string;
  guestId: string;
  guestName: string;
  url: string;
  mediaType?: "image" | "video";
  filmLabel?: string;
  createdAt: string;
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
