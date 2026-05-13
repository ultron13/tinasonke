export type WhatsAppRole = 'FARMER' | 'BUYER' | 'FIELD_AGENT' | 'DRIVER' | 'OPS';

export interface WhatsAppSession {
  phoneNumber: string;
  currentState: string;
  roleContext?: WhatsAppRole;
  selectedOrganizationId?: string;
  temporaryPayload: Record<string, unknown>;
  lastInboundMessageId?: string;
  handoff: boolean;
  expiryTimestamp: number;
}

export interface InboundWhatsAppMessage {
  providerMessageId: string;
  from: string;
  body: string;
}

export interface BotResponse {
  session: WhatsAppSession;
  outboundText: string;
  integrationEventType: 'whatsapp.message.send.requested';
}

export class WhatsAppStateMachine {
  constructor(private readonly ttlSeconds: number) {}

  start(phoneNumber: string): WhatsAppSession {
    return {
      phoneNumber,
      currentState: 'IDENTIFY_CONTACT',
      temporaryPayload: {},
      handoff: false,
      expiryTimestamp: Date.now() + this.ttlSeconds * 1000
    };
  }

  process(session: WhatsAppSession | undefined, inbound: InboundWhatsAppMessage): BotResponse {
    const active = !session || session.expiryTimestamp < Date.now() ? this.start(inbound.from) : session;

    if (active.lastInboundMessageId === inbound.providerMessageId) {
      return { session: active, outboundText: 'We already received that message.', integrationEventType: 'whatsapp.message.send.requested' };
    }

    active.lastInboundMessageId = inbound.providerMessageId;
    active.expiryTimestamp = Date.now() + this.ttlSeconds * 1000;

    const text = inbound.body.trim().toLowerCase();

    if (text.includes('agent') || text.includes('human')) {
      active.handoff = true;
      active.currentState = 'HANDOFF_OR_DONE';
      return { session: active, outboundText: 'A FarmConnect operator will assist you shortly.', integrationEventType: 'whatsapp.message.send.requested' };
    }

    if (active.currentState === 'IDENTIFY_CONTACT') {
      active.currentState = 'SELECT_ROLE';
      return { session: active, outboundText: 'Welcome to FarmConnect SA. Reply FARMER or BUYER.', integrationEventType: 'whatsapp.message.send.requested' };
    }

    if (active.currentState === 'SELECT_ROLE') {
      if (text === 'farmer') {
        active.roleContext = 'FARMER';
        active.currentState = 'INTENT_MENU';
        return { session: active, outboundText: 'Farmer menu: LIST PRODUCE, CONFIRM COLLECTION, CHECK PAYOUT.', integrationEventType: 'whatsapp.message.send.requested' };
      }
      if (text === 'buyer') {
        active.roleContext = 'BUYER';
        active.currentState = 'INTENT_MENU';
        return { session: active, outboundText: 'Buyer menu: BROWSE PRICE, PLACE ORDER, TRACK DELIVERY, REPORT QUALITY.', integrationEventType: 'whatsapp.message.send.requested' };
      }
      return { session: active, outboundText: 'Please reply FARMER or BUYER.', integrationEventType: 'whatsapp.message.send.requested' };
    }

    return { session: active, outboundText: `Received: ${inbound.body}`, integrationEventType: 'whatsapp.message.send.requested' };
  }
}
