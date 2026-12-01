import React from 'react';
import {beat, beats, Beat, LEAD, sec, syncF} from './timeline';
import * as P from './pages';

export type Rect = {x: number; y: number; w: number; h: number};
export type CamKey = {at: number; s: number; a: string | string[]; align?: 'center' | 'top'; dur?: number; noFit?: boolean};
export type Spec = {
  key: string; // content instance: consecutive specs with the same key share one mounted page
  beat: string;
  from: number;
  to: number;
  frame: 'browser' | 'plain';
  rect: Rect;
  url?: string;
  tab?: string;
  page: React.FC<any>;
  ev?: Record<string, number>;
  cam?: CamKey[];
  sel?: {a: string; at: number; pad?: number}[];
  cut?: boolean;
  pulse?: number;
  newGroup?: boolean;
  fill?: boolean; // page fills the viewport exactly (gets w/h)
};

// §4 layouts
// v2: the face stays on screen from B04 to B21, so every card lives above it (caption / name at y 848, face box from y 980)
export const R = {
  B01: {x: 90, y: 360, w: 900, h: 430},
  SPLIT: {x: 90, y: 160, w: 900, h: 630},
  TITLE: {x: 90, y: 360, w: 900, h: 430},
  CARD: {x: 90, y: 160, w: 900, h: 630},
};
const SQUARE = {x: 225, y: 160, w: 630, h: 630};
export const CHROME_H = 116; // tab bar 64 + address bar 52

const B = (id: string) => beat(id);
const lead = (f: number) => f - LEAD;
const sw = (b: Beat, w: string) => lead(syncF(b, w));

const specs: Spec[] = [];
const add = (s: Omit<Spec, 'from' | 'to'> & {from?: number; to?: number}) => {
  const b = B(s.beat);
  specs.push({from: b.from, to: b.to!, ...s} as Spec);
};

const ghTopic = {url: 'github.com/topics/claude-code-plugin', tab: 'claude-code-plugin · GitHub'};
const ponytail = {url: 'github.com/DietrichGebert/ponytail', tab: 'GitHub - DietrichGebert/ponytail'};

