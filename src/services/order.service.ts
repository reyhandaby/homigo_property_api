import { prisma } from '../utils/prisma';
import { AppError } from '../utils/app.error';

export class OrderService {
  private async getVerifiedUser(userId: number) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('User tidak ditemukan', 404);
    if (!user.verified) throw new AppError('User belum terverifikasi', 403);
    return user;
  }

  private async getRoom(roomId: number) {
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    if (!room) throw new AppError('Room tidak ditemukan', 404);
    return room;
  }

  private parseDates(startDate: string, endDate: string) {
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (!(s < e)) throw new AppError('Tanggal tidak valid', 400);
    const nights = Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
    return { s, e, nights };
  }

  private calcTotal(base: any, nights: number) {
    return multiplyDecimal(base, nights);
  }

  async create(params: { userId: number; roomId: number; startDate: string; endDate: string }) {
    const { userId, roomId, startDate, endDate } = params;
    await this.getVerifiedUser(userId);
    const room = await this.getRoom(roomId);
    const { s, e, nights } = this.parseDates(startDate, endDate);
    const total = this.calcTotal(room.price_base as any, nights);
    return prisma.order.create({ data: { start_date: s, end_date: e, total_price: total as any, status: 'pending', user_id: userId, room_id: roomId } });
  }

  async listMine(userId: number) {
    return prisma.order.findMany({ where: { user_id: userId }, orderBy: { created_at: 'desc' } });
  }
}

function multiplyDecimal(base: any, nights: number) {
  const b = typeof base === 'string' ? base : String(base);
  const bn = Number(b);
  const res = bn * nights;
  return String(res);
}
