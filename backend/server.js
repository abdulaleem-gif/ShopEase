
const authRoutes = require('./routes/authRoutes');
const express = require('express');
const http = require('node:http');
const path = require('node:path');
const healthController = require('./controllers/healthController');
const adminAccessRoutes = require('./routes/adminAccessRoutes');

function createServer() {
    const app = express();

    app.disable('x-powered-by');
    app.use(express.json());

    const frontend = path.join(__dirname, '..', 'frontend');

    // Health Check
    app.get('/api/health', healthController);

    // Authentication API Routes
    app.use('/api/auth', authRoutes);

    // Admin API Routes
    app.use('/api/admin', adminAccessRoutes);

    // Front-End
    app.get(['/', '/index.html'], (req, res) => {
        res.sendFile(path.join(frontend, 'index.html'));
    });

    app.get('/styles.css', (req, res) => {
        res.sendFile(path.join(frontend, 'styles.css'));
    });

    // Admin Dashboard Static Files
    app.use(
        '/admin',
        express.static(path.join(frontend, 'admin'))
    );

    // Method Not Allowed
    app.all(
        ['/', '/index.html', '/styles.css', '/api/health'],
        (req, res) => {
            res.set('Allow', 'GET, HEAD');

            res.status(405).json({
                error: 'Method not allowed'
            });
        }
    );

    // Not Found
    app.use((req, res) => {
        res.status(404).json({
            error: 'Not found'
        });
    });

    // Secure Error Handling - KAN-39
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

// Start Server
if (require.main === module) {
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || '127.0.0.1';

    createServer().listen(port, host, () => {
        console.log(`ShopEase running on http://${host}:${port}`);
    });
}

module.exports = { createServer };
