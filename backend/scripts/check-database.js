const prisma = require('../repositories/prismaClient');

async function testConnection() {
    try {
        await prisma.$connect();

        const result = await prisma.$queryRaw`
            SELECT current_database() AS database
        `;

        console.log('Database connected successfully!');
        console.log(result);

    } catch (error) {
        console.error('Database connection failed:', error.message);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

testConnection();