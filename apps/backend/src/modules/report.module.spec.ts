import { ConfigService } from '@nestjs/config';
import { createEmailService } from './report.module';
import { ResendEmailService } from '../infra/services/resend-email.service';
import { ConsoleEmailService } from '../infra/services/console-email.service';

const configWith = (env: Record<string, string>) =>
  ({ get: (key: string) => env[key] } as unknown as ConfigService);

describe('createEmailService', () => {
  it('sends through Resend when an API key is set', () => {
    expect(
      createEmailService(configWith({ RESEND_API_KEY: 'key' })),
    ).toBeInstanceOf(ResendEmailService);
  });

  it('logs emails to the console without a key outside production', () => {
    expect(
      createEmailService(configWith({ NODE_ENV: 'development' })),
    ).toBeInstanceOf(ConsoleEmailService);
  });

  it('refuses to start in production without a key', () => {
    expect(() =>
      createEmailService(configWith({ NODE_ENV: 'production' })),
    ).toThrow('RESEND_API_KEY must be set in production');
  });
});
