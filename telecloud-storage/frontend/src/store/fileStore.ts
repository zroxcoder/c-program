import { create } from 'zustand';
import { File } from '@shared/types';

interface FileState {
  files: File[];
  selectedFiles: string[];
  isLoading: boolean;
  setFiles: (files: File[]) => void;
  addFile: (file: File) => void;
  removeFile: (id: string) => void;
  updateFile: (id: string, data: Partial<File>) => void;
  toggleSelectFile: (id: string) => void;
  clearSelection: () => void;
  setLoading: (loading: boolean) => void;
}

export const useFileStore = create<FileState>((set) => ({
  files: [],
  selectedFiles: [],
  isLoading: false,
  setFiles: (files) => set({ files }),
  addFile: (file) =>
    set((state) => ({ files: [file, ...state.files] })),
  removeFile: (id) =>
    set((state) => ({
      files: state.files.filter((f) => f.id !== id),
      selectedFiles: state.selectedFiles.filter((fid) => fid !== id),
    })),
  updateFile: (id, data) =>
    set((state) => ({
      files: state.files.map((f) => (f.id === id ? { ...f, ...data } : f)),
    })),
  toggleSelectFile: (id) =>
    set((state) => ({
      selectedFiles: state.selectedFiles.includes(id)
        ? state.selectedFiles.filter((fid) => fid !== id)
        : [...state.selectedFiles, id],
    })),
  clearSelection: () => set({ selectedFiles: [] }),
  setLoading: (loading) => set({ isLoading: loading }),
}));
