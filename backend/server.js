const prisma = require('./repositories/prismaClient');
const express = require('express');
const http = require('node:http');
const path = require('node:path');
const adminReviewRoutes = require('./routes/adminReviewRoutes');

// Controllers
const healthController = require('./controllers/healthController');

// API Routes
const authRoutes = require('./routes/authRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminAccessRoutes = require('./routes/adminAccessRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const discountRoutes = require('./routes/discountRoutes');
const adminDiscountRoutes = require('./routes/adminDiscountRoutes');

function createServer() {
    const app = express();

    app.disable('x-powered-by');
    app.use(express.json());

    const frontend = path.join(__dirname, '..', 'frontend');

    // ==============================
    // API Routes
    // ==============================

    app.get('/api/health', healthController);

    app.use('/api/auth', authRoutes);
    app.use('/api/admin', adminAccessRoutes);
    app.use('/api/orders', orderRoutes);
    app.use('/api/categories', categoryRoutes);
    app.use('/api/products', productRoutes);
    app.use('/api/cart', cartRoutes);

    // Discounts API
    app.use('/api/discounts', discountRoutes);
    app.use('/api/admin/discounts', adminDiscountRoutes);
    app.use('/api/admin/orders', require('./routes/adminOrderRoutes'));
    app.use('/api/admin/reviews', adminReviewRoutes);

    // ==============================
    // Customer Frontend
    // ==============================

    app.get(['/', '/index.html'], (req, res) => {
        res.sendFile(path.join(frontend, 'index.html'));
    });

    app.get('/styles.css', (req, res) => {
        res.sendFile(path.join(frontend, 'styles.css'));
    });

    // ==============================
    // Admin Dashboard
    // ==============================

    app.use(
        '/admin',
        express.static(path.join(frontend, 'admin'))
    );

    // Serve customer pages and JavaScript
    app.use(express.static(frontend));

    // ==============================
    // Method Not Allowed
    // ==============================

    app.all(
        ['/', '/index.html', '/styles.css', '/api/health'],
        (req, res) => {
            res.set('Allow', 'GET, HEAD');

            res.status(405).json({
                error: 'Method not allowed'
            });
        }
    );

    // ==============================
    // Not Found
    // ==============================

    app.use((req, res) => {
        res.status(404).json({
            error: 'Not found'
        });
    });

    // ==============================
    // Secure Error Handling - KAN-39
    // ==============================

    app.use((err, req, res, next) => {
        if (res.headersSent) {
            return next(err);
        }

        const status = err.status || 500;

        // Avoid logging sensitive request data
        console.error('Request failed', { status });

        res.status(status).json({
            error: status >= 500
                ? 'Internal server error'
                : 'Request error'
        });
    });

    return http.createServer(app);
}

// ==============================
// Start Server
// ==============================

if (require.main === module) {
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || '127.0.0.1';

    const server = createServer().listen(port, host, () => {
        console.log(`ShopEase running on http://${host}:${port}`);
    });

    let isShuttingDown = false;

    async function shutdown() {
        if (isShuttingDown) {
            return;
        }

        isShuttingDown = true;

        console.log('Shutting down server...');

        const timeout = setTimeout(() => {
            console.error('Shutdown timed out');
            process.exit(1);
        }, 10000);

        timeout.unref();

        try {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }
                });
            });
        } catch (error) {
            console.error('Failed to close HTTP server');
            process.exitCode = 1;
        } finally {
            try {
                await prisma.$disconnect();
                console.log('Database disconnected');
            } catch (error) {
                console.error('Failed to disconnect database');
                process.exitCode = 1;
            }

            clearTimeout(timeout);
        }
    }

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

module.exports = { createServer };
