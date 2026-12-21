import { DeleteObjectsCommand, S3Client } from '@aws-sdk/client-s3';
import { S3StorageProvider } from './s3-storage-provider';

describe('S3StorageProvider.deleteByUrls', () => {
  const bucket = 'animavita-uploads';
  let send: jest.SpyInstance;

  const build = (endpoint?: string) => {
    process.env.AWS_ACCESS_KEY_ID = 'id';
    process.env.AWS_SECRET_ACCESS_KEY = 'secret';
    process.env.AWS_S3_BUCKET_NAME = bucket;
    process.env.AWS_REGION = 'us-east-1';
    if (endpoint) process.env.AWS_ENDPOINT = endpoint;
    else delete process.env.AWS_ENDPOINT;
    return new S3StorageProvider();
  };

  const deletedKeys = () =>
    send.mock.calls.flatMap(([command]) =>
      (command as DeleteObjectsCommand).input.Delete.Objects.map((o) => o.Key),
    );

  beforeEach(() => {
    send = jest
      .spyOn(S3Client.prototype, 'send')
      .mockResolvedValue({} as never);
  });

  afterEach(() => jest.restoreAllMocks());

  it('deletes the keys behind AWS-style URLs', async () => {
    await build().deleteByUrls([
      `https://${bucket}.s3.us-east-1.amazonaws.com/uploads/a.jpg`,
    ]);

    expect(deletedKeys()).toEqual(['uploads/a.jpg']);
  });

  it('deletes the keys behind path-style (LocalStack) URLs', async () => {
    await build('http://localhost:4566').deleteByUrls([
      `http://localhost:4566/${bucket}/uploads/b.jpg`,
    ]);

    expect(deletedKeys()).toEqual(['uploads/b.jpg']);
  });

  it('ignores URLs that are not ours, and sends nothing if none are', async () => {
    await build().deleteByUrls([
      'https://example.com/uploads/c.jpg',
      'not a url',
    ]);

    expect(send).not.toHaveBeenCalled();
  });

  it('sends at most 1000 keys per request', async () => {
    const urls = Array.from(
      { length: 1001 },
      (_, i) => `https://${bucket}.s3.us-east-1.amazonaws.com/uploads/${i}.jpg`,
    );

    await build().deleteByUrls(urls);

    expect(send).toHaveBeenCalledTimes(2);
  });
});
