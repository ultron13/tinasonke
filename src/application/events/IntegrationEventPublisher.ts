export interface IntegrationEvent {
  topic: string;
  payload: unknown;
  idempotencyKey: string;
  correlationId: string;
  causationId?: string;
}

export interface IntegrationEventPublisher {
  publish(event: IntegrationEvent): Promise<void>;
}
