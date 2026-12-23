const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
    const names = process.argv.slice(2);
    const browsers = names.length ? names : [ 'chromium', 'firefox', 'webkit' ];

    for (const name of browsers) {
        if (![ 'chromium', 'firefox', 'webkit' ].includes(name)) {
            throw new Error(`Unknown browser engine: ${name}`);
        }
        const browser = await playwright[name].launch();
        try {
            const version = browser.version();
            if (process.env.EXPECTED_BROWSER_VERSION) {
                assert.ok(version.startsWith(process.env.EXPECTED_BROWSER_VERSION), `Unexpected ${name} version: ${version}`);
            }
            const page = await browser.newPage();
            const luxonDirectory = path.resolve(path.dirname(require.resolve('luxon')), '..', '..');
            const luxonPath = path.join(luxonDirectory, 'build', 'global', 'luxon.min.js');
            await page.addScriptTag({ path: luxonPath });
            await page.addScriptTag({ path: path.join(__dirname, '..', 'dist', 'index.js') });
            const result = await page.evaluate(() => {
                const instant = window.luxon.DateTime.fromISO('2026-12-23T11:00:00Z');
                return {
                    beats: window.luxonBeats.beats(instant),
                    centibeats: window.luxonBeats.toFormat(instant, "'@'BBB.BB"),
                    escaped: window.luxonBeats.toFormat(instant, "'BBB' '@'BBB"),
                    parsed: window.luxonBeats.fromBeats(500, '2026-12-23T00:00:00Z').toUTC().toFormat('HH:mm:ss'),
                    noPrototypePatch: typeof instant.beats === 'undefined' &&
                        typeof window.luxon.DateTime.fromBeats === 'undefined',
                };
            });
            assert.deepEqual(result, {
                beats: '@500',
                centibeats: '@500.00',
                escaped: 'BBB @500',
                parsed: '11:00:00',
                noPrototypePatch: true,
            });

            const esmLuxonPath = path.join(luxonDirectory, 'build', 'es6', 'luxon.mjs');
            const esmEntryPath = path.join(__dirname, '..', 'dist', 'index.mjs');
            await page.route('https://luxon-beats.test/**', async route => {
                const pathname = new URL(route.request().url()).pathname;
                const modulePath = pathname === '/luxon.mjs'
                    ? esmLuxonPath
                    : pathname === '/index.mjs'
                        ? esmEntryPath
                        : null;
                if (!modulePath) {
                    await route.abort();
                    return;
                }

                await route.fulfill({
                    contentType: 'text/javascript',
                    headers: { 'access-control-allow-origin': '*' },
                    body: fs.readFileSync(modulePath, 'utf8'),
                });
            });
            await page.setContent(`
                <script type="importmap">
                    {"imports":{
                        "luxon":"https://luxon-beats.test/luxon.mjs",
                        "luxon-beats":"https://luxon-beats.test/index.mjs"
                    }}
                </script>
                <script type="module">
                    import { DateTime } from 'luxon';
                    import { beats, fromBeats, toFormat } from 'luxon-beats';
                    const instant = DateTime.fromISO('2026-12-23T11:00:00Z');
                    window.esmResult = {
                        beats: beats(instant),
                        centibeats: toFormat(instant, "'@'BBB.BB"),
                        parsed: fromBeats(500, '2026-12-23T00:00:00Z').toUTC().toFormat('HH:mm:ss'),
                    };
                </script>
            `);
            await page.waitForFunction(() => window.esmResult !== undefined);
            assert.deepEqual(await page.evaluate(() => window.esmResult), {
                beats: '@500',
                centibeats: '@500.00',
                parsed: '11:00:00',
            });
            console.log(`${name} ${version} browser smoke test passed`);
        } finally {
            await browser.close();
        }
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
