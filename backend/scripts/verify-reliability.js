const { createServer } = require('../server');
const { performance } = require('node:perf_hooks');

const server = createServer();
const total = 100;

server.listen(0, '127.0.0.1', async () => {
    const url = `http://127.0.0.1:${server.address().port}/api/health`;
    const times = [];
    let success = 0;
    let failed = 0;

    try {
        for (let i = 0; i < total; i++) {
            const start = performance.now();

            try {
                const response = await fetch(url, {
                    signal: AbortSignal.timeout(5000)
                });

                const data = await response.json();

                if (response.status === 200 && data.status === 'ok') {
                    success++;
                    times.push(performance.now() - start);
                } else {
                    failed++;
                }
            } catch {
                failed++;
            }
        }

        console.log(JSON.stringify({
            total_requests: total,
            successful_requests: success,
            failed_requests: failed,
            success_rate: `${success / total * 100}%`,
            error_rate: `${failed / total * 100}%`,
            average_ms: times.length
                ? (times.reduce((a, b) => a + b, 0) / times.length).toFixed(2)
                : null,
            minimum_ms: times.length
                ? Math.min(...times).toFixed(2)
                : null,
            maximum_ms: times.length
                ? Math.max(...times).toFixed(2)
                : null
        }, null, 2));

        process.exitCode = failed > 0 ? 1 : 0;
    } finally {
        server.close();
    }
});
