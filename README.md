# luxon-beats

A lightweight [Luxon](https://moment.github.io/luxon/) extension that adds **Swatch Internet Time (`.beats`)** formatting, parsing, and custom format tokens.

## Installation

```bash
npm install luxon luxon-beats
```

The package supports Luxon `^3.0.0` and Node.js 22 or later.

## Usage

```javascript
const { DateTime } = require('luxon');
const luxonBeats = require('luxon-beats');

// 1. Format beat values explicitly
const now = DateTime.fromISO('2026-12-23T11:00:00Z'); // 12:00:00 UTC+1 (Biel Mean Time)
console.log(luxonBeats.beats(now));       // "@500"
console.log(luxonBeats.beats(now, true)); // "@500.00"

// 2. Use custom tokens alongside Luxon's formatting tokens
console.log(luxonBeats.toFormat(now, "yyyy-MM-dd '@'BBB"));     // "2026-12-23 @500"
console.log(luxonBeats.toFormat(now, "yyyy-MM-dd '@'BBB.BB"));  // "2026-12-23 @500.00"
console.log(luxonBeats.toFormat(DateTime.fromISO('2026-12-23T23:05:00Z'), "'@'B / '@'BBB")); // "@4 / @004"

// 3. Parsing .beats back into a Luxon DateTime
const parsed = luxonBeats.fromBeats('@500', '2026-12-23T00:00:00Z');
console.log(parsed.toUTC().toISO()); // "2026-12-23T11:00:00.000Z"
```

For Node.js ESM projects and bundlers, the package also provides named exports:

```javascript
import { DateTime } from 'luxon';
import { beats, fromBeats, toFormat } from 'luxon-beats';

const now = DateTime.fromISO('2026-12-23T11:00:00Z');
console.log(beats(now)); // "@500"
console.log(toFormat(now, "'@'BBB.BB")); // "@500.00"
console.log(fromBeats(500).toISO());
```

### Browser and AMD

The CommonJS, AMD, and browser-global builds are generated at `dist/index.js` from the shared implementation. Luxon must be loaded before the extension. The browser build exposes the helpers as `luxonBeats` and does not modify Luxon's `DateTime` class or prototype.
Serve both dependencies from your application's own static assets and adjust these paths to match your setup.

```html
<script src="/vendor/luxon.min.js"></script>
<script src="/vendor/luxon-beats/dist/index.js"></script>
<script>
    const now = luxon.DateTime.fromISO('2026-12-23T11:00:00Z');
    console.log(luxonBeats.beats(now)); // "@500"
</script>
```

For native browser ESM, use an import map to resolve Luxon and the package:

```html
<script type="importmap">
{
    "imports": {
        "luxon": "/vendor/luxon/build/es6/luxon.mjs",
        "luxon-beats": "/vendor/luxon-beats/dist/index.mjs"
    }
}
</script>
<script type="module">
    import { DateTime } from 'luxon';
    import { beats, toFormat } from 'luxon-beats';

    const now = DateTime.fromISO('2026-12-23T11:00:00Z');
    console.log(beats(now)); // "@500"
    console.log(toFormat(now, "'@'BBB.BB")); // "@500.00"
</script>
```

With an AMD loader, configure the `luxon` and `luxon-beats` paths, then load the extension:

```javascript
require(['luxon', 'luxon-beats'], function (luxon, luxonBeats) {
    const now = luxon.DateTime.fromISO('2026-12-23T11:00:00Z');
    console.log(luxonBeats.beats(now)); // "@500"
});
```

## Supported Format Tokens

| Token | Output Example | Description |
| :--- | :--- | :--- |
| `BBB` | `042`, `500` | 3-digit zero-padded `.beats` (`000`–`999`) |
| `BBB.BB` | `042.15`, `500.00` | Zero-padded `.beats` with centibeats (`000.00`–`999.99`) |
| `B` | `42`, `500` | Unpadded integer `.beats` (`0`–`999`) |

Use Luxon's single-quoted literals to include text or symbols that overlap with its format tokens, for example `"'@'BBB"`.

## API

- `luxonBeats.beats(dateTime, withCentibeats?)` — Returns the beat value with an `@` prefix; with `true`, includes two decimal places.
- `luxonBeats.fromBeats(value, referenceDate?)` — Converts a beat string or number into a Luxon `DateTime`. The reference may be a `DateTime`, JavaScript `Date`, epoch-millisecond number, or ISO date/time string. Beat values must be finite and in the range `0` to less than `1000`. Strings may have surrounding whitespace and an optional `@` prefix, but must otherwise be complete decimal numbers (including optional sign or exponent).
- `luxonBeats.toFormat(dateTime, format, options?)` — Formats a Luxon `DateTime` with the custom beat tokens plus Luxon's standard tokens and options.
- Invalid beat or reference-date inputs return a Luxon invalid `DateTime`.
- The helpers are explicit; requiring `luxon-beats` does not patch or otherwise modify Luxon.

`luxon-beats` uses Biel Mean Time (UTC+1) and does not apply daylight-saving time. Luxon parses reference-date strings without an offset, including date-only strings, in the host's local timezone. The resulting instant is converted to UTC+1, and its UTC+1 calendar date is used. For a predictable date, provide an explicit offset, for example `2026-12-23T00:00:00+01:00`. If omitted, the current date in UTC+1 is used.

Centibeats round to the nearest hundredth, with exact halfway values rounded up, and wrap to `@000.00` if they round up at midnight. `fromBeats` rounds to the nearest millisecond. Values sufficiently close to 1000 can therefore produce midnight on the following UTC+1 date.

## Development

```bash
npm ci
npm run build
npm run check
npm run pack:check
npm run test:package
npx playwright install chromium firefox webkit
npm run test:browser
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for supported development versions.

## Support

You can support the project at [Ko-fi](https://ko-fi.com/aaronbean).

## License

MIT
