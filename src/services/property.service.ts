import { prisma } from '../utils/prisma';
import { AppError } from '../utils/app.error';

export class PropertyService {
  async list(params: { city?: string; name?: string; category?: string; page?: number; pageSize?: number; sort?: 'name' | 'price'; order?: 'asc' | 'desc'; startDate?: string; endDate?: string; priceMax?: number }) {
    const { city, name, category, page = 1, pageSize = 12, sort = 'name', order = 'asc', startDate, endDate, priceMax } = params;
    const sDate = startDate ? new Date(startDate) : null;
    const eDate = endDate ? new Date(endDate) : null;
    const where = this.buildWhere({ city, name, category });
    const properties = await this.query(where, sDate, eDate);
    const baseDate = sDate ?? new Date();
    const items = this.derive(properties, baseDate);
    const filtered = typeof priceMax === 'number' ? items.filter((p) => p.price_min != null && p.price_min <= priceMax) : items;
    const sorted = this.sort(filtered, sort, order);
    const { slice, total } = this.paginate(sorted, page, pageSize);
    return { items: slice, total, page, pageSize };
  }

  private selectFor(sDate: Date | null, eDate: Date | null) {
    return {
      id: true,
      name: true,
      description: true,
      city: true,
      province: true,
      address: true,
      images: true,
      reviews: { select: { rating: true } },
      rooms: {
        where: sDate && eDate ? { orders: { none: { start_date: { lt: eDate }, end_date: { gt: sDate } } } } : undefined,
        select: {
          id: true,
          name: true,
          price_base: true,
          capacity: true,
          images: true,
          peak_rates: { select: { start_date: true, end_date: true, modifier_type: true, modifier_value: true, apply_to_all_dates: true } },
        },
      },
    };
  }

  private async query(where: any, sDate: Date | null, eDate: Date | null) {
    return prisma.property.findMany({ where, select: this.selectFor(sDate, eDate) });
  }

  private buildWhere(params: { city?: string; name?: string; category?: string }) {
    const where: any = {};
    if (params.city) where.city = params.city;
    if (params.name) where.name = { contains: params.name, mode: 'insensitive' };
    if (params.category) where.category = { is: { name: { contains: params.category, mode: 'insensitive' } } };
    return where;
  }

  private priceFor(date: Date, priceBase: unknown, peaks: any[]) {
    let p = Number(String(priceBase));
    for (const pr of peaks || []) {
      const st = new Date(pr.start_date);
      const en = new Date(pr.end_date);
      if (date >= st && date < en) p = pr.modifier_type === 'percent' ? Math.round(p + (p * Number(String(pr.modifier_value))) / 100) : Math.round(p + Number(String(pr.modifier_value)));
    }
    return Math.round(p);
  }

  private derive(props: any[], date: Date) {
    return (props || [])
      .map((prop) => {
        const prices = (prop.rooms || []).map((r: any) => this.priceFor(date, r.price_base, r.peak_rates || []));
        const price_min = prices.length ? Math.min(...prices) : null;
        const ratings = (prop.reviews || []).map((rv: any) => Number(rv.rating)).filter((n: number) => !Number.isNaN(n));
        const rating_avg = ratings.length ? Number((ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length).toFixed(1)) : null;
        return { id: prop.id, name: prop.name, description: prop.description, city: prop.city, province: prop.province, address: prop.address, images: prop.images, price_min, rating_avg, rooms: prop.rooms };
      })
      .filter((p) => p.rooms.length > 0);
  }

  private sort(items: any[], sort: 'name' | 'price', order: 'asc' | 'desc') {
    const cmp = (a: any, b: any) => {
      if (sort === 'name') return order === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      const pa = a.price_min ?? Number.MAX_SAFE_INTEGER;
      const pb = b.price_min ?? Number.MAX_SAFE_INTEGER;
      return order === 'asc' ? pa - pb : pb - pa;
    };
    return [...items].sort(cmp);
  }

  private paginate(items: any[], page: number, pageSize: number) {
    const total = items.length;
    const start = (page - 1) * pageSize;
    return { slice: items.slice(start, start + pageSize), total };
  }

  async listCities() {
    const cities = await prisma.property.findMany({
      select: { city: true },
      distinct: ['city'],
      where: { city: { not: null } },
    });
    return cities.map((c) => c.city).filter(Boolean) as string[];
  }

  async listCategories() {
    const categories = await prisma.propertyCategory.findMany({
      select: { name: true },
      orderBy: { name: 'asc' },
    });
    return categories.map((c) => c.name);
  }

