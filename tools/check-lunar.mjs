/* Лунные дни и Луна в lunar.mjs — сверка с внешними источниками и границы цикла (25.09.2026).
   · JPL Horizons (NASA): новолуние 11.09.2026 — 03:27 UTC; восход Луны (верхний край, с рефракцией) в Москве — 03:03–03:05 UTC,
     в Петербурге — 03:33 UTC. Москва встретила новолуние после восхода, Петербург — до: в этом цикле номер лунного дня
     в Петербурге на один больше московского, это не ошибка расчета, а место.
   · mirkosmosa.ru, Москва, сентябрь 2026: лунные дни каждых календарных суток — таблица ниже, день в день.
   · Каждое новолуние 2026 года: последний день цикла (29-й или 30-й) кончается в новолуние, 1-й с него начинается.
     Раньше последний день кончался следующим восходом, и 1-й выпадал из суток (Москва, 11.09.2026: «29, 30» вместо «29, 30, 1»,
     а 30-й тянулся до восхода 12 сентября).   node tools/check-lunar.mjs */
import assert from 'node:assert/strict';
import { lunarDay, lunarDaysBetween, newMoonBefore, moonrisesBetween, moonPhasesBetween, lunarPeriodText } from '../backend/lunar.mjs';
import { placeOf, placeForTz } from '../backend/place.mjs';

const MOSCOW = [55.7558, 37.6173], SPB = [59.9386, 30.3141], NSK = [55.03, 82.92];
const HOUR = 3600e3, DAY = 864e5;
const utc = (s) => Date.parse(s + 'Z');
const iso = (ms) => new Date(ms).toISOString().slice(0, 16);
const near = (ms, at, minutes, what) => assert.ok(ms != null && Math.abs(ms - utc(at)) <= minutes * 60e3, `${what}: ${ms == null ? 'нет' : iso(ms)}, JPL — ${at} UTC ±${minutes} мин`);

/* 1. JPL Horizons */
const nm = newMoonBefore(utc('2026-09-12T00:00'));
near(nm, '2026-09-11T03:27', 2, 'новолуние');
near(moonrisesBetween(utc('2026-09-11T00:00'), utc('2026-09-11T12:00'), ...MOSCOW)[0], '2026-09-11T03:04', 3, 'восход Луны в Москве');
near(moonrisesBetween(utc('2026-09-11T00:00'), utc('2026-09-11T12:00'), ...SPB)[0], '2026-09-11T03:33', 3, 'восход Луны в Петербурге');

/* 2. mirkosmosa.ru: Москва, сентябрь 2026. Ряд лунных дней месяца идет без щелей; сутки — по Москве (UTC+3 круглый год) */
const SEPTEMBER = ['20,21', '21,22', '22,23', '23,24', '24,25', '25,26', '26', '26,27', '27,28', '28,29', '29,30,1', '1,2', '2,3', '3,4', '4,5',
  '5,6', '6,7', '7,8', '8,9', '9,10', '10,11', '11,12', '12,13', '13,14', '14,15', '15,16', '16,17', '17,18', '18,19', '19,20'];
const month = [];
for (let t = utc('2026-08-31T21:00'); t < utc('2026-09-30T21:00');) { const d = lunarDay(t, ...MOSCOW); assert.ok(d && d.to > t, `Москва, ${iso(t)}: у лунного дня есть конец`); month.push(d); t = d.to + 1000; }
month.slice(1).forEach((d, i) => {
  const prev = month[i];
  assert.ok(Math.abs(d.from - prev.to) < 1000, `Москва: ${d.n}-й начался в ${iso(d.from)}, а ${prev.n}-й кончился в ${iso(prev.to)}`);
  assert.equal(d.n, prev.n >= 29 && d.from === d.newMoon ? 1 : prev.n + 1, `Москва: после ${prev.n}-го идет ${d.n}-й (${iso(d.from)})`);
});
SEPTEMBER.forEach((want, i) => {
  const start = Date.UTC(2026, 8, i + 1) - 3 * HOUR, end = start + DAY;
  const got = month.filter((d) => d.from < end && d.to > start).map((d) => d.n).join(',');
  assert.equal(got, want, `Москва, ${i + 1} сентября: лунные дни ${got}, у mirkosmosa — ${want}`);
});
/* сутки новолуния так, как их отдает сервер (lunarDaysBetween): 30-й кончается новолунием, 1-й с него начинается */
const [, d30, d1] = lunarDaysBetween(utc('2026-09-10T21:00'), utc('2026-09-11T21:00'), ...MOSCOW);
assert.ok(d30.n === 30 && d30.to === nm && d1.n === 1 && d1.from === nm, `Москва, 11 сентября: 30-й до ${iso(d30.to)}, 1-й с ${iso(d1.from)}`);
/* Петербург: 1-й лунный день — шесть минут между новолунием и восходом, и он не выпадает */
const spb = lunarDaysBetween(utc('2026-09-10T21:00'), utc('2026-09-11T21:00'), ...SPB);
assert.deepEqual(spb.map((d) => d.n), [29, 1, 2], `Петербург, 11 сентября: ${spb.map((d) => d.n)}`);
assert.ok(spb[1].to - spb[1].from < 10 * 60e3, 'в Петербурге 1-й лунный день короче десяти минут');
assert.equal(lunarDay(utc('2026-09-25T07:30'), ...SPB).n, month.find((d) => d.from <= utc('2026-09-25T07:30') && d.to > utc('2026-09-25T07:30')).n + 1,
  '25.09 утром в Петербурге лунный день на один больше московского');

