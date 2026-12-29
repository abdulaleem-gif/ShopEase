const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Services must not import Prisma directly', () => {
    const servicesDir = path.join(__dirname, '../services');

    const files = fs.readdirSync(servicesDir, {
        recursive: true
    }).filter(file => file.endsWith('.js'));

    assert.ok(files.length > 0);

    const forbiddenImport =
        /require\s*\(\s*['"](?:@prisma\/client(?:\/[^'"]*)?|[^'"]*\/prismaClient(?:\.js)?)['"]\s*\)/;

    for (const file of files) {
        const content = fs.readFileSync(
            path.join(servicesDir, file),
            'utf8'
        );

        assert.doesNotMatch(
            content,
            forbiddenImport,
            `${file} must access Prisma through a repository`
        );
    }
});