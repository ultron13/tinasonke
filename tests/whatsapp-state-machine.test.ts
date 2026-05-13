import { WhatsAppStateMachine } from '../src/application/whatsapp/whatsapp-state-machine';

describe('WhatsAppStateMachine', () => {
  it('starts contact identification and role selection', () => {
    const machine = new WhatsAppStateMachine(1800);
    const first = machine.process(undefined, { providerMessageId: 'm1', from: '+27123456789', body: 'Hi' });

    expect(first.session.currentState).toBe('SELECT_ROLE');
    expect(first.outboundText).toContain('FARMER');

    const second = machine.process(first.session, { providerMessageId: 'm2', from: '+27123456789', body: 'farmer' });
    expect(second.session.roleContext).toBe('FARMER');
    expect(second.outboundText).toContain('LIST PRODUCE');
  });

  it('supports human handoff', () => {
    const machine = new WhatsAppStateMachine(1800);
    const response = machine.process(undefined, { providerMessageId: 'm1', from: '+27123456789', body: 'human agent' });

    expect(response.session.handoff).toBe(true);
  });
});
