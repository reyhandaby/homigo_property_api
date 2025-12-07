import { prisma } from '../utils/prisma';
import { AppError } from '../utils/app.error';

export class UserService {
  async getMe(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, verified: true, profile_pic: true, created_at: true },
    });
    if (!user) throw new AppError('User tidak ditemukan', 404);
    return user;
  }

  async updateMe(params: {
    userId: number;
    name?: string;
    email?: string;
    password?: string;
    profile_pic_name?: string;
    profile_pic_base64?: string;
  }) {
    const { userId, name, email, password, profile_pic_name, profile_pic_base64 } = params;

    const data: any = {};
    if (name) data.name = name;
    if (email) {
      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists && exists.id !== userId) throw new AppError('Email sudah digunakan', 400);
      data.email = email;
      data.verified = false;
    }

    if (password) {
      const bcrypt = require('bcryptjs');
      data.password_hash = await bcrypt.hash(password, 10);
    }

    if (profile_pic_base64 && profile_pic_name) {
      const allowed = ['.jpg', '.jpeg', '.png', '.gif'];
      const ext = getExtension(profile_pic_name);
      if (!allowed.includes(ext)) throw new AppError('Ekstensi foto tidak valid', 400);

      const buf = Buffer.from(profile_pic_base64, 'base64');
      const size = buf.byteLength;
      const max = 1 * 1024 * 1024;
      if (size > max) throw new AppError('Ukuran foto melebihi 1MB', 400);

      const { uploadBase64Image } = require('../utils/cloudinary');
      const url = await uploadBase64Image(profile_pic_base64, `profiles`, `profile_${userId}`);
      data.profile_pic = url;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, name: true, email: true, role: true, verified: true, profile_pic: true, created_at: true },
    });


    return updated;
  }

  private async createEmailVerificationToken(userId: number): Promise<string> { return 'disabled'; }
}

function getExtension(name: string): string {
  const ext = (name || '').toLowerCase().slice(((name || '').lastIndexOf('.') >>> 0) + 1);
  return ext ? `.${ext}` : '';
}

function cryptoRandomToken(): string {
  const buf = Buffer.alloc(24);
  require('crypto').randomFillSync(buf);
  return buf.toString('hex');
}
