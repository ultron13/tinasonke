import { InboundWhatsAppMessage } from '../../domain/whatsapp/WhatsAppProvider';
import { WhatsAppSession } from '../../domain/whatsapp/WhatsAppSession';
import { env } from '../../infrastructure/config/env';

export interface BotTransition {
  session: WhatsAppSession;
  replies: string[];
  intent?: 'LIST_PRODUCE' | 'PLACE_ORDER' | 'TRACK_DELIVERY' | 'REPORT_QUALITY' | 'HANDOFF';
}

export class WhatsAppBotStateMachine {
  handle(message: InboundWhatsAppMessage, existing: WhatsAppSession | null): BotTransition {
    const now = Math.floor(Date.now() / 1000);
    const expired = existing && existing.expiryTimestamp <= now;
    const body = message.body.trim().toLowerCase();

    let session: WhatsAppSession =
      !existing || expired
        ? {
            phoneNumber: message.from,
            currentState: 'IDENTIFY_CONTACT',
            temporaryPayload: {},
            handoff: false,
            expiryTimestamp: now + env.WHATSAPP_SESSION_TTL_SECONDS
          }
        : { ...existing, temporaryPayload: { ...existing.temporaryPayload } };

    session.lastInboundMessageId = message.messageId;
    session.expiryTimestamp = now + env.WHATSAPP_SESSION_TTL_SECONDS;

    if (body.includes('agent') || body.includes('help')) {
      session.currentState = 'HANDOFF_OR_DONE';
      session.handoff = true;
      return { session, replies: ['A FarmConnect operator will assist you shortly.'], intent: 'HANDOFF' };
    }

    if (session.currentState === 'IDENTIFY_CONTACT') {
      session.currentState = 'SELECT_ROLE';
      return { session, replies: ['Welcome to FarmConnect SA. Reply FARMER or BUYER.'] };
    }

    if (session.currentState === 'SELECT_ROLE') {
      if (body.includes('farmer')) {
        session.roleContext = 'FARMER';
        session.currentState = 'INTENT_MENU';
        return { session, replies: ['Farmer menu: reply LIST PRODUCE, CONFIRM COLLECTION, or PAYOUT.'] };
      }
      if (body.includes('buyer')) {
        session.roleContext = 'BUYER';
        session.currentState = 'INTENT_MENU';
        return { session, replies: ['Buyer menu: reply PRICE, ORDER, TRACK, or QUALITY.'] };
      }
      return { session, replies: ['Please reply FARMER or BUYER.'] };
    }

    if (session.currentState === 'INTENT_MENU') {
      if (session.roleContext === 'FARMER' && body.includes('list')) {
        session.currentState = 'FLOW_STATE';
        session.temporaryPayload.flow = 'LIST_PRODUCE';
        return { session, replies: ['Please send product, grade, quantity kg, price/kg. Example: Tomatoes A 500 8.50'], intent: 'LIST_PRODUCE' };
      }
      if (session.roleContext === 'BUYER' && body.includes('order')) {
        session.currentState = 'FLOW_STATE';
        session.temporaryPayload.flow = 'PLACE_ORDER';
        return { session, replies: ['Please send product, quantity kg, max price/kg, delivery date.'], intent: 'PLACE_ORDER' };
      }
      if (session.roleContext === 'BUYER' && body.includes('track')) {
        return { session, replies: ['Please send your order number to track delivery.'], intent: 'TRACK_DELIVERY' };
      }
      if (session.roleContext === 'BUYER' && body.includes('quality')) {
        return { session, replies: ['Please describe the quality issue and upload photos.'], intent: 'REPORT_QUALITY' };
      }
      return { session, replies: ['Menu not recognised. Reply HELP for handoff.'] };
    }

    if (session.currentState === 'FLOW_STATE') {
      session.currentState = 'CONFIRMATION';
      session.temporaryPayload.lastPayload = message.body;
      return { session, replies: ['Captured. Reply YES to confirm or HELP for operator.'] };
    }

    if (session.currentState === 'CONFIRMATION') {
      if (body === 'yes') {
        session.currentState = 'HANDOFF_OR_DONE';
        return { session, replies: ['Confirmed. FarmConnect will notify you of the next step.'] };
      }
      return { session, replies: ['Not confirmed. Reply YES or HELP.'] };
    }

    return { session, replies: ['Session complete. Reply MENU to start again.'] };
  }
}
