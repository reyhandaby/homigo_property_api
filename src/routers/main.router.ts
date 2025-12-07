import { SampleRouter } from './sample.router';
import { AuthRouter } from './auth.router';
import { Router } from 'express';
import { UserRouter } from './user.router';
import { PropertyRouter } from './property.router';
import { OrderRouter } from './order.router';

export class MainRouter {
  private router: Router;
  private sampleRouter: SampleRouter;
  private authRouter: AuthRouter;
  private userRouter: UserRouter;
  private propertyRouter: PropertyRouter;
  private orderRouter: OrderRouter;

  constructor() {
    this.router = Router();
    this.sampleRouter = new SampleRouter();
    this.authRouter = new AuthRouter();
    this.userRouter = new UserRouter();
    this.propertyRouter = new PropertyRouter();
    this.orderRouter = new OrderRouter();

    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.use('/api/samples', this.sampleRouter.getRouter());
    this.router.use('/api/auth', this.authRouter.getRouter());
    this.router.use('/api/users', this.userRouter.getRouter());
    this.router.use('/api/properties', this.propertyRouter.getRouter());
    this.router.use('/api/orders', this.orderRouter.getRouter());
  }

  public getRouter(): Router {
    return this.router;
  }
}
