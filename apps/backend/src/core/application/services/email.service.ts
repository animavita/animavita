export const EMAIL_SERVICE = 'EMAIL_SERVICE';

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
};

export interface EmailService {
  send(message: EmailMessage): Promise<void>;
}
