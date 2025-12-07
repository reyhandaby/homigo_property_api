import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';

export class UserController {
  private userService = new UserService();

  constructor() {
    this.getMe = this.getMe.bind(this);
    this.updateMe = this.updateMe.bind(this);
  }

  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = res.locals.payload as any;
      const user = await this.userService.getMe(Number(payload.sub));
      res.status(200).json({ success: true, user });
    } catch (error) {
      next(error);
    }
  }

  async updateMe(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = res.locals.payload as any;
      const { name, email, password, profile_pic_name, profile_pic_base64 } = req.body;
      const user = await this.userService.updateMe({
        userId: Number(payload.sub),
        name,
        email,
        password,
        profile_pic_name,
        profile_pic_base64,
      });
      res.status(200).json({ success: true, message: 'Profil berhasil diperbarui', user });
    } catch (error) {
      next(error);
    }
  }
}
