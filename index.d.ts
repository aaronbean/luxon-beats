import luxon = require('luxon');

declare function beats(dateTime: luxon.DateTime, withCentibeats?: boolean): string;

declare function fromBeats(
    beatInput: string | number,
    referenceDate?: luxon.DateTime | Date | number | string
): luxon.DateTime;

declare function toFormat(
    dateTime: luxon.DateTime,
    format: string,
    options?: Parameters<luxon.DateTime['toFormat']>[1]
): string;

type LuxonBeatsHelpers = {
    beats: typeof beats;
    fromBeats: typeof fromBeats;
    toFormat: typeof toFormat;
};

declare const luxonBeats: LuxonBeatsHelpers & {
    default: LuxonBeatsHelpers;
};

export = luxonBeats;
