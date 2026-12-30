const prisma = require('../repositories/prismaClient');

function validateId(value, name) {

    if (!/^[1-9]\d*$/.test(String(value))) {
        throw new Error(`Invalid ${name}`);
    }

    const id = Number(value);

    if (
        !Number.isSafeInteger(id) ||
        id > 2147483647
    ) {
        throw new Error(`Invalid ${name}`);
    }

    return id;
}

async function main() {

    const args = process.argv.slice(2);

    if (
        args.length < 2 ||
        args.length > 3 ||
        (args.length === 3 && args[2] !== '--apply')
    ) {
        throw new Error(
            'Usage: backfill-product-owner.js PRODUCT_ID ADMIN_ID [--apply]'
        );
    }

    const productId = validateId(args[0], 'product ID');
    const adminId = validateId(args[1], 'admin ID');
    const apply = args[2] === '--apply';

    const result = await prisma.$transaction(async (tx) => {

        const admin = await tx.users.findFirst({
            where: {
                user_id: adminId,
                role: 'admin'
            }
        });

        if (!admin) {
            throw new Error('Valid admin account required');
        }

        const product = await tx.products.findUnique({
            where: {
                product_id: productId
            }
        });

        if (!product) {
            throw new Error('Product not found');
        }

        if (product.owner_admin_id !== null) {
            throw new Error('Product already has an owner');
        }

        // Preview mode: no database modification
        if (!apply) {
            return {
                mode: 'preview',
                product_id: productId,
                product_name: product.product_name,
                proposed_owner: adminId
            };
        }

        // Assign only products that still have no owner
        const updated = await tx.products.updateMany({
            where: {
                product_id: productId,
                owner_admin_id: null
            },
            data: {
                owner_admin_id: adminId
            }
        });

        if (updated.count !== 1) {
            throw new Error('Ownership assignment failed');
        }

        return {
            mode: 'applied',
            product_id: productId,
            owner_admin_id: adminId
        };

    }, {
        isolationLevel: 'Serializable'
    });

    console.log(result);
}

main()
    .catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
    