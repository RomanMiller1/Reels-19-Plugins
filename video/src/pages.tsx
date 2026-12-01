import React from 'react';
import {Img, random, staticFile} from 'remotion';
import {BadgeCheck, BookOpen, CircleDot, Code, ClipboardList, FileText, GitPullRequest, Play, Star} from 'lucide-react';
import {C, GH, TEXT, DISPLAY} from './brand';
import {Chip, Mark} from './ui';
import {clamp01, easeOutCubic, lin, spr} from './anim';

/** Every page is laid out at this width and scaled to the card. Text inside comes from BRIEF.md §5.10 only. */
export const PAGE_W = 900;

export type PageProps = {f: number; ev: Record<string, number>; vh: number};
const NEVER = 1e9;
const e = (ev: Record<string, number>, k: string) => (k in ev ? ev[k] : NEVER);

const page: React.CSSProperties = {width: PAGE_W, padding: 40, boxSizing: 'border-box', fontFamily: TEXT, color: C.ink, background: C.white};
const centered = (vh: number): React.CSSProperties => ({...page, minHeight: vh, display: 'flex', flexDirection: 'column', justifyContent: 'center'});

const Pill: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span style={{border: `1.5px solid ${GH.border}`, borderRadius: 999, padding: '3px 14px', fontSize: 18, fontWeight: 500, color: C.graphite, marginLeft: 14}}>
    {children}
  </span>
);
const Avatar: React.FC<{size?: number}> = ({size = 30}) => (
  <span style={{display: 'inline-block', width: size, height: size, borderRadius: '50%', background: C.graphite, marginRight: 14, flexShrink: 0}} />
);
const Sep: React.FC<{m?: number}> = ({m = 24}) => <div style={{height: 1.5, background: GH.border, margin: `${m}px 0`}} />;
const StarBtn: React.FC<{label: string}> = ({label}) => (
  <span style={{display: 'inline-flex', alignItems: 'center', gap: 8, border: `1.5px solid ${GH.border}`, borderRadius: 10, padding: '6px 14px',
    background: GH.address, fontSize: 20, fontWeight: 500, color: C.graphite}}>
    <Star size={20} color={C.graphite} strokeWidth={2} /> {label}
  </span>
);

