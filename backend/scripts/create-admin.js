const authService = require('../services/authService');
const prisma = require('../repositories/prismaClient');

async function main() {
    const full_name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!full_name || !email || !password) {
        throw new Error('Missing admin credentials');
    }

    const admin = await authService.bootstrapAdmin({
        full_name,
        email,
        password
    });

    console.log('First admin created successfully');
    console.log('Admin ID:', admin.user_id);
    console.log('Role:', admin.role);
}

main()
    .catch((error) => {
        if (error.status === 400 || error.status === 409) {
            console.error(error.message);
        } else if (error.code === 'P2034') {
            console.error('Concurrent operation. Check admin status.');
        } else {
            console.error('Failed to create admin. Check configuration.');
        }

        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });