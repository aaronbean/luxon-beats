const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const luxon = require('luxon');
const { DateTime } = luxon;
const luxonBeats = require('./dist/index.js');
const { beats, fromBeats, toFormat } = luxonBeats;

test('exports helpers without modifying Luxon', () => {
    assert.equal(DateTime.prototype.beats, undefined);
    assert.equal(DateTime.fromBeats, undefined);
    assert.equal(DateTime.fromISO('2026-12-23T11:00:00Z').toFormat("'@'BBB"), '@BBB');
});

test('keeps CommonJS and ESM helpers in parity for edge cases', async () => {
    const [ esmBeats, esmLuxon ] = await Promise.all([
        import('./dist/index.mjs'),
        import('luxon'),
    ]);
    const dates = [
        '2026-12-23T23:00:24.623Z',
        '2026-12-23T23:00:24.624Z',
        '2026-12-24T22:59:59.568Z',
        'not-a-date',
    ];
    const formats = [
        "'@'B / '@'BBB / '@'BBB.BB",
        "'BBB.BB' 'B'",
        "yyyy-MM-dd '@'BBB",
    ];

    for (const date of dates) {
        const cjsDateTime = DateTime.fromISO(date);
        const esmDateTime = esmLuxon.DateTime.fromISO(date);
        for (const withCentibeats of [ false, true ]) {
            assert.equal(esmBeats.beats(esmDateTime, withCentibeats), beats(cjsDateTime, withCentibeats));
        }
        for (const format of formats) {
            assert.equal(esmBeats.toFormat(esmDateTime, format), toFormat(cjsDateTime, format));
        }
    }

    for (const [ value, referenceDate ] of [
        [ '@500', '2026-12-23T00:00:00Z' ],
        [ 999.99999, '2026-12-23T00:00:00+01:00' ],
        [ 500, '2026-12-23T23:30:00Z' ],
        [ '@1000', '2026-12-23T00:00:00Z' ],
        [ 500, 'not-a-date' ],
    ]) {
        const cjsDateTime = fromBeats(value, referenceDate);
        const esmDateTime = esmBeats.fromBeats(value, referenceDate);
        assert.equal(esmDateTime.isValid, cjsDateTime.isValid);
        assert.equal(esmDateTime.toISO(), cjsDateTime.toISO());
    }
});

test('formats integer and centibeats at midnight and noon', () => {
    const midnightBMT = DateTime.fromISO('2026-12-23T23:00:00Z');
    const noonBMT = DateTime.fromISO('2026-12-23T11:00:00Z');

    assert.equal(beats(midnightBMT), '@000');
    assert.equal(beats(midnightBMT, true), '@000.00');
    assert.equal(toFormat(midnightBMT, "'@'BBB"), '@000');
    assert.equal(toFormat(midnightBMT, "'@'BBB.BB"), '@000.00');
    assert.equal(toFormat(midnightBMT, "'@'B"), '@0');
    assert.equal(beats(noonBMT), '@500');
    assert.equal(toFormat(noonBMT, "yyyy-MM-dd '@'BBB"), '2026-12-23 @500');
    assert.equal(toFormat(noonBMT, "'@'B / '@'BBB / '@'BBB.BB"), '@500 / @500 / @500.00');
});

test('does not replace beat-like tokens inside Luxon quoted literals', () => {
    const noonBMT = DateTime.fromISO('2026-12-23T11:00:00Z');

    assert.equal(toFormat(noonBMT, "'BBB' '@'BBB"), 'BBB @500');
    assert.equal(toFormat(noonBMT, "'BBB.BB' 'B'"), 'BBB.BB B');
    assert.equal(toFormat(noonBMT, "''BBB"), "'500");
    assert.equal(toFormat(noonBMT, 'yyyy BBBB'), '2026 BBBB');
});

test('rounds centibeats and wraps at BMT midnight', () => {
    const belowHalf = DateTime.fromISO('2026-12-23T23:00:24.623Z');
    const atHalf = DateTime.fromISO('2026-12-23T23:00:24.624Z');
    const oneSecondBeforeMidnight = DateTime.fromISO('2026-12-24T22:59:59Z');

    assert.equal(beats(belowHalf, true), '@000.28');
    assert.equal(beats(atHalf, true), '@000.29');
    assert.equal(toFormat(atHalf, "'@'BBB.BB"), '@000.29');
    assert.equal(beats(oneSecondBeforeMidnight), '@999');
    assert.equal(beats(oneSecondBeforeMidnight, true), '@999.99');
    assert.equal(beats(DateTime.fromISO('2026-12-24T22:59:59.568Z'), true), '@000.00');
});

test('converts beat values to Luxon DateTimes using fixed UTC+1', () => {
    const fromBeatsDateTime = fromBeats('@500', '2026-12-23T00:00:00Z');

    assert.equal(fromBeatsDateTime.toUTC().toISO(), '2026-12-23T11:00:00.000Z');
    assert.equal(fromBeats(0, '2026-12-23T00:00:00Z').toUTC().toISO(), '2026-12-22T23:00:00.000Z');
    assert.equal(fromBeats(999, '2026-12-23T00:00:00Z').isValid, true);
    assert.equal(fromBeats(500, DateTime.fromISO('2026-12-23T00:00:00Z')).toUTC().toISO(), '2026-12-23T11:00:00.000Z');
    assert.equal(fromBeats(500, new Date('2026-12-23T00:00:00Z')).toUTC().toISO(), '2026-12-23T11:00:00.000Z');
    assert.equal(fromBeats(500, Date.parse('2026-12-23T00:00:00Z')).toUTC().toISO(), '2026-12-23T11:00:00.000Z');
});

