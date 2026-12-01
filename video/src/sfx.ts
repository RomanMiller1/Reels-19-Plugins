import durations from './sfx_durations.json';
import {beat, beats, LEAD, sec, syncF} from './timeline';
import {hubTimes, tileLitAt} from './layers';
import {TOPIC_ORDER} from './pages';

export type Sfx = {file: string; at: number; gain: number; why: string};
const D = durations as Record<string, number>;
const len = (file: string) => Math.ceil(D[file] * 30);

/** Every SFX point from beats.json, mapped to the frame where its visual event happens (§8). */
const raw: Sfx[] = [];
const add = (file: string, at: number, gain: number, why: string) => raw.push({file, at: Math.max(0, Math.round(at)), gain, why});
const w = (id: string, word: string) => syncF(beat(id), word);

// B01
{
  const b = beat('B01');
  add('whoosh_short.wav', b.from, -16, 'B01 beat');
  add('click.wav', b.from + 2, -12, 'B01 cursor grab');
  add('pop.wav', b.from, -14, 'B01 header chip');
  const g0 = sec(b.sync![0].t);
  const g1 = sec(b.sync![1].t);
  for (let k = 1; k < TOPIC_ORDER.length; k += 2) add('tick.wav', g0 + ((g1 - g0) * k) / 24, -22, `B01 square ${k + 1}`);
}
// B02 hub
{
  const b = beat('B02');
  const t = hubTimes();
  add('whoosh_down.wav', b.from, -16, 'B02 beat');
  add('pop_low.wav', b.from + 3, -14, 'B02 hub in');
  let n = 0;
  for (let k = 1; k < 25; k += 2) {
    add(`blip_${String((n % 12) + 1).padStart(2, '0')}.wav`, tileLitAt(k, t), -18, `B02 tile ${k + 1}`);
    n++;
  }
  add('riser.wav', t.lit1 - len('riser.wav'), -18, 'B02 riser → лучше');
  add('impact.wav', t.lit1, -10, 'B02 лучше');
  add('pop_high.wav', t.lit1 + 3, -14, 'B02 ×10 chip');
}
// B03
add('whoosh_short.wav', beat('B03').from, -18, 'B03 beat');
add('pop.wav', w('B03', 'бесплатны') - LEAD, -12, 'B03 chip');
// TITLE beats
for (const b of beats.filter((x) => x.layout === 'TITLE')) {
  add('whoosh_short.wav', b.from, -16, `${b.id} beat`);
  add('pop.wav', Math.max(sec(b.header!.chip_on_word_t!) - LEAD, b.from + 4), -12, `${b.id} chip`);
  add('pop_high.wav', sec(b.name!.on_word_t), -14, `${b.id} name`);
  if (b.name!.line2_on_word_t !== undefined) add('pop_high.wav', sec(b.name!.line2_on_word_t), -14, `${b.id} name line 2`);
}
// B05
add('zoom_in.wav', w('B05', 'Claude'), -18, 'B05 zoom');
add('marker.wav', w('B05', 'в 2 раза') - LEAD, -14, 'B05 marker 1');
add('marker.wav', w('B05', 'токенов') - LEAD, -14, 'B05 marker 2');
// B06
add('whoosh_short.wav', beat('B06').from, -18, 'B06 beat');
add('click.wav', w('B06', 'точности') - LEAD, -12, 'B06 selection');
add('pop.wav', w('B06', 'точности') - LEAD, -12, 'B06 chip');
// B08 / B09
add('click.wav', beat('B08').from + 6, -12, 'B08 selection');
add('pop.wav', w('B08', 'страшненькие') - LEAD, -12, 'B08 chip');
add('whoosh_long.wav', beat('B09').from, -16, 'B09 wipe');
add('pop.wav', w('B09', 'дизайнер') - LEAD, -12, 'B09 chip');
// B11 / B12
add('zoom_in.wav', beat('B11').from, -18, 'B11 zoom');
add('marker.wav', w('B11', 'кривой') - LEAD, -14, 'B11 marker');
add('whoosh_short.wav', beat('B12').from, -18, 'B12 beat');
add('marker.wav', w('B12', 'Google') - LEAD, -14, 'B12 marker');
add('pop.wav', w('B12', 'Google') - LEAD, -12, 'B12 chip');
// B14–B16
add('marker.wav', w('B14', 'угодно') - LEAD, -14, 'B14 marker');
add('pop.wav', w('B14', 'угодно') - LEAD, -12, 'B14 chip');
for (const x of ['LinkedIn', 'Instagram', 'X', 'Reddit']) add('pop_high.wav', w('B15', x) - LEAD, -14, `B15 ${x}`);
add('zoom_in.wav', beat('B16').from, -18, 'B16 zoom');
add('pop.wav', w('B16', 'копейки') - LEAD, -12, 'B16 chip');
add('marker.wav', w('B16', 'API') - LEAD, -14, 'B16 marker');
// B18–B20
add('marker.wav', w('B18', 'Anthropic') - LEAD, -14, 'B18 marker');
add('pop.wav', w('B18', 'Anthropic') - LEAD, -12, 'B18 chip');
add('marker.wav', Math.max(beat('B19').from + 4, w('B19', 'сканирует') - LEAD), -14, 'B19 marker');
for (const x of ['скиллы', 'субагентов', 'MCP-серверы']) add('pop_high.wav', w('B19', x) - LEAD, -14, `B19 ${x}`);
add('whoosh_short.wav', beat('B20').from, -18, 'B20 beat');
add('marker.wav', w('B20', 'отсекает') - LEAD, -14, 'B20 marker');
add('pop.wav', w('B20', 'лишнее') - LEAD, -12, 'B20 chip');
// B21 / B22
add('whoosh_long.wav', beat('B21').from, -14, 'B21 scroll');
add('pop.wav', w('B21', '20') - LEAD, -12, 'B21 chip');
add('whoosh_short.wav', beat('B22').from, -18, 'B22 beat');
add('pop.wav', w('B22', 'пиши'), -12, 'B22 CTA line');
add('ding.wav', w('B22', 'комментариях') - LEAD, -12, 'B22 CLAUDE chip');
add('sparkle.wav', w('B22', 'комментариях') - LEAD, -16, 'B22 CLAUDE chip');

