"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../src/generated/prisma");
const prisma = new prisma_1.PrismaClient();
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        var _a, _b, _c;
        // Categories
        const categories = [
            { name: 'Apartment', description: 'Apartment living spaces' },
            { name: 'House', description: 'Family houses' },
            { name: 'Studio', description: 'Compact studio units' },
        ];
        for (const c of categories) {
            yield prisma.propertyCategory.upsert({
                where: { name: c.name },
                update: { description: (_a = c.description) !== null && _a !== void 0 ? _a : null },
                create: { name: c.name, description: (_b = c.description) !== null && _b !== void 0 ? _b : null },
            });
        }
        // Users
        const users = [
            {
                name: 'Admin One',
                email: 'admin@example.com',
                role: 'admin',
                password_hash: 'dev-hash-admin',
                verified: true,
                profile_pic: null,
            },
            {
                name: 'Tenant One',
                email: 'tenant@example.com',
                role: 'tenant',
                password_hash: 'dev-hash-tenant',
                verified: true,
                profile_pic: null,
            },
            {
                name: 'User One',
                email: 'user@example.com',
                role: 'user',
                password_hash: 'dev-hash-user',
                verified: false,
                profile_pic: null,
            },
        ];
        for (const u of users) {
            yield prisma.user.upsert({
                where: { email: u.email },
                update: {
                    name: u.name,
                    role: u.role,
                    password_hash: u.password_hash,
                    verified: u.verified,
                    profile_pic: u.profile_pic,
                },
                create: {
                    name: u.name,
                    email: u.email,
                    role: u.role,
                    password_hash: u.password_hash,
                    verified: u.verified,
                    profile_pic: u.profile_pic,
                },
            });
        }
        const tenant = yield prisma.user.findUniqueOrThrow({
            where: { email: 'tenant@example.com' },
        });
        const user = yield prisma.user.findUniqueOrThrow({
            where: { email: 'user@example.com' },
        });
        const apartmentCategory = yield prisma.propertyCategory.findUnique({
            where: { name: 'Apartment' },
        });
        // Property
        const property = yield prisma.property.upsert({
            where: { id: 1 },
            update: {},
            create: {
                name: 'Sunny Apartments',
                description: 'Comfortable apartment units near city center',
                city: 'Jakarta',
                province: 'DKI Jakarta',
                address: 'Jl. Kebon Jeruk No. 123',
                images: ['https://example.com/img1.jpg', 'https://example.com/img2.jpg'],
                tenant_id: tenant.id,
                category_id: (_c = apartmentCategory === null || apartmentCategory === void 0 ? void 0 : apartmentCategory.id) !== null && _c !== void 0 ? _c : null,
            },
        });
        // Rooms
        const roomStandard = yield prisma.room.upsert({
            where: { id: 1 },
            update: {},
            create: {
                name: 'Standard Room',
                price_base: '350000',
                capacity: 2,
                description: 'Standard room with basic amenities',
                images: ['https://example.com/room-standard.jpg'],
                property_id: property.id,
            },
        });
        const roomDeluxe = yield prisma.room.upsert({
            where: { id: 2 },
            update: {},
            create: {
                name: 'Deluxe Room',
                price_base: '550000',
                capacity: 3,
                description: 'Deluxe room with extra space',
                images: ['https://example.com/room-deluxe.jpg'],
                property_id: property.id,
            },
        });
        // Peak rates
        yield prisma.peakRate.createMany({
            data: [
                {
                    start_date: new Date('2025-12-20'),
                    end_date: new Date('2026-01-05'),
                    modifier_type: 'percent',
                    modifier_value: '20',
                    apply_to_all_dates: true,
                    room_id: roomStandard.id,
                },
                {
                    start_date: new Date('2025-12-20'),
                    end_date: new Date('2026-01-05'),
                    modifier_type: 'nominal',
                    modifier_value: '100000',
                    apply_to_all_dates: true,
                    room_id: roomDeluxe.id,
                },
            ],
            skipDuplicates: true,
        });
        // Orders
        const order1 = yield prisma.order.create({
            data: {
                start_date: new Date('2025-11-20'),
                end_date: new Date('2025-11-23'),
                total_price: '1050000',
                status: 'pending',
                user_id: user.id,
                room_id: roomStandard.id,
                payment_deadline: new Date('2025-11-19T23:59:59Z'),
            },
        });
        const order2 = yield prisma.order.create({
            data: {
                start_date: new Date('2025-12-24'),
                end_date: new Date('2025-12-26'),
                total_price: '1300000',
                status: 'paid',
                user_id: user.id,
                room_id: roomDeluxe.id,
                payment_proof: 'https://example.com/payment-proof-123.jpg',
                payment_deadline: new Date('2025-12-23T23:59:59Z'),
            },
        });
        // Payments
        yield prisma.payment.create({
            data: {
                amount: '1300000',
                method: 'transfer',
                paid_at: new Date('2025-12-23T10:00:00Z'),
                order_id: order2.id,
            },
        });
        // Reviews (one-to-one per order)
        yield prisma.review.create({
            data: {
                rating: 5,
                comment: 'Great stay and friendly staff!',
                user_id: user.id,
                property_id: property.id,
                order_id: order2.id,
            },
        });
        // Email Verification & Password Reset
        yield prisma.emailVerification.create({
            data: {
                token: 'verify-token-user-001',
                expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24),
                used: false,
                user_id: user.id,
            },
        });
        yield prisma.passwordReset.create({
            data: {
                token: 'reset-token-user-001',
                expires_at: new Date(Date.now() + 1000 * 60 * 60),
                used: false,
                user_id: user.id,
            },
        });
        console.log('Seed selesai untuk semua model utama.');
    });
}
main()
    .catch((e) => {
    console.error('Seed gagal:', e);
    process.exit(1);
})
    .finally(() => __awaiter(void 0, void 0, void 0, function* () {
    yield prisma.$disconnect();
}));
