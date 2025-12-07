import { Request, Response, NextFunction } from 'express';
import { OrderService } from '../services/order.service';

export class OrderController {
  private svc = new OrderService();

  constructor() {
    this.create = this.create.bind(this);
    this.mine = this.mine.bind(this);
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = res.locals.payload as any;
      const { room_id, start_date, end_date } = req.body;
      const order = await this.svc.create({
        userId: Number(payload.sub),
        roomId: Number(room_id),
        startDate: String(start_date),
        endDate: String(end_date),
      });
      res.status(201).json({ success: true, order });
    } catch (error) {
      next(error);
    }
  }

  async mine(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = res.locals.payload as any;
      const orders = await this.svc.listMine(Number(payload.sub));
      res.status(200).json({ success: true, orders });
    } catch (error) {
      next(error);
    }
  }
}
