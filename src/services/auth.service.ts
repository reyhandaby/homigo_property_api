import { UserRole } from '../generated/prisma';
import { prisma } from '../utils/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/app.error';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/email';

// Prisma client is provided by utils/prisma to ensure env is loaded

type SafeUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  verified: boolean;
  profile_pic: string | null;
  created_at: Date;
};

export class AuthService {
  async register(params: { name: string; email: string; password: string; role?: UserRole }): Promise<SafeUser> {
    const { name, email, password, role = 'user' } = params;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppError('Email sudah terdaftar', 400);

    const password_hash = await bcrypt.hash(password, 10);

    const created = await prisma.user.create({
      data: { name, email, password_hash, role },
      select: { id: true, name: true, email: true, role: true, verified: true, profile_pic: true, created_at: true },
    });

    return created;
  }

  async login(params: { email: string; password: string }): Promise<{ token: string; user: SafeUser }> {
    const { email, password } = params;
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, role: true, verified: true, profile_pic: true, created_at: true, password_hash: true },
    });

    if (!user || !user.password_hash) throw new AppError('Email atau password salah', 401);

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) throw new AppError('Email atau password salah', 401);

    const secret = process.env.JWT_SECRET_KEY!;
    const token = jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn: '7d' });

    const { password_hash, ...safe } = user as any;
    return { token, user: safe };
  }

  async registerEmail(params: { name: string; email: string; role?: UserRole }): Promise<void> {
    const { name, email, role = 'user' } = params;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppError('Email sudah terdaftar', 400);

    const created = await prisma.user.create({
      data: { name, email, role, verified: false },
      select: { id: true, email: true }
    });

    const token = await this.createEmailVerificationToken(created.id);
    await sendVerificationEmail(created.email, token);
  }

  async resendVerification(params: { email: string }): Promise<void> {
    const { email } = params;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new AppError('Email tidak terdaftar', 404);
    if (user.verified) throw new AppError('User sudah terverifikasi', 400);

    const token = await this.createEmailVerificationToken(user.id);
    await sendVerificationEmail(email, token);
  }

  async verifyEmailAndSetPassword(params: { token: string; password: string }): Promise<void> {
    const { token, password } = params;
    const ev = await prisma.emailVerification.findUnique({ where: { token } });
    if (!ev) throw new AppError('Token verifikasi tidak valid', 400);
    if (ev.used) throw new AppError('Token verifikasi sudah digunakan', 400);
    if (ev.expires_at.getTime() < Date.now()) throw new AppError('Token verifikasi kedaluwarsa', 400);

    const password_hash = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { id: ev.user_id }, data: { password_hash, verified: true } });
    await prisma.emailVerification.update({ where: { id: ev.id }, data: { used: true } });
  }

  async resetPasswordRequest(params: { email: string }): Promise<void> {
    const { email } = params;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new AppError('Email tidak terdaftar', 404);
    if (!user.password_hash) throw new AppError('Reset password hanya untuk registrasi email', 400);

    const token = await this.createPasswordResetToken(user.id);
    await sendPasswordResetEmail(email, token);
  }

  async resetPasswordConfirm(params: { token: string; password: string }): Promise<void> {
    const { token, password } = params;
    const pr = await prisma.passwordReset.findUnique({ where: { token } });
    if (!pr) throw new AppError('Token reset tidak valid', 400);
    if (pr.used) throw new AppError('Token reset sudah digunakan', 400);
    if (pr.expires_at.getTime() < Date.now()) throw new AppError('Token reset kedaluwarsa', 400);

    const password_hash = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { id: pr.user_id }, data: { password_hash } });
    await prisma.passwordReset.update({ where: { id: pr.id }, data: { used: true } });
  }

  private async createEmailVerificationToken(userId: number): Promise<string> {
    const token = cryptoRandomToken();
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.emailVerification.create({ data: { token, expires_at: expires, user_id: userId } });
    return token;
  }

  private async createPasswordResetToken(userId: number): Promise<string> {
    const token = cryptoRandomToken();
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.passwordReset.create({ data: { token, expires_at: expires, user_id: userId } });
    return token;
  }

  async socialLogin(params: { provider: string; email: string; name?: string; role?: UserRole; profile_pic_url?: string }): Promise<{ token: string; user: SafeUser }> {
    const { provider, email, name, role = 'user', profile_pic_url } = params;
    const existing = await prisma.user.findUnique({ where: { email } });
    let userId: number;
    if (existing) {
      userId = existing.id;
      if ((!existing.name && name) || (!existing.profile_pic && profile_pic_url)) {
        await prisma.user.update({ where: { id: existing.id }, data: { name: existing.name || name || provider + ' user', profile_pic: existing.profile_pic || profile_pic_url || null } });
      }
    } else {
      const created = await prisma.user.create({
        data: { name: name || provider + ' user', email, role, verified: true, profile_pic: profile_pic_url || null },
        select: { id: true },
      });
      userId = created.id;
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, verified: true, profile_pic: true, created_at: true },
    });
    const secret = process.env.JWT_SECRET_KEY!;
    const token = jwt.sign({ sub: userId, role: user!.role }, secret, { expiresIn: '7d' });
    return { token, user: user as any };
  }
}

function cryptoRandomToken(): string {
  const buf = Buffer.alloc(24);
  require('crypto').randomFillSync(buf);
  return buf.toString('hex');
}

