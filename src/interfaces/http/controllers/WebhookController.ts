import { Request, Response, NextFunction } from 'express';
import {
  InMemoryIntegrationEventPublisher,
  InMemoryWhatsAppAuditRepository,
  InMemoryWhatsAppSessionStore
} from '../../../infrastructure/repositories/InMemoryRepositories';
import { ProcessInboundWhatsAppUseCase } from '../../../application/whatsapp/ProcessInboundWhatsAppUseCase';

export class WebhookController {
  constructor(
    private readonly whatsappUseCase = new ProcessInboundWhatsAppUseCase(
      new InMemoryWhatsAppSessionStore(),
      new InMemoryWhatsAppAuditRepository(),
      new InMemoryIntegrationEventPublisher()
    )
  ) {}

  whatsapp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = req.body;
      const normalized = {
        provider: payload.provider ?? 'test',
        messageId: payload.messageId,
        from: payload.from,
        body: payload.body,
        timestamp: payload.timestamp ? new Date(payload.timestamp) : new Date(),
        raw: payload
      };
      const result = await this.whatsappUseCase.execute({
        signature: req.header('x-whatsapp-signature') ?? undefined,
        rawBody: req.rawBody ?? JSON.stringify(payload),
        payload,
        normalized,
        correlationId: req.correlationId
      });
      res.status(202).json({ accepted: true, replies: result.replies, correlationId: req.correlationId });
    } catch (error) {
      next(error);
    }
  };

  payment = (_req: Request, res: Response): void => {
    res.status(202).json({ accepted: true });
  };
}
