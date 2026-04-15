import api from './api-client';
import { API_ENDPOINTS } from '@shared/constants';
import { User, File as FileType, PaginatedResponse } from '@shared/types';

export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, { email, password });
    return response.data;
  },

  register: async (email: string, password: string, name: string) => {
    const response = await api.post(API_ENDPOINTS.AUTH.REGISTER, { email, password, name });
    return response.data;
  },

  logout: async () => {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGOUT);
    return response.data;
  },

  googleAuth: async (token: string) => {
    const response = await api.post(API_ENDPOINTS.AUTH.GOOGLE, { token });
    return response.data;
  },

  refresh: async (refreshToken: string) => {
    const response = await api.post(API_ENDPOINTS.AUTH.REFRESH, { refreshToken });
    return response.data;
  },
};

export const filesApi = {
  list: async (page = 1, limit = 20) => {
    const response = await api.get<PaginatedResponse<FileType>>(
      `${API_ENDPOINTS.FILES.LIST}?page=${page}&limit=${limit}`
    );
    return response.data;
  },

  get: async (id: string) => {
    const response = await api.get<FileType>(API_ENDPOINTS.FILES.GET.replace(':id', id));
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(API_ENDPOINTS.FILES.DELETE.replace(':id', id));
    return response.data;
  },

  download: async (id: string) => {
    const response = await api.get(API_ENDPOINTS.FILES.DOWNLOAD.replace(':id', id), {
      responseType: 'blob',
    });
    return response.data;
  },
};

export const uploadApi = {
  initiate: async (fileName: string, fileSize: number, mimeType: string) => {
    const response = await api.post(API_ENDPOINTS.UPLOAD.INITIATE, {
      fileName,
      fileSize,
      mimeType,
    });
    return response.data;
  },

  uploadChunk: async (
    sessionId: string,
    chunkIndex: number,
    chunk: Blob,
    onProgress?: (progress: number) => void
  ) => {
    const formData = new FormData();
    formData.append('chunk', chunk);
    formData.append('sessionId', sessionId);
    formData.append('chunkIndex', chunkIndex.toString());

    const response = await api.post(API_ENDPOINTS.UPLOAD.CHUNK, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      },
    });
    return response.data;
  },

  complete: async (sessionId: string) => {
    const response = await api.post(API_ENDPOINTS.UPLOAD.COMPLETE, { sessionId });
    return response.data;
  },

  cancel: async (sessionId: string) => {
    const response = await api.post(API_ENDPOINTS.UPLOAD.CANCEL, { sessionId });
    return response.data;
  },
};

export const userApi = {
  getProfile: async () => {
    const response = await api.get<User>(API_ENDPOINTS.USER.PROFILE);
    return response.data;
  },

  getStorage: async () => {
    const response = await api.get(API_ENDPOINTS.USER.STORAGE);
    return response.data;
  },
};
