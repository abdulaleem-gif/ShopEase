const { test } = require('node:test');
const assert = require('node:assert/strict');
const { inspect } = require('node:util');
const { createServer } = require('../server');

test('Malformed JSON does not expose sensitive data in server logs', async (t) => {
    const server = createServer();
    const logs = [];
    const originalError = console.error;

    const fakePassword = 'FakeTestPassword123!';

    console.error = (...args) => {
        logs.push(inspect(args));
    };

    t.after(async () => {
        console.error = originalError;

        if (server.listening) {
            await new Promise(resolve => server.close(resolve));
        }
    });

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    const port = server.address().port;

    const response = await fetch(
        `http://127.0.0.1:${port}/api/auth/register`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: `{"password":"${fakePassword}",`
        }
    );

    assert.equal(response.status, 400);

    const body = await response.json();

    assert.deepEqual(body, {
        error: 'Request error'
    });

    const capturedLogs = logs.join('\n');

    assert.ok(logs.length > 0);

    assert.ok(
        capturedLogs.includes('Request failed')
    );

    assert.ok(
        !capturedLogs.includes(fakePassword),
        'Sensitive password must not appear in server logs'
    );
});