import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express-serve-static-core';
import { PropertyController } from '../controllers/property.controller';
import { JwtVerify } from '../middlewares/jwt-verify.middleware';

export class PropertyRouter {
  private router: Router;
  private controller: PropertyController;

  constructor() {
    this.router = Router();
    this.controller = new PropertyController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get('/', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.list(req, res, next);
    });
    this.router.get('/cities', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.cities(req, res, next);
    });
    this.router.get('/categories', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.categories(req, res, next);
    });
    this.router.get('/categories/full', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.categoriesFull(req, res, next);
    });
    this.router.post('/categories', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.createCategory(req, res, next);
    });
    this.router.put('/categories/:id', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.updateCategory(req, res, next);
    });
    this.router.delete('/categories/:id', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.deleteCategory(req, res, next);
    });
    this.router.get('/my', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.my(req, res, next);
    });
    this.router.post('/', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.create(req, res, next);
    });
    this.router.put('/:id', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.update(req, res, next);
    });
    this.router.delete('/:id', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.remove(req, res, next);
    });
    this.router.post('/:id/rooms', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.createRoom(req, res, next);
    });
    this.router.put('/:id/rooms/:roomId', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.updateRoom(req, res, next);
    });
    this.router.delete('/:id/rooms/:roomId', JwtVerify.verifyToken(process.env.JWT_SECRET_KEY!), (req: Request, res: Response, next: NextFunction) => {
      void this.controller.deleteRoom(req, res, next);
    });
    this.router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
      void this.controller.detail(req, res, next);
    });
  }

  getRouter(): Router {
    return this.router;
  }
}
