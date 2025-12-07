import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express-serve-static-core';
import { OrderController } from '../controllers/order.controller';
import { JwtVerify } from '../middlewares/jwt-verify.middleware';

export class OrderRouter {
  private router: Router;
  private controller: OrderController;

  constructor() {
    this.router = Router();
    this.controller = new OrderController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.post('/', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.create(req, res, next);
    });
    this.router.get('/my', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.mine(req, res, next);
    });
  }

  getRouter(): Router {
    return this.router;
  }
}
