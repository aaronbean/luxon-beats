import type { DateTime } from 'luxon';

export declare function beats(dateTime: DateTime, withCentibeats?: boolean): string;

export declare function fromBeats(
    beatInput: string | number,
    referenceDate?: DateTime | Date | number | string
): DateTime;

export declare function toFormat(
    dateTime: DateTime,
    format: string,
    options?: Parameters<DateTime['toFormat']>[1]
): string;

declare const luxonBeats: {
    beats: typeof beats;
    fromBeats: typeof fromBeats;
    toFormat: typeof toFormat;
};

export default luxonBeats;