test('rounds reverse conversions to the nearest millisecond, including rollover', () => {
    const reference = '2026-12-23T00:00:00+01:00';

    assert.equal(fromBeats(999.99999, reference).toUTC().toISO(), '2026-12-23T22:59:59.999Z');
    assert.equal(fromBeats(999.999999, reference).toUTC().toISO(), '2026-12-23T23:00:00.000Z');
    assert.equal(fromBeats('@999.99', '2026-12-24T00:00:00Z').toUTC().toISO(), '2026-12-24T22:59:59.136Z');
});

test('rejects invalid beat and reference-date inputs', () => {
    for (const value of [ '@1000', '-1', 'not-a-beat', Number.NaN, '', '  ', '@', '@ 500', '500junk', '12.3.4', 'Infinity', Infinity, -Infinity, null, false ]) {
        assert.equal(fromBeats(value).isValid, false, `accepted ${String(value)}`);
    }

    assert.equal(fromBeats(' @5e2 ', '2026-12-23T00:00:00Z').toUTC().toISO(), '2026-12-23T11:00:00.000Z');
    assert.equal(fromBeats(500, 'not-a-date').isValid, false);
    assert.equal(fromBeats(500, null).isValid, false);
    assert.equal(fromBeats(500, 0).toUTC().toISO(), '1970-01-01T11:00:00.000Z');
});

test('returns Luxon invalid values for invalid beat inputs and formats invalid DateTimes', () => {
    const invalid = fromBeats('@1000');

    assert.equal(invalid.isValid, false);
    assert.equal(beats(DateTime.invalid('test')), 'Invalid DateTime');
    assert.equal(toFormat(DateTime.invalid('test'), "'@'BBB"), 'Invalid DateTime');
});

test('uses the fixed UTC+1 offset across DST and leap days', () => {
    for (const date of [ '2026-03-29T11:00:00Z', '2026-10-25T11:00:00Z', '2024-02-29T11:00:00Z' ]) {
        assert.equal(beats(DateTime.fromISO(date)), '@500');
    }
    assert.equal(fromBeats(500, '2024-02-29T00:00:00Z').toUTC().toISO(), '2024-02-29T11:00:00.000Z');
    assert.equal(fromBeats(500, '2026-12-23T23:30:00Z').toUTC().toISO(), '2026-12-24T11:00:00.000Z');
    assert.equal(fromBeats(0, 0).toUTC().toISO(), '1969-12-31T23:00:00.000Z');
});

test('parses date-only reference strings in the host local timezone', () => {
    const script = `
        const { fromBeats } = require('./dist/index.js');
        console.log(fromBeats(500, '2026-12-23').toUTC().toISO());
        console.log(fromBeats(500, '2026-12-23T00:00:00+01:00').toUTC().toISO());
    `;
    const output = execFileSync(process.execPath, [ '-e', script ], {
        cwd: __dirname,
        env: { ...process.env, TZ: 'Pacific/Kiritimati' },
        encoding: 'utf8',
    });

    assert.deepEqual(output.trim().split(/\r?\n/), [
        '2026-12-22T11:00:00.000Z',
        '2026-12-23T11:00:00.000Z',
    ]);
});

function browserContext() {
    const context = vm.createContext({});
    context.self = context;
    const luxonDirectory = path.resolve(path.dirname(require.resolve('luxon')), '..', '..');
    const luxonPath = path.join(luxonDirectory, 'build', 'global', 'luxon.min.js');
    vm.runInContext(fs.readFileSync(luxonPath, 'utf8'), context);
    return context;
}

test('loads as a browser global', () => {
    const context = browserContext();

    vm.runInContext(fs.readFileSync(path.join(__dirname, 'dist', 'index.js'), 'utf8'), context);

    assert.notEqual(context.luxonBeats, context.luxon);
    assert.equal(context.luxonBeats.beats(context.luxon.DateTime.fromISO('2026-12-23T11:00:00Z')), '@500');
});

test('loads through an AMD define function', () => {
    const context = browserContext();
    let dependencies;
    let factory;

    context.define = (deps, callback) => {
        dependencies = Array.from(deps);
        factory = callback;
    };
    context.define.amd = {};
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'dist', 'index.js'), 'utf8'), context);

    assert.deepEqual(dependencies, [ 'exports', 'luxon' ]);
    const helpers = {};
    factory(helpers, context.luxon);
    assert.deepEqual(Object.keys(helpers).sort(), [ 'beats', 'default', 'fromBeats', 'toFormat' ]);
    assert.equal(helpers.beats(context.luxon.DateTime.fromISO('2026-12-23T11:00:00Z')), '@500');
});
