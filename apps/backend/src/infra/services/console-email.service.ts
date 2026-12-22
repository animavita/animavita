import { Logger } from '@nestjs/common';
import {
  EmailMessage,
  EmailService,
} from '../../core/application/services/email.service';

export class ConsoleEmailService implements EmailService {
  private readonly logger = new Logger(ConsoleEmailService.name);

  async send({ to, subject, text }: EmailMessage): Promise<void> {
    this.logger.log(`To: ${to}\nSubject: ${subject}\n\n${text}`);
  }
}
