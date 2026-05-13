import { randomUUID } from 'crypto';

export interface IntegrationEvent {
  id: string;
  eventType: string;
  payload: unknown;
  idempotencyKey: string;
  retryCount: number;
  nextRetryAt: Date;
  status: 'PENDING' | 'PROCESSING' | 'DELIVERED' | 'DEAD_LETTER';
  correlationId: string;
  causationId?: string;
}

export class InMemoryOutbox {
  private readonly events: IntegrationEvent[] = [];

  enqueue(input: Omit<IntegrationEvent, 'id' | 'retryCount' | 'nextRetryAt' | 'status'>): IntegrationEvent {
    const existing = this.events.find((e) => e.idempotencyKey === input.idempotencyKey);
    if (existing) return existing;

    const event: IntegrationEvent = {
      id: randomUUID(),
      retryCount: 0,
      nextRetryAt: new Date(),
      status: 'PENDING',
      ...input
    };
    this.events.push(event);
    return event;
  }

  pending(): IntegrationEvent[] {
    return this.events.filter((e) => e.status === 'PENDING' && e.nextRetryAt <= new Date());
  }

  markDelivered(id: string): void {
    const event = this.events.find((e) => e.id === id);
    if (!event) throw new Error('Outbox event not found');
    event.status = 'DELIVERED';
  }
}
