import { DateTime, FixedOffsetZone } from 'luxon';

const MS_PER_BEAT = 86400;
const BMT_ZONE = FixedOffsetZone.instance(60);

function millisecondsSinceMidnight(dateTime) {
    const bmt = dateTime.setZone(BMT_ZONE);

    return (
        bmt.hour * 3600000 +
        bmt.minute * 60000 +
        bmt.second * 1000 +
        bmt.millisecond
    );
}

function formatCentibeats(milliseconds) {
    const rounded = Math.round(milliseconds / (MS_PER_BEAT / 100)) % 100000;
    const whole = Math.floor(rounded / 100).toString().padStart(3, '0');
    const fraction = (rounded % 100).toString().padStart(2, '0');
    return `${whole}.${fraction}`;
}

function replaceBeatTokens(format, values, escapedQuotePlaceholder) {
    let output = '';
    let inQuotedLiteral = false;

    for (let index = 0; index < format.length; index += 1) {
        const character = format[index];

        if (character === "'") {
            output += character;
            if (format[index + 1] === "'") {
                output += escapedQuotePlaceholder;
                index += 1;
            } else {
                inQuotedLiteral = !inQuotedLiteral;
            }
            continue;
        }

        if (!inQuotedLiteral) {
            const previous = format[index - 1];
            const token = format.startsWith('BBB.BB', index)
                ? 'BBB.BB'
                : format.startsWith('BBB', index)
                    ? 'BBB'
                    : character === 'B'
                        ? 'B'
                        : null;
            const next = token ? format[index + token.length] : null;
            const hasTokenBoundary = (!previous || !/[A-Za-z]/.test(previous)) &&
                (!next || !/[A-Za-z]/.test(next));

            if (token && hasTokenBoundary) {
                output += values[token];
                index += token.length - 1;
                continue;
            }
        }

        output += character;
    }

    return output;
}

function beats(dateTime, withCentibeats = false) {
    if (!dateTime.isValid) {
        return dateTime.toISO() || 'Invalid DateTime';
    }

    const milliseconds = millisecondsSinceMidnight(dateTime);

    return withCentibeats
        ? `@${formatCentibeats(milliseconds)}`
        : `@${Math.floor(milliseconds / MS_PER_BEAT).toString().padStart(3, '0')}`;
}

function fromBeats(beatInput, referenceDate) {
    let numericBeats = beatInput;
    if (typeof beatInput === 'string') {
        const value = beatInput.trim().replace(/^@/, '');
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) {
            return DateTime.invalid('Invalid beat value');
        }
        numericBeats = Number(value);
    }

    if (typeof numericBeats !== 'number' || !Number.isFinite(numericBeats) || numericBeats < 0 || numericBeats >= 1000) {
        return DateTime.invalid('Invalid beat value');
    }

    let base;
    if (referenceDate === undefined) {
        base = DateTime.now();
    } else if (DateTime.isDateTime(referenceDate)) {
        base = referenceDate;
    } else if (referenceDate instanceof Date) {
        base = DateTime.fromJSDate(referenceDate);
    } else if (typeof referenceDate === 'number') {
        base = DateTime.fromMillis(referenceDate);
    } else if (typeof referenceDate === 'string') {
        base = DateTime.fromISO(referenceDate);
    } else {
        return DateTime.invalid('Invalid reference date');
    }

    if (!base.isValid) {
        return base;
    }

    return base.setZone(BMT_ZONE).startOf('day')
        .plus({ milliseconds: Math.round(numericBeats * MS_PER_BEAT) });
}

function toFormat(dateTime, format, options) {
    if (!dateTime.isValid || typeof format !== 'string') {
        return dateTime.toFormat(format, options);
    }

    const milliseconds = millisecondsSinceMidnight(dateTime);
    const wholeBeats = Math.floor(milliseconds / MS_PER_BEAT);
    const values = {
        'BBB.BB': formatCentibeats(milliseconds),
        BBB: wholeBeats.toString().padStart(3, '0'),
        B: wholeBeats.toString(),
    };
    let escapedQuotePlaceholder = '\uE000';
    while (format.includes(escapedQuotePlaceholder)) {
        escapedQuotePlaceholder += '\uE000';
    }

    return dateTime.toFormat(replaceBeatTokens(format, values, escapedQuotePlaceholder), options)
        .split(escapedQuotePlaceholder).join("'");
}

const luxonBeats = { beats, fromBeats, toFormat };

export { beats, fromBeats, toFormat };
export default luxonBeats;
