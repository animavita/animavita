import { StorageProvider } from '../../src/core/application/services/storage-provider.service';

export const createFakeStorage = (): jest.Mocked<StorageProvider> => ({
  getPresignedUrl: jest.fn(),
  getPresignedUrls: jest.fn(),
  deleteByUrls: jest.fn().mockResolvedValue(undefined),
});
