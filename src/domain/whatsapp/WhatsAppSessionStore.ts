import { WhatsAppSession } from './WhatsAppSession';

export interface WhatsAppSessionStore {
  get(phoneNumber: string): Promise<WhatsAppSession | null>;
  set(session: WhatsAppSession): Promise<void>;
  delete(phoneNumber: string): Promise<void>;
}
