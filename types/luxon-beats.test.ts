import { DateTime } from 'luxon';
import '..';
import beats = require('luxon-beats');

const instant = DateTime.fromISO('2026-12-23T11:00:00Z');
const integerBeats: string = beats.beats(instant);
const centibeats: string = beats.beats(instant, true);
const parsed: DateTime = beats.fromBeats('@500', '2026-12-23');
const numericParsed: DateTime = beats.fromBeats(500);
const customFormat: string = beats.toFormat(instant, "yyyy-MM-dd '@'BBB.BB");

// @ts-expect-error Beat inputs must be strings or numbers.
beats.fromBeats({});
// @ts-expect-error The centibeat flag must be boolean.
beats.beats(instant, 'yes');
// @ts-expect-error Luxon is not modified with extension methods.
instant.beats();

void integerBeats;
void centibeats;
void parsed;
void numericParsed;
void customFormat;