  async listCategoriesFull() {
    return prisma.propertyCategory.findMany({ select: { id: true, name: true, description: true }, orderBy: { name: 'asc' } });
  }

  async getById(id: number) {
    const property = await prisma.property.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        city: true,
        province: true,
        address: true,
        images: true,
        created_at: true,
        rooms: {
          select: {
            id: true,
            name: true,
            price_base: true,
            capacity: true,
            images: true,
            description: true,
            peak_rates: { select: { start_date: true, end_date: true, modifier_type: true, modifier_value: true, apply_to_all_dates: true } },
            orders: { select: { start_date: true, end_date: true, status: true } },
          },
        },
      },
    });
    return property;
  }

  async createCategory(params: { name: string; description?: string }) {
    const { name, description } = params;
    const exists = await prisma.propertyCategory.findUnique({ where: { name } });
    if (exists) throw new AppError('Kategori sudah ada', 400);
    return prisma.propertyCategory.create({ data: { name, description: description || null } });
  }

  async updateCategory(params: { id: number; name?: string; description?: string }) {
    const { id, name, description } = params;
    const cat = await prisma.propertyCategory.findUnique({ where: { id } });
    if (!cat) throw new AppError('Kategori tidak ditemukan', 404);
    if (name) {
      const nameExists = await prisma.propertyCategory.findUnique({ where: { name } }).catch(() => null);
      if (nameExists && nameExists.id !== id) throw new AppError('Nama kategori sudah digunakan', 400);
    }
    return prisma.propertyCategory.update({ where: { id }, data: { name: name ?? cat.name, description: typeof description === 'undefined' ? cat.description : description || null } });
  }

  async deleteCategory(id: number) {
    const cat = await prisma.propertyCategory.findUnique({ where: { id } });
    if (!cat) throw new AppError('Kategori tidak ditemukan', 404);
    const used = await prisma.property.count({ where: { category_id: id } });
    if (used > 0) throw new AppError('Kategori sedang digunakan', 400);
    await prisma.propertyCategory.delete({ where: { id } });
    return { success: true };
  }

  async listMine(tenantId: number) {
    return prisma.property.findMany({
      where: { tenant_id: tenantId },
      select: {
        id: true,
        name: true,
        description: true,
        city: true,
        province: true,
        address: true,
        images: true,
        created_at: true,
        category: { select: { id: true, name: true } },
        rooms: {
          select: {
            id: true,
            name: true,
            price_base: true,
            capacity: true,
            description: true,
            images: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  private async resolveCategoryId(params: { category_id?: number; category_name?: string }) {
    if (params.category_id) return params.category_id;
    if (params.category_name) {
      const cat = await prisma.propertyCategory.findUnique({ where: { name: params.category_name } });
      if (!cat) throw new AppError('Kategori tidak ditemukan', 404);
      return cat.id;
    }
    throw new AppError('Kategori wajib diisi', 400);
  }

  async createProperty(params: { tenantId: number; name: string; description: string; images?: string[]; images_base64?: string[]; city?: string; province?: string; address?: string; category_id?: number; category_name?: string; rooms?: { name: string; price_base: string; capacity?: number; description?: string; images?: string[]; images_base64?: string[] }[] }) {
    const { tenantId, name, description, images = [], images_base64 = [], city, province, address, category_id, category_name, rooms = [] } = params;
    if (!name || !description) throw new AppError('Nama dan deskripsi wajib diisi', 400);
    if (rooms && rooms.length) {
      for (const r of rooms) {
        if (!r.name || !r.price_base || !r.description || !String(r.description).trim()) throw new AppError('Nama, harga, dan deskripsi room wajib diisi', 400);
      }
    }
    let finalImages = images;
    if (images_base64.length) {
      const { uploadBase64Images } = require('../utils/cloudinary');
      finalImages = await uploadBase64Images(images_base64, `properties/${tenantId}`);
    }
    if (!finalImages || finalImages.length === 0) throw new AppError('Gambar wajib diisi', 400);
    const catId = await this.resolveCategoryId({ category_id, category_name });
    const created = await prisma.property.create({
      data: {
        name,
        description,
        city: city || null,
        province: province || null,
        address: address || null,
        images: finalImages,
        tenant_id: tenantId,
        category_id: catId,
        rooms: rooms.length
          ? {
              create: rooms.map((r) => ({
                name: r.name,
                price_base: r.price_base as any,
                capacity: r.capacity ?? 1,
                description: r.description as any,
                images: r.images && r.images.length ? r.images : [],
              })),
            }
          : undefined,
      },
      select: { id: true },
    });
    if (rooms.length) {
      const { uploadBase64Images } = require('../utils/cloudinary');
      for (const r of rooms) {
        if (r.images_base64 && r.images_base64.length) {
          const urls = await uploadBase64Images(r.images_base64, `rooms/${created.id}`);
          await prisma.room.updateMany({ where: { property_id: created.id, name: r.name }, data: { images: urls } });
        }
      }
    }
    return created;
  }

  private async ensureOwnership(propertyId: number, tenantId: number) {
    const prop = await prisma.property.findUnique({ where: { id: propertyId }, select: { tenant_id: true } });
    if (!prop) throw new AppError('Properti tidak ditemukan', 404);
    if (prop.tenant_id !== tenantId) throw new AppError('Tidak memiliki akses ke properti ini', 403);
  }

  async updateProperty(params: { tenantId: number; propertyId: number; name?: string; description?: string; images?: string[]; images_base64?: string[]; city?: string; province?: string; address?: string; category_id?: number; category_name?: string }) {
    const { tenantId, propertyId, name, description, images, images_base64, city, province, address, category_id, category_name } = params;
    await this.ensureOwnership(propertyId, tenantId);
    const data: any = {};
    if (typeof name !== 'undefined') data.name = name;
    if (typeof description !== 'undefined') data.description = description;
    if (typeof images_base64 !== 'undefined' && images_base64 && images_base64.length) {
      const { uploadBase64Images } = require('../utils/cloudinary');
      data.images = await uploadBase64Images(images_base64, `properties/${tenantId}`);
    } else if (typeof images !== 'undefined') {
      data.images = images;
    }
    if (typeof city !== 'undefined') data.city = city || null;
    if (typeof province !== 'undefined') data.province = province || null;
    if (typeof address !== 'undefined') data.address = address || null;
    if (typeof category_id !== 'undefined' || typeof category_name !== 'undefined') {
      data.category_id = await this.resolveCategoryId({ category_id, category_name });
    }
    return prisma.property.update({ where: { id: propertyId }, data });
  }

  async deleteProperty(params: { tenantId: number; propertyId: number }) {
    const { tenantId, propertyId } = params;
    await this.ensureOwnership(propertyId, tenantId);
    await prisma.property.delete({ where: { id: propertyId } });
    return { success: true };
  }

  async createRoom(params: { tenantId: number; propertyId: number; name: string; price_base: string; capacity?: number; description?: string; images?: string[]; images_base64?: string[] }) {
    const { tenantId, propertyId, name, price_base, capacity = 1, description, images = [], images_base64 = [] } = params;
    await this.ensureOwnership(propertyId, tenantId);
    if (!name || !price_base || !description || !String(description).trim()) throw new AppError('Nama, harga, dan deskripsi room wajib diisi', 400);
    let finalImages = images;
    if (images_base64.length) {
      const { uploadBase64Images } = require('../utils/cloudinary');
      finalImages = await uploadBase64Images(images_base64, `rooms/${propertyId}`);
    }
    return prisma.room.create({ data: { name, price_base: price_base as any, capacity, description: description as any, images: finalImages, property_id: propertyId } });
  }

  async updateRoom(params: { tenantId: number; propertyId: number; roomId: number; name?: string; price_base?: string; capacity?: number; description?: string; images?: string[]; images_base64?: string[] }) {
    const { tenantId, propertyId, roomId, name, price_base, capacity, description, images, images_base64 } = params;
    await this.ensureOwnership(propertyId, tenantId);
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    if (!room || room.property_id !== propertyId) throw new AppError('Room tidak ditemukan', 404);
    const data: any = {};
    if (typeof name !== 'undefined') data.name = name;
    if (typeof price_base !== 'undefined') data.price_base = price_base as any;
    if (typeof capacity !== 'undefined') data.capacity = capacity;
    if (typeof description !== 'undefined') data.description = description || null;
    if (typeof images_base64 !== 'undefined' && images_base64 && images_base64.length) {
      const { uploadBase64Images } = require('../utils/cloudinary');
      const newUrls = await uploadBase64Images(images_base64, `rooms/${propertyId}`);
      data.images = [...(room.images || []), ...newUrls];
    } else if (typeof images !== 'undefined') {
      data.images = images;
    }
    return prisma.room.update({ where: { id: roomId }, data });
  }

  async deleteRoom(params: { tenantId: number; propertyId: number; roomId: number }) {
    const { tenantId, propertyId, roomId } = params;
    await this.ensureOwnership(propertyId, tenantId);
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    if (!room || room.property_id !== propertyId) throw new AppError('Room tidak ditemukan', 404);
    await prisma.room.delete({ where: { id: roomId } });
    return { success: true };
  }
}
