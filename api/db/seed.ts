import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db, initDatabase } from './config.js';
import type { UserRole } from '../../shared/index.js';

interface SeedUser {
  username: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const seedUsers: SeedUser[] = [
  {
    username: 'admin',
    name: '系统管理员',
    email: 'admin@fel-platform.com',
    password: 'admin123',
    role: 'admin',
  },
  {
    username: 'accelerator',
    name: '张加速器',
    email: 'accelerator@fel-platform.com',
    password: 'password123',
    role: 'accelerator_physicist',
  },
  {
    username: 'fel',
    name: '李激光',
    email: 'fel@fel-platform.com',
    password: 'password123',
    role: 'fel_physicist',
  },
  {
    username: 'experiment',
    name: '王实验',
    email: 'experiment@fel-platform.com',
    password: 'password123',
    role: 'experiment_lead',
  },
  {
    username: 'chief',
    name: '赵首席',
    email: 'chief@fel-platform.com',
    password: 'password123',
    role: 'chief_scientist',
  },
];

const seed = async () => {
  await initDatabase();

  console.log('Seeding database...');

  for (const user of seedUsers) {
    const existingUser = db.data.users.find((u) => u.username === user.username);
    if (existingUser) {
      console.log(`User ${user.username} already exists, skipping...`);
      continue;
    }

    const passwordHash = await bcrypt.hash(user.password, 10);
    const newUser = {
      id: uuidv4(),
      username: user.username,
      name: user.name,
      email: user.email,
      passwordHash,
      role: user.role,
      active: true,
      createdAt: new Date().toISOString(),
      lastLogin: undefined,
    };

    db.data.users.push(newUser as any);
    console.log(`Created user: ${user.username} (${user.role})`);
  }

  await db.write();
  console.log('Database seeding completed!');
  console.log('\nDemo accounts:');
  console.log('  admin / admin123 (系统管理员)');
  console.log('  accelerator / password123 (加速器物理学家)');
  console.log('  fel / password123 (FEL物理学家)');
  console.log('  experiment / password123 (实验负责人)');
  console.log('  chief / password123 (首席科学家)');
};

seed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});
