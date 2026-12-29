import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './lib/prisma';

async function createDemoUsers(): Promise<void> {
  const demoUsers = [
    { username: 'admin', password: 'Admin@12345', role: 'ADMIN' },
    { username: 'user', password: 'User@12345', role: 'USER' },
  ];

  for (const account of demoUsers) {
    const passwordHash = await bcrypt.hash(account.password, 12);

    await prisma.user.upsert({
      where: { username: account.username },
      update: { passwordHash, role: account.role },
      create: {
        username: account.username,
        passwordHash,
        role: account.role,
      },
    });
  }
}

async function createDefaultCategories(): Promise<void> {
  const categories = ['Technology', 'Business', 'Community'];

  for (const name of categories) {
    const existingCategory = await prisma.category.findFirst({
      where: {
        name,
        parentId: null,
      },
    });

    if (!existingCategory) {
      await prisma.category.create({
        data: {
          name,
          parentId: null,
        },
      });
    }
  }
}

async function main(): Promise<void> {
  await createDemoUsers();
  await createDefaultCategories();
  console.log('Demo data is ready.');
}

main()
  .catch(error => {
    console.error('Could not seed the database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
