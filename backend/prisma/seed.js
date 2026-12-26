
const prisma = require('../repositories/prismaClient');
const bcrypt = require('bcryptjs');
const { randomBytes } = require('node:crypto');

async function ensureRow(model, where, data) {
    const existing = await model.findFirst({ where });

    return existing || await model.create({ data });
}

async function main() {
    const passwordHash = await bcrypt.hash(
        randomBytes(32).toString('hex'), 12
    );

    await prisma.$transaction(async (db) => {

        // 1. Users
        const customer = await ensureRow(
            db.users,
            { email: 'seed.customer@example.com' },
            {
                full_name: 'Demo Customer',
                email: 'seed.customer@example.com',
                password_hash: passwordHash,
                role: 'customer'
            }
        );

        // 2. Categories
        const electronics = await ensureRow(
            db.categories,
            { category_name: 'Electronics' },
            { category_name: 'Electronics' }
        );

        const clothing = await ensureRow(
            db.categories,
            { category_name: 'Clothing' },
            { category_name: 'Clothing' }
        );

        // 3. Products
        const products = [
            {
                product_name: 'Wireless Mouse',
                category_id: electronics.category_id,
                price: 25,
                stock_quantity: 50
            },
            {
                product_name: 'Keyboard',
                category_id: electronics.category_id,
                price: 45,
                stock_quantity: 30
            },
            {
                product_name: 'T-Shirt',
                category_id: clothing.category_id,
                price: 15,
                stock_quantity: 100
            }
        ];

        const savedProducts = [];

        for (const product of products) {
            const saved = await ensureRow(
                db.products,
                {
                    product_name: product.product_name,
                    category_id: product.category_id
                },
                product
            );

            savedProducts.push(saved);
        }

        // 4. Cart
        const cart = await ensureRow(
            db.carts,
            { customer_id: customer.user_id },
            { customer_id: customer.user_id }
        );

        // 5. Cart Items
        const cartItem = {
            cart_id: cart.cart_id,
            product_id: savedProducts[1].product_id
        };

        await ensureRow(db.cart_items, cartItem, {
            ...cartItem,
            quantity: 1
        });

        // 6. Orders
        const orderKey = {
            customer_id: customer.user_id,
            order_date: new Date('2026-12-01T12:00:00Z')
        };

        const order = await ensureRow(
            db.orders,
            orderKey,
            {
                ...orderKey,
                order_status: 'delivered',
                total_amount: 50
            }
        );

        // 7. Order Items
        const orderItem = {
            order_id: order.order_id,
            product_id: savedProducts[0].product_id
        };

        await ensureRow(db.order_items, orderItem, {
            ...orderItem,
            quantity: 2,
            unit_price: 25
        });

        // 8. Payments
        await ensureRow(
            db.payments,
            { order_id: order.order_id },
            {
                order_id: order.order_id,
                payment_method: 'cash_on_delivery',
                payment_status: 'paid',
                amount: 50
            }
        );

        // 9. Reviews
        const review = {
            customer_id: customer.user_id,
            product_id: savedProducts[0].product_id
        };

        await ensureRow(db.reviews, review, {
            ...review,
            rating: 5,
            comment: 'Excellent product!'
        });

        // 10. Discounts
        const discount = {
            product_id: savedProducts[1].product_id,
            discount_type: 'percentage',
            discount_value: 10
        };

        await ensureRow(db.discounts, discount, {
            ...discount,
            start_date: new Date(),
            end_date: new Date(
                Date.now() + 30 * 24 * 60 * 60 * 1000
            )
        });

    });

    console.log('Database seeded successfully!');
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
