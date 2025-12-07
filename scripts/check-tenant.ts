import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({ where: { email: 'tenant@example.com' } });
  console.log(JSON.stringify(user, null, 2));
}

main().finally(async () => {
  await prisma.$disconnect();
});
