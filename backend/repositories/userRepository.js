const prisma = require('./prismaClient');

async function createUser(data) {
    return prisma.users.create({
        data,
        select: {
            user_id: true,
            full_name: true,
            email: true,
            role: true,
            created_at: true
        }
    });
}
async function findByEmail(email) {
    return prisma.users.findUnique({
        where: { email },
        select: {
            user_id: true,
            full_name: true,
            email: true,
            password_hash: true,
            role: true
        }
    });
}
async function findById(user_id) {
    return prisma.users.findUnique({
        where: { user_id },
        select: {
            user_id: true,
            full_name: true,
            email: true,
            role: true
        }
    });
}

// Create the first administrator only
async function createFirstAdmin(data) {
    return prisma.$transaction(async (tx) => {
        const existingAdmin = await tx.users.findFirst({
            where: { role: 'admin' },
            select: { user_id: true }
        });

        if (existingAdmin) {
            const error = new Error('An admin already exists');
            error.status = 409;
            throw error;
        }

        return tx.users.create({
            data: {
                ...data,
                role: 'admin'
            },
            select: {
                user_id: true,
                full_name: true,
                email: true,
                role: true,
                created_at: true
            }
        });
    }, {
        isolationLevel: 'Serializable'
    });
}

module.exports = { createUser , findByEmail , findById , createFirstAdmin };