/* 3. Каждое новолуние 2026 года в трех городах: последний день цикла кончается в новолуние, 1-й с него начинается */
const newMoons = moonPhasesBetween(utc('2026-01-01T00:00'), utc('2027-01-01T00:00')).filter((p) => p.phase === 'new').map((p) => p.at);
assert.equal(newMoons.length, 12, 'в 2026 году двенадцать новолуний');
for (const at of newMoons) for (const [name, lat, lon] of [['Москва', ...MOSCOW], ['Петербург', ...SPB], ['Новосибирск', ...NSK]]) {
  const last = lunarDay(at - 60e3, lat, lon), first = lunarDay(at + 60e3, lat, lon);
  assert.ok((last.n === 29 || last.n === 30) && Math.abs(last.to - at) < 1000, `${name}, новолуние ${iso(at)}: ${last.n}-й кончается в ${iso(last.to)}`);
  assert.ok(first.n === 1 && Math.abs(first.from - at) < 1000, `${name}, новолуние ${iso(at)}: сразу после него ${first.n}-й с ${iso(first.from)}`);
}

/* 4. За полярным кругом восхода может не быть сутками — расчет не падает, номер в пределах 1–30 */
for (let i = 0; i < 30; i += 3) {
  const t = utc('2026-12-01T12:00') + i * DAY, d = lunarDay(t, 78.22, 15.65);
  assert.ok(d && d.n >= 1 && d.n <= 30 && (d.to === null || d.to > t), `Лонгйир, ${iso(t)}: ${JSON.stringify(d)}`);
}
/* 5. Место «сейчас» (place.mjs) — одно правило для лунного дня, пуша, неба. Анкета спрашивает город рождения: его координаты — пока
      устройство в его поясе; в другом поясе — опорный город пояса, время — по поясу устройства */
const who = (city, lat, lon, tz, device) => ({ city, lat, lon, tz, preferences: JSON.stringify(device ? { tz: device } : {}) });
let at = placeOf(who('Санкт-Петербург', ...SPB, 'Europe/Moscow', 'Europe/Moscow'));
assert.ok(at.source === 'profile' && at.name === 'Санкт-Петербург' && at.tz === 'Europe/Moscow', 'в своем поясе — город анкеты: ' + JSON.stringify(at));
at = placeOf(who('Новосибирск', ...NSK, 'Asia/Novosibirsk', 'Europe/Moscow'));
assert.ok(at.source === 'tz' && at.name === 'Москва' && at.tz === 'Europe/Moscow', 'устройство в другом поясе — опорный город пояса, а не город рождения: ' + JSON.stringify(at));
assert.ok(!lunarPeriodText(lunarDay(utc('2026-09-25T12:00'), at.lat, at.lon), at.tz).includes('21:'), 'время лунного дня — по часам устройства, не по новосибирским');
at = placeOf(who('Новосибирск', ...NSK, 'Asia/Novosibirsk', ''));
assert.ok(at.source === 'profile' && at.tz === 'Asia/Novosibirsk', 'пояс устройства неизвестен — город анкеты и его пояс');
at = placeOf({ preferences: JSON.stringify({ tz: 'Asia/Yekaterinburg' }) });
assert.ok(at.source === 'tz' && at.name === 'Екатеринбург', 'без анкеты — опорный город пояса устройства');
at = placeOf(who('', null, null, '', 'America/Lima'));
assert.ok(at.source === 'default' && at.name === 'Москва' && at.tz === 'America/Lima', 'пояса нет в таблице и нет анкеты — Москва, но время по поясу устройства');
assert.equal(placeForTz(undefined).name, 'Москва', 'приветствие без пояса (лендинг) — Москва');
/* родившийся в Новосибирске в Москве 25.09 в 16:00 МСК видит московский 14-й, а не новосибирский 15-й (восход там в 14:43 МСК) */
assert.equal(lunarDay(utc('2026-09-25T13:00'), ...[placeOf(who('Новосибирск', ...NSK, 'Asia/Novosibirsk', 'Europe/Moscow'))].map((p) => [p.lat, p.lon])[0]).n, 14);
assert.equal(lunarDay(utc('2026-09-25T13:00'), ...NSK).n, 15, 'а по городу рождения было бы 15');

console.log('PASS: лунные дни — новолуние и восходы сходятся с JPL, сентябрь 2026 по Москве — с mirkosmosa, границы всех новолуний 2026 года; место «сейчас» — одно правило (place.mjs)');
