import { CHUNK_SIZE } from '@shared/constants';

export interface ChunkInfo {
  index: number;
  start: number;
  end: number;
  size: number;
}

/**
 * Split a file into chunks
 */
export function splitFileIntoChunks(file: File): ChunkInfo[] {
  const chunks: ChunkInfo[] = [];
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    chunks.push({
      index: i,
      start,
      end,
      size: end - start,
    });
  }

  return chunks;
}

/**
 * Get a specific chunk from a file
 */
export function getFileChunk(file: File, chunkInfo: ChunkInfo): Blob {
  return file.slice(chunkInfo.start, chunkInfo.end);
}

/**
 * Merge chunks back into a single blob
 */
export async function mergeChunks(chunks: Blob[]): Promise<Blob> {
  return new Blob(chunks);
}

/**
 * Calculate upload progress
 */
export function calculateUploadProgress(
  uploadedChunks: number,
  totalChunks: number
): number {
  if (totalChunks === 0) return 0;
  return Math.round((uploadedChunks / totalChunks) * 100);
}

/**
 * Validate file before upload
 */
export function validateFile(
  file: File,
  maxSize: number
): { valid: boolean; error?: string } {
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File size exceeds maximum limit of ${formatBytes(maxSize)}`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'File is empty',
    };
  }

  return { valid: true };
}

function formatBytes(bytes: number): string {
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  if (bytes === 0) return '0 Bytes';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
}
