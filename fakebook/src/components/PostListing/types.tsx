export interface Comment {
  id: string;
  username: string;
  text: string;
  createdAt?: string;
  profilePictureUrl?: string;
  like?: number;
  likedBy?: string[];
}

export interface Post {
  id: string;
  username: string;
  text: string;
  createdAt?: string;
  imageBase64?: string | null;
  videoBase64?: string | null;
  groupId?: string;
  /** Újraosztás: a megosztott poszt láncának gyökéreleme az API válaszában */
  originalPostId?: string | null;
  sharedOriginal?: Post | null;
  likedBy?: string[];
  like?: number;
  shares?: number;
  comments?: Comment[];
  profilePictureUrl?: string;
}