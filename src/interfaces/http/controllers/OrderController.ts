import { Request, Response, NextFunction } from 'express';
import { CreateOrderUseCase } from '../../../application/orders/CreateOrderUseCase';
import { InMemoryOrderRepository } from '../../../infrastructure/repositories/InMemoryRepositories';

export class OrderController {
  constructor(private readonly useCase = new CreateOrderUseCase(new InMemoryOrderRepository())) {}

  createOrder = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const order = await this.useCase.execute({
        buyerId: req.user?.id ?? req.body.buyerId,
        demandId: req.body.demandId,
        totalAmount: req.body.totalAmount,
        idempotencyKey: req.header('idempotency-key') ?? req.body.idempotencyKey
      });
      res.status(201).json({ order: order.data, correlationId: req.correlationId });
    } catch (error) {
      next(error);
    }
  };
}
