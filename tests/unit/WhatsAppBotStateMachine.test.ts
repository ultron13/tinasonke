import { describe, expect, it } from 'vitest';
import { WhatsAppBotStateMachine } from '../../src/application/whatsapp/WhatsAppBotStateMachine';

describe('WhatsAppBotStateMachine', () => {
  it('walks farmer flow', () => {
    const machine = new WhatsAppBotStateMachine();
    const first = machine.handle({ provider: 'test', messageId: 'm1', from: '+271', body: 'hi', timestamp: new Date(), raw: {} }, null);
    expect(first.session.currentState).toBe('SELECT_ROLE');

    const second = machine.handle({ provider: 'test', messageId: 'm2', from: '+271', body: 'farmer', timestamp: new Date(), raw: {} }, first.session);
    expect(second.session.roleContext).toBe('FARMER');

    const third = machine.handle({ provider: 'test', messageId: 'm3', from: '+271', body: 'list produce', timestamp: new Date(), raw: {} }, second.session);
    expect(third.intent).toBe('LIST_PRODUCE');
  });

  it('supports human handoff', () => {
    const machine = new WhatsAppBotStateMachine();
    const result = machine.handle({ provider: 'test', messageId: 'm1', from: '+271', body: 'help agent', timestamp: new Date(), raw: {} }, null);
    expect(result.session.handoff).toBe(true);
    expect(result.intent).toBe('HANDOFF');
  });
});