/**
 * §8 rules: events closer than 3 frames → keep the louder; never more than 3 sounds at once.
 * Louder events are placed first; ties keep the earlier-listed event.
 */
const resolve = (events: Sfx[]) => {
  // the riser is a 1.4 s build placed explicitly by §8 (ends on «лучше»): it is not a transient,
  // so it is exempt from the 3-frame proximity rule and placed first; it still counts toward "max 3 at once"
  const isRiser = (e: Sfx) => e.file === 'riser.wav';
  const order = events.map((e, i) => ({e, i})).sort((a, b) => Number(isRiser(b.e)) - Number(isRiser(a.e)) || b.e.gain - a.e.gain || a.i - b.i);
  const kept: Sfx[] = [];
  const dropped: (Sfx & {reason: string})[] = [];
  for (const {e} of order) {
    const near = isRiser(e) ? undefined : kept.find((k) => !isRiser(k) && Math.abs(k.at - e.at) < 3);
    if (near) {
      dropped.push({...e, reason: `within 3f of ${near.file} (${near.why})`});
      continue;
    }
    const end = e.at + len(e.file);
    let over = false;
    for (let fr = e.at; fr < end && !over; fr++) {
      const n = kept.filter((k) => fr >= k.at && fr < k.at + len(k.file)).length;
      if (n >= 3) over = true;
    }
    if (over) {
      dropped.push({...e, reason: 'would be a 4th simultaneous sound'});
      continue;
    }
    kept.push(e);
  }
  return {kept: kept.sort((a, b) => a.at - b.at), dropped};
};

export const SFX = resolve(raw);
