import { PresignedUrlRequest, PresignedUrlResponse } from '@animavita/types';

export const STORAGE_PROVIDER = 'StorageProvider';

export type { PresignedUrlRequest, PresignedUrlResponse };

export interface StorageProvider {
  getPresignedUrl(request?: PresignedUrlRequest): Promise<PresignedUrlResponse>;
  getPresignedUrls(
    requests: PresignedUrlRequest[],
  ): Promise<PresignedUrlResponse[]>;
  /** Deletes the files behind these URLs. URLs that aren't ours are ignored. */
  deleteByUrls(urls: string[]): Promise<void>;
}
