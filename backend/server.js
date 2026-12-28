
const authRoutes = require('./routes/authRoutes');
const express = require('express');
const http = require('node:http');
const path = require('node:path');
const healthController = require('./controllers/healthController');

function createServer() {

    const app = express();

    app.disable('x-powered-by');

    app.use(express.json());

    const frontend = path.join(
        __dirname,
        '..',
        'frontend'
    );

    // ==============================
    // API Routes
    // ==============================

    app.get('/api/health', healthController);

    app.use('/api/auth', authRoutes);

    // ==============================
    // Frontend
    // ==============================

    app.get(['/', '/index.html'], (req, res) => {

        res.sendFile(
            path.join(frontend, 'index.html')
        );

    });

    app.get('/styles.css', (req, res) => {

        res.sendFile(
            path.join(frontend, 'styles.css')
        );

    });

    // Serve all frontend pages and JS files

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
    // Error Handling
    // ==============================

    app.use((err, req, res, next) => {

        if (res.headersSent) {

            return next(err);

        }

        console.error(err);

        const status = err.status || 500;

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

    createServer().listen(port, '127.0.0.1', () => {

        console.log('ShopEase Server is running');

        console.log(
            `http://127.0.0.1:${port}`
        );

    });

}

module.exports = { createServer };
