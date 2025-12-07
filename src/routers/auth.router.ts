import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express-serve-static-core';
import { AuthController } from '../controllers/auth.controller';

export class AuthRouter {
  private router: Router;
  private controller: AuthController;

  constructor() {
    this.router = Router();
    this.controller = new AuthController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.post('/register', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.register(req, res, next);
    });
    this.router.post('/register-email', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.registerEmail(req, res, next);
    });
    this.router.post('/verify', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.verifyEmail(req, res, next);
    });
    this.router.post('/resend-verification', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.resendVerification(req, res, next);
    });
    this.router.post('/login', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.login(req, res, next);
    });
    this.router.post('/social', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.socialLogin(req, res, next);
    });
    this.router.post('/reset-password', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.resetPasswordRequest(req, res, next);
    });
    this.router.post('/reset-password/confirm', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.resetPasswordConfirm(req, res, next);
    });
  }

  getRouter(): Router {
    return this.router;
  }
}
