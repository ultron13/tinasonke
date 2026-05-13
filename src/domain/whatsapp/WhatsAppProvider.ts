export interface WhatsAppProvider {
  sendText(to: string, body: string): Promise<void>;
  sendTemplate(to: string, templateId: string, variables: Record<string, string>): Promise<void>;
  sendMedia(to: string, mediaUrl: string, caption?: string): Promise<void>;
  markRead(messageId: string): Promise<void>;
}

export interface InboundWhatsAppMessage {
  provider: string;
  messageId: string;
  from: string;
  body: string;
  timestamp: Date;
  raw: unknown;
}
