import { Request, Response, NextFunction } from 'express';
import { PropertyService } from '../services/property.service';
import { AppError } from '../utils/app.error';

export class PropertyController {
  private svc = new PropertyService();

  constructor() {
    this.list = this.list.bind(this);
    this.cities = this.cities.bind(this);
    this.categories = this.categories.bind(this);
    this.categoriesFull = this.categoriesFull.bind(this);
    this.detail = this.detail.bind(this);
    this.my = this.my.bind(this);
    this.createCategory = this.createCategory.bind(this);
    this.updateCategory = this.updateCategory.bind(this);
    this.deleteCategory = this.deleteCategory.bind(this);
    this.create = this.create.bind(this);
    this.update = this.update.bind(this);
    this.remove = this.remove.bind(this);
    this.createRoom = this.createRoom.bind(this);
    this.updateRoom = this.updateRoom.bind(this);
    this.deleteRoom = this.deleteRoom.bind(this);
  }

  private parseListQuery(req: Request) {
    const q = req.query as any;
    return {
      city: q.city,
      name: q.name,
      category: q.category,
      page: q.page ? Number(q.page) : undefined,
      pageSize: q.page_size ? Number(q.page_size) : undefined,
      sort: q.sort === 'price' ? 'price' : 'name',
      order: q.order === 'desc' ? 'desc' : 'asc',
      startDate: q.start_date,
      endDate: q.end_date,
      priceMax: q.price_max ? Number(q.price_max) : undefined,
    } as {
      city?: string;
      name?: string;
      category?: string;
      page?: number;
      pageSize?: number;
      sort?: 'name' | 'price';
      order?: 'asc' | 'desc';
      startDate?: string;
      endDate?: string;
      priceMax?: number;
    };
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const params = this.parseListQuery(req);
      const catalog = await this.svc.list(params);
      res.status(200).json({ success: true, ...catalog });
    } catch (error) {
      next(error);
    }
  }

  async cities(req: Request, res: Response, next: NextFunction) {
    try {
      const cities = await this.svc.listCities();
      res.status(200).json({ success: true, cities });
    } catch (error) {
      next(error);
    }
  }

  async categories(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await this.svc.listCategories();
      res.status(200).json({ success: true, categories });
    } catch (error) {
      next(error);
    }
  }

  async categoriesFull(req: Request, res: Response, next: NextFunction) {
    try {
      this.ensureTenant(res);
      const categories = await this.svc.listCategoriesFull();
      res.status(200).json({ success: true, categories });
    } catch (error) {
      next(error);
    }
  }

  async detail(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number((req.params as any).id);
      const property = await this.svc.getById(id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Properti tidak ditemukan' });
        return;
      }
      res.status(200).json({ success: true, property });
    } catch (error) {
      next(error);
    }
  }

  private ensureTenant(res: Response) {
    const payload = res.locals.payload as any;
    if (!payload || payload.role !== 'tenant') throw new AppError('Hanya tenant yang diizinkan', 403);
    return Number(payload.sub);
  }

  async my(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = this.ensureTenant(res);
      const items = await this.svc.listMine(tenantId);
      res.status(200).json({ success: true, properties: items });
    } catch (error) {
      next(error);
    }
  }

  async createCategory(req: Request, res: Response, next: NextFunction) {
    try {
      this.ensureTenant(res);
      const { name, description } = req.body;
      if (!name) return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi' });
      const created = await this.svc.createCategory({ name, description });
      res.status(201).json({ success: true, category: created });
    } catch (error) {
      next(error);
    }
  }

  async updateCategory(req: Request, res: Response, next: NextFunction) {
    try {
      this.ensureTenant(res);
      const id = Number((req.params as any).id);
      const { name, description } = req.body;
      const updated = await this.svc.updateCategory({ id, name, description });
      res.status(200).json({ success: true, category: updated });
    } catch (error) {
      next(error);
    }
  }

  async deleteCategory(req: Request, res: Response, next: NextFunction) {
    try {
      this.ensureTenant(res);
      const id = Number((req.params as any).id);
      const result = await this.svc.deleteCategory(id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = this.ensureTenant(res);
      const { name, description, images, images_base64, city, province, address, category_id, category_name, rooms } = req.body;
      const created = await this.svc.createProperty({ tenantId, name, description, images, images_base64, city, province, address, category_id, category_name, rooms });
      res.status(201).json({ success: true, property: created });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = this.ensureTenant(res);
      const propertyId = Number((req.params as any).id);
      const { name, description, images, images_base64, city, province, address, category_id, category_name } = req.body;
      const updated = await this.svc.updateProperty({ tenantId, propertyId, name, description, images, images_base64, city, province, address, category_id, category_name });
      res.status(200).json({ success: true, property: updated });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = this.ensureTenant(res);
      const propertyId = Number((req.params as any).id);
      const result = await this.svc.deleteProperty({ tenantId, propertyId });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async createRoom(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = this.ensureTenant(res);
      const propertyId = Number((req.params as any).id);
      const { name, price_base, capacity, description, images, images_base64 } = req.body;
      const room = await this.svc.createRoom({ tenantId, propertyId, name, price_base, capacity, description, images, images_base64 });
      res.status(201).json({ success: true, room });
    } catch (error) {
      next(error);
    }
  }

  async updateRoom(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = this.ensureTenant(res);
      const propertyId = Number((req.params as any).id);
      const roomId = Number((req.params as any).roomId);
      const { name, price_base, capacity, description, images, images_base64 } = req.body;
      const room = await this.svc.updateRoom({ tenantId, propertyId, roomId, name, price_base, capacity, description, images, images_base64 });
      res.status(200).json({ success: true, room });
    } catch (error) {
      next(error);
    }
  }

  async deleteRoom(req: Request, res: Response, next: NextFunction) {
    try {
      const tenantId = this.ensureTenant(res);
      const propertyId = Number((req.params as any).id);
      const roomId = Number((req.params as any).roomId);
      const result = await this.svc.deleteRoom({ tenantId, propertyId, roomId });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
