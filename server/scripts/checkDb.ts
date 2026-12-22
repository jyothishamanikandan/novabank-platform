import 'dotenv/config';
import { checkDatabaseConnection } from '../src/config/dbHealth';
import { prisma } from '../src/config/prisma';

async function main() {
  console.log('Checking PostgreSQL connectivity via Prisma...');
  const result = await checkDatabaseConnection();

  if (result.connected) {
    console.log(`Connected successfully in ${result.latencyMs}ms.`);
    process.exitCode = 0;
  } else {
    console.error('PostgreSQL connection failed:', result.error);
    console.error('Start PostgreSQL (or run `npm run db:up`) and verify DATABASE_URL in server/.env.');
    process.exitCode = 1;
  }
}

main().finally(async () => {
  await prisma.$disconnect();
});
