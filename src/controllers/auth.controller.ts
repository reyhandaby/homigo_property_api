import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';

export class AuthController {
  private authService = new AuthService();
  private ensure(body: any, keys: string[], msg: string) {
    for (const k of keys) { if (!body?.[k]) return msg; }
    return null;
  }

  constructor() {
    this.register = this.register.bind(this);
    this.login = this.login.bind(this);
    this.registerEmail = this.registerEmail.bind(this);
    this.verifyEmail = this.verifyEmail.bind(this);
    this.resendVerification = this.resendVerification.bind(this);
    this.resetPasswordRequest = this.resetPasswordRequest.bind(this);
    this.resetPasswordConfirm = this.resetPasswordConfirm.bind(this);
    this.socialLogin = this.socialLogin.bind(this);
  }

  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password, role } = req.body;
      const err = this.ensure(req.body, ['name', 'email', 'password'], 'Nama, email, dan password wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      const user = await this.authService.register({ name, email, password, role });
      res.status(201).json({ success: true, message: 'Registrasi sukses', user });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const err = this.ensure(req.body, ['email', 'password'], 'Email dan password wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      const { token, user } = await this.authService.login({ email, password });
      res.status(200).json({ success: true, message: 'Login sukses', token, user });
    } catch (error) {
      next(error);
    }
  }

  async registerEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, role } = req.body;
      const err = this.ensure(req.body, ['name', 'email'], 'Nama dan email wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      await this.authService.registerEmail({ name, email, role });
      res.status(201).json({ success: true, message: 'Registrasi email berhasil. Cek email untuk verifikasi.' });
    } catch (error) {
      next(error);
    }
  }

  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, password } = req.body;
      const err = this.ensure(req.body, ['token', 'password'], 'Token dan password wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      await this.authService.verifyEmailAndSetPassword({ token, password });
      res.status(200).json({ success: true, message: 'Verifikasi email dan set password berhasil' });
    } catch (error) {
      next(error);
    }
  }

  async resendVerification(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;
      const err = this.ensure(req.body, ['email'], 'Email wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      await this.authService.resendVerification({ email });
      res.status(200).json({ success: true, message: 'Email verifikasi telah dikirim ulang' });
    } catch (error) {
      next(error);
    }
  }

  async resetPasswordRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;
      const err = this.ensure(req.body, ['email'], 'Email wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      await this.authService.resetPasswordRequest({ email });
      res.status(200).json({ success: true, message: 'Link reset password telah dikirim ke email' });
    } catch (error) {
      next(error);
    }
  }

  async resetPasswordConfirm(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, password } = req.body;
      const err = this.ensure(req.body, ['token', 'password'], 'Token dan password baru wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      await this.authService.resetPasswordConfirm({ token, password });
      res.status(200).json({ success: true, message: 'Reset password berhasil' });
    } catch (error) {
      next(error);
    }
  }

  async socialLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const { provider, email, name, role, profile_pic_url } = req.body;
      const err = this.ensure(req.body, ['provider', 'email'], 'Provider dan email wajib diisi');
      if (err) return res.status(400).json({ success: false, message: err });
      const { token, user } = await this.authService.socialLogin({ provider, email, name, role, profile_pic_url });
      res.status(200).json({ success: true, message: 'Login sosial sukses', token, user });
    } catch (error) {
      next(error);
    }
  }
}
