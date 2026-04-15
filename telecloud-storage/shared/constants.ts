// Chunk size: 45MB (leaving margin for Telegram's 50MB limit)
export const CHUNK_SIZE = 45 * 1024 * 1024; // 45MB in bytes

// API endpoints
export const API_BASE_URL = '/api';
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    GOOGLE: '/auth/google',
  },
  FILES: {
    LIST: '/files',
    GET: '/files/:id',
    DELETE: '/files/:id',
    DOWNLOAD: '/files/:id/download',
  },
  UPLOAD: {
    INITIATE: '/upload/initiate',
    CHUNK: '/upload/chunk',
    COMPLETE: '/upload/complete',
    CANCEL: '/upload/cancel',
  },
  USER: {
    PROFILE: '/user/profile',
    STORAGE: '/user/storage',
  },
} as const;

// Storage limits
export const MAX_FILE_SIZE = 10 * 1024 * 1024 * 1024; // 10GB
export const MAX_STORAGE_PER_USER = 100 * 1024 * 1024 * 1024; // 100GB

// Telegram configuration
export const TELEGRAM = {
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  SAFE_CHUNK_SIZE: CHUNK_SIZE,
  API_BASE: 'https://api.telegram.org/bot',
} as const;

// Cloudflare configuration
export const CLOUDFLARE = {
  WORKER_TIMEOUT: 30000, // 30s
  MAX_MEMORY: 128 * 1024 * 1024, // 128MB
  DAILY_REQUEST_LIMIT: 100000,
} as const;

// UI constants
export const UI = {
  TOAST_DURATION: 5000,
  PROGRESS_UPDATE_INTERVAL: 100,
  FILE_PREVIEW_MAX_SIZE: 5 * 1024 * 1024, // 5MB for preview
} as const;

// Supported file types for preview
export const PREVIEWABLE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'video/mp4',
] as const;
