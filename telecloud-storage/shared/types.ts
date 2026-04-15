export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  provider: 'google' | 'email';
  createdAt: Date;
  storageUsed: number;
}

export interface File {
  id: string;
  userId: string;
  name: string;
  size: number;
  mimeType: string;
  chunkCount: number;
  chunkFileIds: string[];
  uploadedAt: Date;
  lastAccessed?: Date;
}

export interface Chunk {
  id: string;
  fileId: string;
  index: number;
  telegramFileId: string;
  size: number;
}

export interface UploadSession {
  id: string;
  userId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  chunksUploaded: number;
  totalChunks: number;
  status: 'pending' | 'uploading' | 'completed' | 'failed';
  createdAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
