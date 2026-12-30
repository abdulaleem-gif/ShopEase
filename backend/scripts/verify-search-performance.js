"use strict";

const { performance } = require("node:perf_hooks");

const BASE_URL = "http://127.0.0.1:3000";
const TOTAL_REQUESTS = 100;
const LIMIT_MS = 2000;

const queries = ["Mouse", "Keyboard", "Shirt", "mouse", "zzzzzz"];

async function main() {
    const durations = [];
    let failed = 0;
    let exceeded = 0;

    const productsResponse = await fetch(`${BASE_URL}/api/products`, {
        signal: AbortSignal.timeout(5000)
    });

    const products = await productsResponse.json();

    if (!productsResponse.ok || !Array.isArray(products)) {
        throw new Error("Unable to verify product dataset.");
    }

    if (products.length === 0) {
        throw new Error("Product dataset must not be empty.");
    }

    function expectedIds(query) {
        const term = query.toLowerCase();

        return products
            .filter(product =>
                [product.product_name, product.description]
                    .some(value =>
                        String(value ?? "")
                            .toLowerCase()
                            .includes(term)
                    )
            )
            .map(product => Number(product.product_id))
            .sort((a, b) => a - b);
    }

    if (!queries.some(query => expectedIds(query).length > 0)) {
        throw new Error("At least one matching query is required.");
    }

    if (!queries.some(query => expectedIds(query).length === 0)) {
        throw new Error("At least one non-matching query is required.");
    }

    console.log("Active product dataset:", products.length);

    for (let i = 0; i < TOTAL_REQUESTS; i++) {
        const query = queries[i % queries.length];
        const start = performance.now();

        try {
            const response = await fetch(
                `${BASE_URL}/api/products?search=${encodeURIComponent(query)}`,
                { signal: AbortSignal.timeout(5000) }
            );

            const data = await response.json();
            const elapsed = performance.now() - start;

            if (!response.ok || !Array.isArray(data)) {
                throw new Error("Invalid search response");
            }

            const actualIds = data
                .map(product => Number(product.product_id))
                .sort((a, b) => a - b);

            const expected = expectedIds(query);

            if (JSON.stringify(actualIds) !== JSON.stringify(expected)) {
                throw new Error(`Incorrect search results for query: ${query}`);
            }

            durations.push(elapsed);

            if (elapsed > LIMIT_MS) {
                exceeded++;
            }
        } catch (error) {
            failed++;
            console.error("Request failed:", error.message);
        }
    }

    durations.sort((a, b) => a - b);

    const average = durations.length
        ? durations.reduce((sum, value) => sum + value, 0) / durations.length
        : null;

    const percentile = p => durations.length
        ? durations[Math.ceil(p * durations.length) - 1]
        : null;

    const passed = failed === 0 && exceeded === 0;

    console.log(JSON.stringify({
        total_requests: TOTAL_REQUESTS,
        successful_requests: durations.length,
        failed_requests: failed,
        requests_over_2000_ms: exceeded,
        average_ms: average,
        minimum_ms: durations[0] ?? null,
        maximum_ms: durations.at(-1) ?? null,
        p95_ms: percentile(0.95),
        p99_ms: percentile(0.99),
        threshold_ms: LIMIT_MS,
        result: passed ? "PASS" : "FAIL"
    }, null, 2));

    if (!passed) {
        process.exitCode = 1;
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