/* ---------------- B01 TopicPage ---------------- */
export const TOPIC_ORDER = (() => {
  const idx = Array.from({length: 18 * 8}, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(random('grid-' + i) * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, 25);
})();

const TopicHead: React.FC<{size?: number}> = ({size = 40}) => (
  <div style={{display: 'flex', alignItems: 'center'}}>
    <span style={{width: size * 1.4, height: size * 1.4, borderRadius: 10, background: GH.empty, display: 'inline-flex', alignItems: 'center',
      justifyContent: 'center', fontWeight: 600, fontSize: size * 0.75, color: C.graphite, marginRight: 18}}>#</span>
    <span style={{fontWeight: 600, fontSize: size}}>claude-code-plugin</span>
    <span style={{flex: 1}} />
    <StarBtn label="Star" />
  </div>
);

export const TopicPage: React.FC<PageProps> = ({f, ev}) => {
  const sq = 18;
  const gap = 6;
  const a = e(ev, 'g0');
  const b = e(ev, 'g1');
  const litAt = (k: number) => a + ((b - a) * k) / 24;
  const lit = new Map<number, number>();
  TOPIC_ORDER.forEach((cell, k) => lit.set(cell, litAt(k)));
  return (
    <div style={{...page, paddingTop: 22, paddingBottom: 0}}>
      <TopicHead size={32} />
      <div style={{fontSize: 23, color: C.graphite, marginTop: 14}}>Here are 18,692 public repositories matching this topic...</div>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(18, ${sq}px)`, gap, justifyContent: 'center', marginTop: 18}}>
        {Array.from({length: 18 * 8}, (_, i) => {
          const t = lit.get(i);
          const on = t !== undefined && f >= t;
          const p = on ? spr(f - t!, {damping: 10, stiffness: 260}) : 0;
          return (
            <div key={i} style={{width: sq, height: sq, borderRadius: 4, background: on ? C.accent : GH.empty,
              transform: `scale(${on ? 0.6 + 0.4 * p : 1})`}} />
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- B04 Ponytail banner image ---------------- */
export const PonytailImage: React.FC<PageProps> = ({vh}) => {
  const w = Math.min(820, ((vh - 36) * 1449) / 545);
  return (
    <div style={{...centered(vh), padding: 18, alignItems: 'center'}}>
      <Img src={staticFile('assets/ponytail_banner.png')} style={{width: w, height: (w * 545) / 1449, borderRadius: 10, display: 'block'}} />
    </div>
  );
};

/* ---------------- Ponytail dark banner pieces ---------------- */
const DARK = '#0D0D10';
const DIM = '#8B8B93';
const PURPLE = '#A78BFA';
const FIVE = ['11111', '10000', '11110', '00001', '00001', '10001', '01110'];
const GLYPHS = '01{}[]<>/*#$%&=+;:';
const DecorFive: React.FC = () => {
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < 21; r++)
    for (let c = 0; c < 15; c++) {
      const on = FIVE[Math.floor(r / 3)][Math.floor(c / 3)] === '1';
      const ch = GLYPHS[Math.floor(random(`g${r}-${c}`) * GLYPHS.length)];
      cells.push(
        <span key={`${r}-${c}`} style={{width: 15, textAlign: 'center', color: PURPLE, opacity: on ? 0.42 : 0.07}}>{ch}</span>,
      );
    }
  return (
    <div style={{display: 'grid', gridTemplateColumns: 'repeat(15, 15px)', lineHeight: '15px', fontSize: 13, fontFamily: TEXT,
      fontWeight: 600, fontFeatureSettings: '"tnum"', flexShrink: 0}}>
      {cells}
    </div>
  );
};
const monoLabel: React.CSSProperties = {fontSize: 18, letterSpacing: '0.14em', color: DIM, fontWeight: 500, fontFeatureSettings: '"tnum"'};

export const PonytailBenchmark: React.FC<PageProps> = ({f, ev, vh}) => {
  const stats: [string, string][] = [['−53%', 'code'], ['−41%', 'time'], ['−26%', 'cost'], ['−45%', 'tokens']];
  return (
    <div style={centered(vh)}>
      <div style={{background: DARK, borderRadius: 12, padding: '30px 34px', display: 'flex', gap: 34, alignItems: 'center', color: C.white}}>
        <DecorFive />
        <div style={{flex: 1}}>
          <div style={monoLabel}>• NOW SHIPPING</div>
          <div style={{fontSize: 64, fontWeight: 600, marginTop: 8, letterSpacing: '-0.01em'}}>
            Ponytail <span style={{color: PURPLE}}>5</span>
          </div>
          <div style={{fontSize: 22, color: '#C9C9CF', marginTop: 4}}>Rebuilt from the ground up.</div>
          <div data-a="stats" style={{display: 'flex', gap: 22, marginTop: 26}}>
            {stats.map(([n, l]) => (
              <div key={l} data-a={'stat-' + l}>
                <div style={{fontSize: 34, fontWeight: 700, fontFeatureSettings: '"tnum"'}}>
                  {l === 'tokens' ? <Mark f={f} at={e(ev, 'm2')}>{n}</Mark> : n}
                </div>
                <div style={{fontSize: 16, color: DIM, marginTop: 4}}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{fontSize: 18, color: '#C9C9CF', marginTop: 24, lineHeight: 1.4}}>
            And yet <b style={{color: C.white}}>98%</b> of risky logic ships with a test. Without Ponytail: 68%.
          </div>
        </div>
      </div>
      <div style={{textAlign: 'center', fontSize: 24, lineHeight: 1.6, marginTop: 24}}>
        <div>Ponytail 5: rebuilt from the ground up.</div>
        <div data-a="line2">
          -53% code · -41% time · -26% cost · <Mark f={f} at={e(ev, 'm1')}>-45% tokens</Mark>
        </div>
        <div><b>And yet: 98% of risky logic ships with a test.</b> Without Ponytail: 68%.</div>
      </div>
    </div>
  );
};

/* ---------------- B06 Ponytail: Half the code ---------------- */
export const PonytailHalfTheCode: React.FC<PageProps> = ({vh}) => (
  <div style={centered(vh)}>
    <div style={{background: DARK, borderRadius: 12, padding: '48px 44px', color: C.white}}>
      <div style={monoLabel}>LESS CODE, BETTER TESTS</div>
      <div style={{fontSize: 50, fontWeight: 600, marginTop: 16, lineHeight: 1.12, letterSpacing: '-0.01em'}}>Half the code. And yet better.</div>
      <div style={{display: 'flex', gap: 36, marginTop: 44}}>
        <div data-a="b98" style={{flex: 1, padding: 12, margin: -12}}>
          <div style={{fontSize: 104, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em'}}>98%</div>
          <div style={{fontSize: 24, color: '#D4D4DA', marginTop: 16, lineHeight: 1.4}}>
            of risky logic ships with a test (a branch, a loop, a parser, money, security)
          </div>
          <div style={{fontSize: 20, color: DIM, marginTop: 14}}>no skill: 68%</div>
        </div>
        <div style={{width: 1.5, background: '#2A2A31'}} />
        <div style={{flex: 1}}>
          <div style={{fontSize: 104, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em'}}>66%</div>
          <div style={{fontSize: 24, color: '#D4D4DA', marginTop: 16, lineHeight: 1.4}}>of injected bugs are caught by the agent's own tests</div>
        </div>
      </div>
    </div>
  </div>
);

/* ---------------- B07 Unslop repo ---------------- */
export const UnslopRepo: React.FC<PageProps> = () => (
  <div style={page}>
    <div style={{fontSize: 72, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1}}>unslop</div>
    <div style={{fontSize: 25, color: C.graphite, marginTop: 18, lineHeight: 1.45}}>
      Created by Damir Sokolovsky (<span style={{color: GH.link}}>@heydamir</span>), who started the Unslopping series on X.
    </div>
    <Img src={staticFile('assets/unslop_strip.png')} style={{width: 820, height: 410, borderRadius: 10, marginTop: 26, display: 'block'}} />
  </div>
);

/* ---------------- B08/B09 before / after image ---------------- */
export const UnslopBeforeAfter: React.FC<PageProps & {w: number; h: number}> = ({f, ev, w, h}) => {
  const wipe = e(ev, 'wipe');
  const p = clamp01((f - wipe) / 12);
  const bump = e(ev, 'bump');
  const s = f === bump ? 1.03 : f === bump + 1 ? 1.015 : 1;
  const img: React.CSSProperties = {position: 'absolute', inset: 14, width: w - 28, height: h - 28, borderRadius: 8, objectFit: 'cover'};
  return (
    <div style={{position: 'relative', width: w, height: h, transform: `scale(${s})`}}>
      <Img src={staticFile('assets/unslop_before.png')} style={img} />
      {f >= wipe && <Img src={staticFile('assets/unslop_after.png')} style={{...img, clipPath: `inset(0 ${(1 - easeOutCubic(p)) * 100}% 0 0 round 8px)`}} />}
      {f >= wipe && p < 1 && (
        <div style={{position: 'absolute', top: 14, bottom: 14, width: 4, background: C.accent, left: 14 + (w - 28) * easeOutCubic(p) - 2}} />
      )}
    </div>
  );
};

/* ---------------- B10/B11/B12 EGM repo ---------------- */
const EgmIcons: React.FC<{size: number}> = ({size}) => (
  <span style={{display: 'inline-flex', gap: size * 0.15, alignItems: 'center'}}>
    <Img src={staticFile('assets/egm_elephant.png')} style={{height: size, width: (size * 76) / 82}} />
    <Img src={staticFile('assets/egm_goldfish.png')} style={{height: size, width: (size * 77) / 82}} />
  </span>
);

export const EgmRepo: React.FC<PageProps> = ({f, ev}) => (
  <div style={page}>
    <div data-a="crumbs" style={{display: 'inline-flex', alignItems: 'center', fontSize: 26, alignSelf: 'flex-start'}}>
      <BookOpen size={24} color={C.graphite} style={{marginRight: 12}} />
      <span style={{color: GH.link}}><Mark f={f} at={e(ev, 'google')}>google</Mark></span>
      <span style={{color: C.graphite, margin: '0 8px'}}>/</span>
      <span style={{fontWeight: 600, color: GH.link}}>elephant-goldfish-model</span>
      <Pill>Public</Pill>
    </div>
    <Sep />
    <div style={{textAlign: 'center'}}>
      <EgmIcons size={64} />
      <div style={{fontWeight: 600, fontSize: 40, marginTop: 10}}>Elephant-Goldfish Model</div>
      <div style={{fontSize: 24, color: C.graphite, marginTop: 8}}>Design with an elephant. Review with a goldfish.</div>
      <div style={{fontSize: 22, color: GH.link, marginTop: 12}}>Install · Quickstart · Documentation · Website</div>
    </div>
    <div data-a="p1" style={{fontSize: 24, lineHeight: 1.5, marginTop: 30}}>
      Develop ideas with context and review documents with fresh eyes. EGM is an open-source plugin for AI assistants.
    </div>
    <div data-a="p2" style={{fontSize: 24, lineHeight: 1.5, marginTop: 18}}>
      <b>Elephant</b> holds your project context and drafts the specification. <b>Goldfish</b> reviewers examine the draft and referenced source
      material without the earlier conversation, helping expose <Mark f={f} at={e(ev, 'm')}>unstated assumptions and blind spots</Mark>.{' '}
      <b>You</b> make the architectural trade-offs and approve the specification before implementing.
    </div>
  </div>
);

/* ---------------- B12 egm.dev (light) ---------------- */
export const EgmSite: React.FC<PageProps> = ({vh}) => {
  const steps: [React.ReactNode, string, string][] = [
    [<Img key="e" src={staticFile('assets/egm_elephant.png')} style={{height: 30}} />, 'Drafting assistant', 'Knows your goal, the background, and the whole conversation.'],
    [<FileText key="f" size={28} color={C.ink} />, 'Your written plan', 'The only thing the reviewers read.'],
    [<Img key="g" src={staticFile('assets/egm_goldfish.png')} style={{height: 30}} />, 'Fresh reviewers', 'Start from zero and report what is missing or unclear.'],
    [<ClipboardList key="c" size={28} color={C.ink} />, 'The findings', 'You check them and decide what to change.'],
  ];
  return (
    <div style={{...page, minHeight: vh, display: 'flex', flexDirection: 'column'}}>
      <div style={{display: 'flex', alignItems: 'center', fontSize: 22}}>
        <EgmIcons size={28} />
        <span style={{fontWeight: 600, marginLeft: 12}}>Elephant-Goldfish Model</span>
        <span style={{flex: 1}} />
        <span style={{color: C.graphite, display: 'flex', gap: 28}}><span>Guide</span><span>Skills</span><span>24k</span></span>
      </div>
      <Sep m={22} />
      <div style={{flex: 1, display: 'flex', gap: 40, alignItems: 'center'}}>
        <div style={{flex: 1.05}}>
          <div style={{fontSize: 58, fontWeight: 700, lineHeight: 1.04, letterSpacing: '-0.025em'}}>Elephant-Goldfish Model</div>
          <div style={{fontSize: 23, lineHeight: 1.5, color: C.graphite, marginTop: 24}}>
            EGM is an open-source plugin for AI assistants. You develop a plan with an assistant that knows the background. Reviewers that do
            not see the conversation then read the plan and report what is missing or unclear.
          </div>
        </div>
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 30}}>
          {steps.map(([icon, t, d]) => (
            <div key={t} style={{display: 'flex', gap: 18}}>
              <span style={{width: 52, height: 52, borderRadius: 12, border: `1.5px solid ${GH.border}`, display: 'inline-flex', alignItems: 'center',
                justifyContent: 'center', flexShrink: 0}}>{icon}</span>
              <div>
                <div style={{fontSize: 24, fontWeight: 600}}>{t}</div>
                <div style={{fontSize: 20, color: C.graphite, lineHeight: 1.4, marginTop: 4}}>{d}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- B13/B16 Agent Reach repo ---------------- */
const AR_TAGS = ['agent-infrastructure', 'ai-agent', 'ai-search', 'automation', 'bilibili', 'claude-code', 'cli', 'cursor', 'free-api', 'llm-tools',
  'mcp', 'python', 'reddit-scraper', 'twitter-scraper', 'web-scraper', 'xiaohongshu'];

export const AgentReachRepo: React.FC<PageProps> = ({f, ev}) => (
  <div style={page}>
    <div style={{display: 'flex', alignItems: 'center', fontSize: 28}}>
      <Avatar size={34} />
      <span style={{color: GH.link}}>Panniantong</span>
      <span style={{color: C.graphite, margin: '0 8px'}}>/</span>
      <span style={{fontWeight: 600, color: GH.link}}>Agent-Reach</span>
      <Pill>Public</Pill>
    </div>
    <Sep />
    <div data-a="about">
      <div style={{fontSize: 28, fontWeight: 600}}>About</div>
      <div style={{fontSize: 25, lineHeight: 1.5, marginTop: 14}}>
        Give your AI agent eyes to see the entire internet. Read &amp; search Twitter, Reddit, YouTube, GitHub, Bilibili, XiaoHongShu — one CLI,{' '}
        <Mark f={f} at={e(ev, 'm')}>zero API fees</Mark>.
      </div>
    </div>
    <div data-a="tags" style={{display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 22}}>
      {AR_TAGS.map((t) => (
        <span key={t} style={{background: GH.tagBg, color: GH.link, borderRadius: 999, padding: '6px 15px', fontSize: 19, fontWeight: 600}}>{t}</span>
      ))}
    </div>
  </div>
);

/* ---------------- B14 Agent Reach README ---------------- */
const Shield: React.FC<{l: string; r: string}> = ({l, r}) => (
  <span style={{display: 'inline-flex', fontSize: 17, fontWeight: 600, borderRadius: 6, overflow: 'hidden', letterSpacing: '0.04em'}}>
    <span style={{background: C.graphite, color: C.white, padding: '6px 12px'}}>{l}</span>
    <span style={{background: C.accent, color: C.white, padding: '6px 12px'}}>{r}</span>
  </span>
);
const Award: React.FC<{top: string; bottom: string}> = ({top, bottom}) => (
  <span style={{display: 'inline-flex', flexDirection: 'column', alignItems: 'center', border: `1.5px solid ${GH.border}`, borderRadius: 10,
    padding: '8px 18px'}}>
    <span style={{fontSize: 13, letterSpacing: '0.12em', color: C.graphite, fontWeight: 600}}>{top}</span>
    <span style={{fontSize: 19, fontWeight: 700, marginTop: 2}}>{bottom}</span>
  </span>
);
export const AgentReachReadme: React.FC<PageProps> = ({f, ev, vh}) => (
  <div style={{...centered(vh), alignItems: 'center', textAlign: 'center'}}>
    <Img src={staticFile('assets/agent_reach_eye.png')} style={{width: 92, height: (92 * 50) / 64}} />
    <div style={{fontSize: 58, fontWeight: 700, letterSpacing: '-0.02em', marginTop: 8}}>Agent Reach</div>
    <div data-a="lead" style={{fontSize: 28, lineHeight: 1.45, marginTop: 14, maxWidth: 780}}>
      Let your AI agent <Mark f={f} at={e(ev, 'm')}>reach the parts of the internet it can't reach on its own</Mark>
    </div>
    <div style={{fontSize: 22, color: C.graphite, marginTop: 14}}>Let your agent search and read X, Reddit, YouTube, XiaoHongShu...</div>
    <div style={{display: 'flex', gap: 14, marginTop: 26}}>
      <Award top="GITHUB TRENDING" bottom="#1 Repository Of The Day" />
      <Award top="GITHUB TOP REPOSITORY" bottom="Global Rank #115" />
    </div>
    <div style={{display: 'flex', gap: 12, marginTop: 16}}>
      <Shield l="LICENSE" r="MIT" />
      <Shield l="PYTHON" r="3.10+" />
      <Shield l="STARS" r="116K" />
    </div>
  </div>
);

/* ---------------- B15 platform table ---------------- */
const ROWS: [string, string, string][] = [
  ['github', 'default', 'search repos, read a repo/README, read issues and PRs with comments'],
  ['youtube', 'default', 'video info, search, subtitles, speech-to-text'],
  ['web', 'default', 'web search, page reading (fallback)'],
  ['v2ex', 'default', 'hot topics, nodes, topics with replies, users'],
  ['bilibili', 'default', 'search, video info, trending, subtitles'],
  ['reddit', 'optional', 'search posts, read text/comments, browse a subreddit'],
  ['linkedin', 'optional', 'search jobs, read job details'],
  ['xiaohongshu', 'optional', 'search notes, read text, view comments'],
  ['xueqiu', 'optional', 'real-time quotes, stock search, hot posts, hot stocks'],
  ['boss', 'optional', 'job and JD search'],
  ['xiaoyuzhou', 'optional', 'podcast transcription'],
  ['twitter', 'experimental', 'search tweets, profiles, user tweets, threads'],
  ['facebook', 'experimental', 'search, profiles'],
  ['instagram', 'experimental', 'user search, profiles, user posts'],
];
export const PlatformTable: React.FC<PageProps> = ({f, ev, vh}) => {
  const cell: React.CSSProperties = {padding: '0 18px', display: 'flex', alignItems: 'center'};
  return (
    <div style={{width: PAGE_W, padding: '18px 24px', boxSizing: 'border-box', fontFamily: TEXT, display: 'flex', flexDirection: 'column', background: C.white}}>
      <div style={{display: 'grid', gridTemplateColumns: '210px 170px 1fr', height: 58, background: GH.address, borderRadius: 10, fontWeight: 600,
        fontSize: 21, color: C.graphite}}>
        <div style={cell}>Channel</div><div style={cell}>Level</div><div style={cell}>What it does</div>
      </div>
      {ROWS.map(([ch, lvl, what], i) => (
        <div key={ch} data-a={'row-' + ch} style={{minHeight: 64, padding: '8px 0', display: 'grid', gridTemplateColumns: '210px 170px 1fr', fontSize: 22, color: C.ink,
          borderBottom: i < ROWS.length - 1 ? `1.5px solid ${GH.border}` : undefined}}>
          <div style={{...cell, fontWeight: 500}}>
            {f >= e(ev, ch) ? <Chip text={ch} size={22} f={f} at={e(ev, ch)} style={{margin: '0 -10px'}} /> : ch}
          </div>
          <div style={{...cell, color: C.graphite}}>{lvl}</div>
          <div style={{...cell, lineHeight: 1.3}}>{what}</div>
        </div>
      ))}
    </div>
  );
};

/* ---------------- B17 Claude Code Setup (marketplace, light) ---------------- */
export const SetupMarketplace: React.FC<PageProps> = ({vh}) => (
  <div style={{...page, minHeight: vh}}>
    <div style={{display: 'flex', alignItems: 'center', fontSize: 19, color: C.graphite}}>
      <span style={{fontWeight: 600, color: C.ink}}>Claude Marketplace</span>
      <span style={{flex: 1}} />
      <span>Home · Connectors and plugins · Agents and products</span>
    </div>
    <Sep m={22} />
    <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 18}}>
      <span style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, letterSpacing: '-0.015em', lineHeight: 1.05}}>Claude Code Setup</span>
      <BadgeCheck size={46} color={C.accent} strokeWidth={2.2} />
    </div>
    <div style={{fontSize: 24, lineHeight: 1.5, color: C.graphite, marginTop: 18}}>
      Analyze codebases and recommend tailored Claude Code automations such as hooks, skills, MCP servers, and subagents.
    </div>
    <div style={{marginTop: 26, borderTop: `1.5px solid ${GH.border}`}}>
      {[['Install in', 'Claude Code'], ['Plugin source', 'View source'], ['Installs', '195,067']].map(([k, v]) => (
        <div key={k} style={{display: 'flex', justifyContent: 'space-between', fontSize: 22, padding: '13px 0', borderBottom: `1.5px solid ${GH.border}`}}>
          <span style={{color: C.graphite}}>{k}</span>
          <span style={{fontWeight: 600, color: v === 'View source' ? GH.link : C.ink}}>{v}</span>
        </div>
      ))}
    </div>
  </div>
);

/* ---------------- B18 repo folder ---------------- */
export const SetupRepoFolder: React.FC<PageProps> = ({f, ev, vh}) => {
  const tabs: [React.ReactNode, string, boolean][] = [
    [<Code key="c" size={22} />, 'Code', true],
    [<CircleDot key="i" size={22} />, 'Issues 1.1k', false],
    [<GitPullRequest key="p" size={22} />, 'Pull requests 224', false],
    [<Play key="a" size={22} />, 'Actions', false],
  ];
  return (
    <div style={{...centered(vh), justifyContent: 'flex-start', paddingTop: 70}}>
      <div data-a="crumbs" style={{display: 'inline-flex', alignItems: 'center', fontSize: 30, alignSelf: 'flex-start'}}>
        <Avatar size={36} />
        <Mark f={f} at={e(ev, 'm')}>
          <span style={{color: 'inherit'}}>anthropics</span>
          <span style={{margin: '0 8px'}}>/</span>
          <span style={{fontWeight: 600}}>claude-plugins-official</span>
        </Mark>
        <Pill>Public</Pill>
      </div>
      <div style={{display: 'flex', gap: 30, marginTop: 30, fontSize: 22, color: C.graphite, borderBottom: `1.5px solid ${GH.border}`}}>
        {tabs.map(([icon, label, on]) => (
          <span key={label} style={{display: 'inline-flex', alignItems: 'center', gap: 8, paddingBottom: 14, color: on ? C.ink : C.graphite,
            fontWeight: on ? 600 : 400, borderBottom: on ? `3px solid ${C.ink}` : '3px solid transparent', marginBottom: -1.5}}>
            {icon} {label}
          </span>
        ))}
      </div>
      <div style={{fontSize: 27, marginTop: 34}}>
        <span style={{color: GH.link}}>claude-plugins-official</span> / <span style={{color: GH.link}}>plugins</span> /{' '}
        <span style={{fontWeight: 600}}>claude-code-setup</span> /
      </div>
    </div>
  );
};

/* ---------------- B19 What It Does ---------------- */
const ITEMS: [string, string, string][] = [
  ['mcp', 'MCP Servers', 'External integrations (context7 for docs, Playwright for frontend)'],
  ['skills', 'Skills', 'Packaged expertise (Plan agent, frontend-design)'],
  ['hooks', 'Hooks', 'Automatic actions (auto-format, auto-lint, block sensitive files)'],
  ['subagents', 'Subagents', 'Specialized reviewers (security, performance, accessibility)'],
  ['slash', 'Slash Commands', 'Quick workflows (/test, /pr-review, /explain)'],
];
export const SetupWhatItDoes: React.FC<PageProps> = ({f, ev}) => (
  <div style={page}>
    <div style={{fontSize: 36, fontWeight: 600, paddingBottom: 12, borderBottom: `1.5px solid ${GH.border}`}}>What It Does</div>
    <div data-a="intro" style={{fontSize: 24, lineHeight: 1.5, marginTop: 18}}>
      Claude uses this skill to <Mark f={f} at={e(ev, 'm')}>scan your codebase</Mark> and recommend the top 1-2 automations in each category:
    </div>
    <ul style={{margin: '14px 0 0', paddingLeft: 30, fontSize: 24, lineHeight: 1.5}}>
      {ITEMS.map(([k, name, d]) => (
        <li key={k} data-a={'li-' + k} style={{marginTop: 8}}>
          {f >= e(ev, k) ? <Chip text={name} size={24} f={f} at={e(ev, k)} style={{margin: '-4px -6px', verticalAlign: 'baseline'}} /> : <b>{name}</b>}
          {' '}- <span style={{color: C.graphite}}>{d}</span>
        </li>
      ))}
    </ul>
  </div>
);

/* ---------------- B20 How to use ---------------- */
export const SetupHowToUse: React.FC<PageProps> = ({f, ev, vh}) => (
  <div style={{...centered(vh)}}>
    <div data-a="para" style={{fontSize: 31, lineHeight: 1.55}}>
      <b>How to use:</b> Invoke the automation recommender with prompts like “recommend automations for this project”, “help me set up Claude
      Code”, or “what hooks should I use?” The plugin will analyze your codebase and{' '}
      <Mark f={f} at={e(ev, 'm')}>surface the top 1-2 highest-value recommendations per category</Mark>.
    </div>
  </div>
);

/* ---------------- B21 topic list ---------------- */
const REPOS: [string, string, string, string][] = [
  ['thedotmack', 'claude-mem', '119.5k', 'Gives Claude memory of past sessions'],
  ['obra', 'superpowers', '325.7k', 'Makes Claude plan, test and check its work before it writes code'],
  ['affaan-m', 'ECC', '310.2k', 'A big pack of skills, memory, security and agent setups'],
  ['mattpocock', 'skills', '332.1k', 'The everyday coding skills a working engineer uses'],
  ['msitarzewski', 'agency-agents', '170.1k', 'A full team of specialist AI agents'],
  ['Graphify-Labs', 'graphify', '153k', 'Maps your whole codebase into a knowledge graph'],
  ['JuliusBrussee', 'caveman', '122.6k', 'Makes Claude answer in fewer words to save tokens'],
  ['multica-ai', 'andrej-karpathy-skills', '235.5k', "One CLAUDE.md file that stops Claude's most common coding mistakes"],
];
export const TopicList: React.FC<PageProps> = () => (
  <div style={page}>
    <TopicHead size={34} />
    <div style={{fontSize: 22, color: C.graphite, marginTop: 18, marginBottom: 6}}>Here are 18,692 public repositories matching this topic...</div>
    {REPOS.map(([o, n, s, d]) => (
      <div key={n} style={{border: `1.5px solid ${GH.border}`, borderRadius: 14, padding: '22px 24px', marginTop: 18}}>
        <div style={{display: 'flex', alignItems: 'center', fontSize: 25}}>
          <Avatar size={32} />
          <span style={{color: GH.link}}>{o}</span>
          <span style={{color: C.graphite, margin: '0 8px'}}>/</span>
          <span style={{color: GH.link, fontWeight: 600}}>{n}</span>
          <span style={{flex: 1}} />
          <StarBtn label={s} />
        </div>
        <div style={{fontSize: 22, color: C.graphite, marginTop: 12, lineHeight: 1.4}}>{d}</div>
      </div>
    ))}
  </div>
);
