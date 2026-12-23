const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const npm = process.env.npm_execpath;

if (!npm) {
    throw new Error('Run this check via npm run test:package');
}

const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'luxon-beats-consumer-'));

function runNpm(args, cwd) {
    return execFileSync(process.execPath, [ npm, ...args ], { cwd, encoding: 'utf8' });
}

function pack(directory) {
    const output = runNpm([ 'pack', '--json', '--ignore-scripts', '--pack-destination', temporaryDirectory, directory ], root);
    return path.join(temporaryDirectory, JSON.parse(output)[0].filename);
}

try {
    const packageTarball = pack(root);
    const luxonDirectory = path.resolve(path.dirname(require.resolve('luxon')), '..', '..');
    const luxonTarball = pack(luxonDirectory);
    const luxonTypesTarball = pack(path.dirname(require.resolve('@types/luxon/package.json')));
    fs.writeFileSync(path.join(temporaryDirectory, 'package.json'), '{"private":true}');
    runNpm([
        'install',
        '--offline',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--package-lock=false',
        packageTarball,
        luxonTarball,
        luxonTypesTarball,
    ], temporaryDirectory);

    execFileSync(process.execPath, [ '-e', `
        const assert = require('node:assert/strict');
        const luxon = require('luxon');
        const beats = require('luxon-beats');
        const instant = luxon.DateTime.fromISO('2026-12-23T11:00:00Z');
        assert.equal(beats.beats(instant), '@500');
        assert.equal(beats.toFormat(instant, "'@'BBB.BB"), '@500.00');
        assert.equal(beats.fromBeats(500, '2026-12-23T00:00:00Z').toUTC().toFormat('HH:mm:ss'), '11:00:00');
        assert.equal(luxon.DateTime.prototype.beats, undefined);
        assert.equal(luxon.DateTime.fromBeats, undefined);
    ` ], { cwd: temporaryDirectory, stdio: 'inherit' });

    execFileSync(process.execPath, [ '--input-type=module', '-e', `
        import assert from 'node:assert/strict';
        import { DateTime } from 'luxon';
        import { beats, fromBeats, toFormat } from 'luxon-beats';
        import luxonBeats from 'luxon-beats';
        const instant = DateTime.fromISO('2026-12-23T11:00:00Z');
        assert.equal(beats(instant), '@500');
        assert.equal(luxonBeats.beats(instant), '@500');
        assert.equal(toFormat(instant, "'@'BBB.BB"), '@500.00');
        assert.equal(fromBeats(500, '2026-12-23T00:00:00Z').toUTC().toFormat('HH:mm:ss'), '11:00:00');
    ` ], { cwd: temporaryDirectory, stdio: 'inherit' });

    fs.writeFileSync(path.join(temporaryDirectory, 'consumer.ts'), `
        import beats = require('luxon-beats');
        import { DateTime } from 'luxon';
        const instance: DateTime = DateTime.fromISO('2026-12-23T11:00:00Z');
        const formatted: string = beats.beats(instance, true);
        const parsed: DateTime = beats.fromBeats(500);
        const customFormat: string = beats.toFormat(instance, "'@'BBB.BB");
        // @ts-expect-error Invalid beat inputs must be rejected.
        beats.fromBeats({});
        void formatted;
        void parsed;
        void customFormat;
    `);
    fs.writeFileSync(path.join(temporaryDirectory, 'consumer.mts'), `
        import { DateTime } from 'luxon';
        import { beats, fromBeats, toFormat } from 'luxon-beats';
        import luxonBeats from 'luxon-beats';
        const instance: DateTime = DateTime.fromISO('2026-12-23T11:00:00Z');
        const formatted: string = beats(instance, true);
        const defaultFormatted: string = luxonBeats.beats(instance);
        const parsed: DateTime = fromBeats(500);
        const customFormat: string = toFormat(instance, "'@'BBB.BB");
        // @ts-expect-error Invalid beat inputs must be rejected.
        fromBeats({});
        void formatted;
        void defaultFormatted;
        void parsed;
        void customFormat;
    `);
    for (const compiler of [ 'typescript', 'typescript5' ]) {
        const manifest = require.resolve(`${compiler}/package.json`);
        for (const source of [ 'consumer.ts', 'consumer.mts' ]) {
            execFileSync(process.execPath, [
                path.join(path.dirname(manifest), require(manifest).bin.tsc),
                '--noEmit',
                '--strict',
                '--module',
                'Node16',
                '--moduleResolution',
                'Node16',
                source,
            ], { cwd: temporaryDirectory, stdio: 'inherit' });
        }
    }

    assert.ok(fs.existsSync(path.join(temporaryDirectory, 'node_modules', 'luxon-beats', 'LICENSE')));
    console.log('Packed CommonJS, ESM, and TypeScript consumer checks passed');
} finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
