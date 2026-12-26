const { spawnSync } = require('node:child_process');

const url = new URL(process.env.DATABASE_URL);

if (url.pathname !== '/shopease_test') {
    throw new Error('Only the test database is allowed');
}

const result = spawnSync(
    process.execPath,
    [
        'node_modules/prisma/build/index.js',
        'migrate',
        'deploy'
    ],
    { stdio: 'inherit' }
);

process.exitCode = result.status ?? 1;