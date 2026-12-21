import {
  EmailMessage,
  EmailService,
} from '../../core/application/services/email.service';

const RESEND_URL = 'https://api.resend.com/emails';
const SENDER = 'Animavita <reports@animavita.pet>';

export class ResendEmailService implements EmailService {
  constructor(private readonly apiKey: string) {}

  async send({ to, subject, text }: EmailMessage): Promise<void> {
    const response = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: SENDER, to, subject, text }),
    });

    if (!response.ok) {
      throw new Error(
        `Resend rejected the email (${
          response.status
        }): ${await response.text()}`,
      );
    }
  }
}
