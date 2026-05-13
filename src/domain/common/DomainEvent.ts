export interface DomainEvent<TPayload = unknown> {
  eventName: string;
  eventVersion: number;
  streamId: string;
  streamType: string;
  sequence: number;
  payload: TPayload;
  correlationId: string;
  causationId?: string;
  occurredAt: Date;
}
