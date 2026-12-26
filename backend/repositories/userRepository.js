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

module.exports = { createUser };