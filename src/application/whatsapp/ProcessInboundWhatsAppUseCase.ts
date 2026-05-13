import crypto from 'crypto';
import { InboundWhatsAppMessage } from '../../domain/whatsapp/WhatsAppProvider';
import { WhatsAppSessionStore } from '../../domain/whatsapp/WhatsAppSessionStore';
import { UnauthorizedError } from '../../shared/errors';
import { env } from '../../infrastructure/config/env';
import { IntegrationEventPublisher } from '../events/IntegrationEventPublisher';
import { WhatsAppBotStateMachine } from './WhatsAppBotStateMachine';

export interface WhatsAppAuditRepository {
  saveRawWebhook(input: { provider: string; signature?: string; payload: unknown; correlationId: string }): Promise<void>;
  saveMessage(input: { providerMessageId: string; direction: 'INBOUND' | 'OUTBOUND'; phone: string; body?: string }): Promise<void>;
}

export class ProcessInboundWhatsAppUseCase {
  constructor(
    private readonly sessions: WhatsAppSessionStore,
    private readonly audit: WhatsAppAuditRepository,
    private readonly events: IntegrationEventPublisher,
    private readonly stateMachine = new WhatsAppBotStateMachine()
  ) {}

  async execute(input: {
    signature?: string;
    rawBody: string;
    payload: unknown;
    normalized: InboundWhatsAppMessage;
    correlationId: string;
  }): Promise<{ replies: string[] }> {
    this.verifySignature(input.rawBody, input.signature);
    await this.audit.saveRawWebhook({
      provider: input.normalized.provider,
      signature: input.signature,
      payload: input.payload,
      correlationId: input.correlationId
    });
    await this.audit.saveMessage({
      providerMessageId: input.normalized.messageId,
      direction: 'INBOUND',
      phone: input.normalized.from,
      body: input.normalized.body
    });

    const existing = await this.sessions.get(input.normalized.from);
    const transition = this.stateMachine.handle(input.normalized, existing);
    await this.sessions.set(transition.session);

    for (const reply of transition.replies) {
      await this.audit.saveMessage({
        providerMessageId: `out-${input.normalized.messageId}-${reply.slice(0, 8)}`,
        direction: 'OUTBOUND',
        phone: input.normalized.from,
        body: reply
      });
      await this.events.publish({
        topic: 'whatsapp.message.send.requested',
        payload: { to: input.normalized.from, body: reply },
        idempotencyKey: `wa-send-${input.normalized.messageId}-${reply}`,
        correlationId: input.correlationId,
        causationId: input.normalized.messageId
      });
    }

    return { replies: transition.replies };
  }

  private verifySignature(rawBody: string, signature?: string): void {
    if (env.NODE_ENV === 'test' && !signature) return;
    const expected = crypto.createHmac('sha256', env.WHATSAPP_WEBHOOK_SECRET).update(rawBody).digest('hex');
    if (!signature || signature !== expected) {
      throw new UnauthorizedError('Invalid WhatsApp webhook signature');
    }
  }
}