// B01
{
  const b = B('B01');
  add({key: 'topic', beat: 'B01', frame: 'browser', rect: R.B01, ...ghTopic, page: P.TopicPage,
    ev: {g0: sec(b.sync![0].t), g1: sec(b.sync![1].t)}, pulse: sec(b.sync![1].t)});
}
// B04–B06 Ponytail
add({key: 'pt-img', beat: 'B04', frame: 'browser', rect: R.TITLE, ...ponytail, page: P.PonytailImage, newGroup: true});
{
  const b = B('B05');
  add({key: 'pt-bench', beat: 'B05', frame: 'browser', rect: R.SPLIT, ...ponytail, page: P.PonytailBenchmark,
    ev: {m1: sw(b, 'в 2 раза'), m2: sw(b, 'токенов')},
    cam: [{at: syncF(b, 'Claude'), s: 1.3, a: ['stat-tokens', 'line2'], dur: 24, noFit: true}]});
}
{
  const b = B('B06');
  add({key: 'pt-half', beat: 'B06', frame: 'browser', rect: R.CARD, ...ponytail, page: P.PonytailHalfTheCode,
    cam: [{at: syncF(b, 'качестве'), s: 1.55, a: 'b98', noFit: true}], sel: [{a: 'b98', at: sw(b, 'точности'), pad: 6}]});
}
// B07–B09 Unslop
add({key: 'unslop-repo', beat: 'B07', frame: 'browser', rect: R.TITLE, url: 'github.com/heydamir/unslop', tab: 'GitHub - heydamir/unslop',
  page: P.UnslopRepo, newGroup: true});
{
  const b8 = B('B08');
  const b9 = B('B09');
  const ev = {bump: sw(b8, 'страшненькие'), wipe: b9.from};
  const sel = [{a: '__card', at: b8.from + 6, pad: 0}];
  add({key: 'unslop-img', beat: 'B08', frame: 'plain', rect: SQUARE, page: P.UnslopBeforeAfter, ev, sel, fill: true});
  add({key: 'unslop-img', beat: 'B09', frame: 'plain', rect: SQUARE, page: P.UnslopBeforeAfter, ev, sel, fill: true});
}
// B10–B12 EGM
const egm = {url: 'github.com/google/elephant-goldfish-model', tab: 'GitHub - google/elephant-goldfish-model'};
{
  const b11 = B('B11');
  const b12 = B('B12');
  add({key: 'egm-repo', beat: 'B10', frame: 'browser', rect: R.TITLE, ...egm, page: P.EgmRepo, newGroup: true});
  add({key: 'egm-repo', beat: 'B11', frame: 'browser', rect: R.SPLIT, ...egm, page: P.EgmRepo, ev: {m: sw(b11, 'кривой')},
    cam: [{at: b11.from, s: 1.16, a: 'p2', align: 'center'}]});
  const cutF = syncF(b12, 'тысячи');
  add({key: 'egm-site', beat: 'B12', to: cutF, frame: 'browser', rect: R.CARD, url: 'egm.dev', tab: 'Elephant-Goldfish Model', page: P.EgmSite});
  add({key: 'egm-repo-2', beat: 'B12', from: cutF, frame: 'browser', rect: R.CARD, ...egm, page: P.EgmRepo, cut: true,
    ev: {google: sw(b12, 'Google')}, cam: [{at: cutF - 30, s: 2.1, a: 'crumbs', align: 'center', dur: 1}]});
}
// B13–B16 Agent Reach
const ar = {url: 'github.com/Panniantong/Agent-Reach', tab: 'GitHub - Panniantong/Agent-Reach'};
add({key: 'ar-repo', beat: 'B13', frame: 'browser', rect: R.TITLE, ...ar, page: P.AgentReachRepo, newGroup: true});
{
  const b = B('B14');
  add({key: 'ar-readme', beat: 'B14', frame: 'browser', rect: R.SPLIT, url: 'github.com/Panniantong/Agent-Reach/blob/main/docs/README_en.md',
    tab: 'Agent-Reach/README_en.md', page: P.AgentReachReadme, ev: {m: sw(b, 'угодно')}});
}
{
  const b = B('B15');
  const ev: Record<string, number> = {};
  for (const [w, ch] of [['LinkedIn', 'linkedin'], ['Instagram', 'instagram'], ['X', 'twitter'], ['Reddit', 'reddit']]) ev[ch] = sw(b, w);
  // the table is taller than the card now: the camera follows the highlighted rows
  const cam = [['linkedin', b.from + 2], ['instagram', ev.instagram - 8], ['twitter', ev.twitter - 8], ['reddit', ev.reddit - 8]].map(
    ([a, at]) => ({at: at as number, s: 1, a: 'row-' + a, dur: 12}));
  add({key: 'ar-table', beat: 'B15', frame: 'plain', rect: R.CARD, page: P.PlatformTable, ev, cam});
}
{
  const b = B('B16');
  add({key: 'ar-repo-2', beat: 'B16', frame: 'browser', rect: R.SPLIT, ...ar, page: P.AgentReachRepo, ev: {m: sw(b, 'API')},
    cam: [{at: b.from, s: 1.22, a: 'about', align: 'center'}]});
}
// B17–B20 Claude Code Setup
{
  add({key: 'setup-mkt', beat: 'B17', frame: 'browser', rect: R.TITLE, url: 'claude.com/marketplace/plugins/claude-code-setup',
    tab: 'Claude Code Setup', page: P.SetupMarketplace, newGroup: true});
  const repo = {url: 'github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-code-setup', tab: 'claude-plugins-official'};
  const b18 = B('B18');
  add({key: 'setup-folder', beat: 'B18', frame: 'browser', rect: R.SPLIT, ...repo, page: P.SetupRepoFolder, ev: {m: sw(b18, 'Anthropic')},
    cam: [{at: b18.from + 4, s: 1.12, a: 'crumbs', align: 'center', dur: 24}]});
  const b19 = B('B19');
  add({key: 'setup-what', beat: 'B19', frame: 'browser', rect: R.SPLIT, ...repo, page: P.SetupWhatItDoes,
    ev: {m: Math.max(b19.from + 4, sw(b19, 'сканирует')), skills: sw(b19, 'скиллы'), subagents: sw(b19, 'субагентов'), mcp: sw(b19, 'MCP-серверы')}});
  const b20 = B('B20');
  add({key: 'setup-how', beat: 'B20', frame: 'browser', rect: R.SPLIT, url: 'claude.com/marketplace/plugins/claude-code-setup',
    tab: 'Claude Code Setup', page: P.SetupHowToUse, ev: {m: sw(b20, 'отсекает')},
    cam: [{at: b20.from + 8, s: 1.1, a: 'para', align: 'center', dur: 24}]});
}
// B21 topic list: fast upward scroll (1.2 s, ease-out)
{
  add({key: 'topic-list', beat: 'B21', frame: 'browser', rect: R.CARD, ...ghTopic, page: P.TopicList, newGroup: true,
    cam: [{at: B('B21').from + 4, s: 1, a: '__end', dur: 36}]});
}

export type Group = {specs: Spec[]; from: number; to: number};
export const groups: Group[] = [];
for (const s of specs) {
  const g = groups[groups.length - 1];
  const prev = g?.specs[g.specs.length - 1];
  if (g && !s.newGroup && prev.to === s.from && prev.frame === s.frame) {
    g.specs.push(s);
    g.to = s.to;
  } else groups.push({specs: [s], from: s.from, to: s.to});
}

/** The beat that starts right when a group ends (decides how the card leaves). */
export const nextBeatAfter = (frame: number) => beats.find((b) => b.from === frame);
