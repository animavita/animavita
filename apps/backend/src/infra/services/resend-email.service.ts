import { Resend } from 'resend';
import {
  EmailMessage,
  EmailService,
} from '../../core/application/services/email.service';

const SENDER = 'Animavita <reports@animavita.pet>';

export class ResendEmailService implements EmailService {
  private readonly resend: Resend;

  constructor(apiKey: string) {
    this.resend = new Resend(apiKey);
  }

  async send({ to, subject, text }: EmailMessage): Promise<void> {
    const { error } = await this.resend.emails.send({
      from: SENDER,
      to,
      subject,
      text,
    });

    if (error) {
      throw new Error(`Resend rejected the email: ${error.message}`);
    }
  }
}
