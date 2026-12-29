import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ReportsController } from '../infra/controllers/reports.controller';
import FileReport from '../core/application/usecases/common/file-report/file-report';
import { EMAIL_SERVICE } from '../core/application/services/email.service';
import { ResendEmailService } from '../infra/services/resend-email.service';
import { ConsoleEmailService } from '../infra/services/console-email.service';

export const createEmailService = (config: ConfigService) => {
  const apiKey = config.get<string>('RESEND_API_KEY');

  if (apiKey) return new ResendEmailService(apiKey);

  if (config.get<string>('NODE_ENV') === 'production') {
    throw new Error('RESEND_API_KEY must be set in production');
  }

  return new ConsoleEmailService();
};

@Module({
  controllers: [ReportsController],
  providers: [
    FileReport,
    {
      provide: EMAIL_SERVICE,
      inject: [ConfigService],
      useFactory: createEmailService,
    },
  ],
})
export class ReportModule {}
