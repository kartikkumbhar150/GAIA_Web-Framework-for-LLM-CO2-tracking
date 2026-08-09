const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const res = await prisma.$queryRaw`SELECT pg_get_constraintdef(c.oid) AS def FROM pg_constraint c JOIN pg_class t ON c.conrelid = t.oid WHERE c.conname = 'chk_provider_consistency' AND t.relname = 'users'`;
  console.log(res);
}

main().finally(() => prisma.$disconnect());
