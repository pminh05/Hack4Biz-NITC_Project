// The demo clock [ASM §Crit-DOC]: every figure counts from the dataset's assessment date (evalDate, 03/12/2026),
// so a time shown next to them takes that date with the real time of day. Stored times (consent, run, review,
// audit) stay real; only what a person reads goes through here.
import { lang } from '@biz/contracts';
import { dmy } from '../steps/format.ts';

const HM = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });

/** '2026-12-15T19:55:00Z' with evalDate '2026-12-03' → '02:55, 3 Dec 2026' ('02:55 03/12/2026' in Vietnamese; Vietnam time of day). */
export function demoTime(iso: string, evalDate: string): string {
  const p = Object.fromEntries(HM.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  if (lang() === 'en') return `${p.hour}:${p.minute}, ${dmy(evalDate)}`;
  return `${p.hour}:${p.minute} ${evalDate.slice(8, 10)}/${evalDate.slice(5, 7)}/${evalDate.slice(0, 4)}`;
}
