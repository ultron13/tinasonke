import { ProduceListingRepository } from '../../domain/supply/ProduceListingRepository';
import { ProduceListing } from '../../domain/supply/ProduceListing';
import { IntegrationEvent, IntegrationEventPublisher } from '../../application/events/IntegrationEventPublisher';
import { WhatsAppAuditRepository } from '../../application/whatsapp/ProcessInboundWhatsAppUseCase';
import { WhatsAppSessionStore } from '../../domain/whatsapp/WhatsAppSessionStore';
import { WhatsAppSession } from '../../domain/whatsapp/WhatsAppSession';
import { OrderRepository } from '../../application/orders/CreateOrderUseCase';
import { Order } from '../../domain/orders/Order';
import { LedgerRepository } from '../../application/payments/PostLedgerEntryUseCase';
import { LedgerPosting } from '../../domain/payments/Ledger';

export class InMemoryProduceListingRepository implements ProduceListingRepository {
  public listings = new Map<string, ProduceListing>();

  async findActiveByProduct(productId: string): Promise<ProduceListing[]> {
    return Array.from(this.listings.values()).filter((listing) => {
      const data = listing.data;
      return data.productId === productId && (data.status === 'ACTIVE' || data.status === 'RESERVED');
    });
  }

  async findById(id: string): Promise<ProduceListing | null> {
    return this.listings.get(id) ?? null;
  }

  async save(listing: ProduceListing): Promise<void> {
    this.listings.set(listing.data.id, listing);
  }
}

export class InMemoryIntegrationEventPublisher implements IntegrationEventPublisher {
  public events: IntegrationEvent[] = [];

  async publish(event: IntegrationEvent): Promise<void> {
    if (this.events.some((item) => item.idempotencyKey === event.idempotencyKey)) return;
    this.events.push(event);
  }
}

export class InMemoryWhatsAppAuditRepository implements WhatsAppAuditRepository {
  public rawWebhooks: unknown[] = [];
  public messages: unknown[] = [];

  async saveRawWebhook(input: { provider: string; signature?: string; payload: unknown; correlationId: string }): Promise<void> {
    this.rawWebhooks.push(input);
  }

  async saveMessage(input: { providerMessageId: string; direction: 'INBOUND' | 'OUTBOUND'; phone: string; body?: string }): Promise<void> {
    this.messages.push(input);
  }
}

export class InMemoryWhatsAppSessionStore implements WhatsAppSessionStore {
  public sessions = new Map<string, WhatsAppSession>();

  async get(phoneNumber: string): Promise<WhatsAppSession | null> {
    const session = this.sessions.get(phoneNumber);
    if (!session) return null;
    if (session.expiryTimestamp <= Math.floor(Date.now() / 1000)) {
      this.sessions.delete(phoneNumber);
      return null;
    }
    return session;
  }

  async set(session: WhatsAppSession): Promise<void> {
    this.sessions.set(session.phoneNumber, session);
  }

  async delete(phoneNumber: string): Promise<void> {
    this.sessions.delete(phoneNumber);
  }
}

export class InMemoryOrderRepository implements OrderRepository {
  public orders = new Map<string, Order>();

  async findByIdempotencyKey(idempotencyKey: string): Promise<Order | null> {
    return Array.from(this.orders.values()).find((order) => order.data.idempotencyKey === idempotencyKey) ?? null;
  }

  async save(order: Order): Promise<void> {
    this.orders.set(order.data.id, order);
  }
}

export class InMemoryLedgerRepository implements LedgerRepository {
  public postings = new Map<string, LedgerPosting>();

  async findByIdempotencyKey(idempotencyKey: string): Promise<LedgerPosting | null> {
    return this.postings.get(idempotencyKey) ?? null;
  }

  async save(posting: LedgerPosting): Promise<void> {
    this.postings.set(posting.entry.idempotencyKey, posting);
  }
}
