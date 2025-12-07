import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express-serve-static-core';
import { UserController } from '../controllers/user.controller';
import { JwtVerify } from '../middlewares/jwt-verify.middleware';

export class UserRouter {
  private router: Router;
  private controller: UserController;

  constructor() {
    this.router = Router();
    this.controller = new UserController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get('/me', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.getMe(req, res, next);
    });
    this.router.put('/me', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.updateMe(req, res, next);
    });
  }

  getRouter(): Router {
    return this.router;
  }
}
