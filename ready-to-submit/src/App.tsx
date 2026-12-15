import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  ExternalLink,
  Mail,
  MessageCircleQuestion,
  PenLine,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  AT_SUBMISSION,
  AUTHOR_BADGES,
  BADGES,
  NICE,
  badgesOf,
  reproEligible,
  URLS,
  evaluate,
  kindOf,
  multiItems,
  verdictOf,
  visibleQuestions,
  type Answers,
  type BadgeId,
  type Decision,
  type Item,
  type Verdict,
} from './data';
import { sound } from './sound';

const V: Record<Verdict, { c: string; bg: string; icon: LucideIcon; label: string }> = {
  ok: { c: '#16875c', bg: '#e5f5ee', icon: Check, label: 'Good' },
  later: { c: '#a8690b', bg: '#fdf3e1', icon: PenLine, label: 'Add before submitting' },
  must: { c: '#d23b48', bg: '#fdebed', icon: X, label: 'Must fix' },
  ask: { c: '#00769c', bg: '#e6f5fa', icon: MessageCircleQuestion, label: 'Check with the editors' },
  out: { c: '#4a5866', bg: '#eef1f4', icon: Ban, label: 'Out of scope' },
};

const DECISION: Record<Decision, { title: string; stamp: string; c: string; sub: (n: number) => string }> = {
  ready: {
    title: 'Ready to submit!',
    stamp: 'Ready',
    c: '#009dd0',
    sub: () => 'Nothing blocks your submission. Tidy up the small things below and go.',
  },
  notready: {
    title: 'Not ready – yet.',
    stamp: 'Not ready',
    c: '#d23b48',
    sub: (n) => `${n === 1 ? 'One thing needs' : `${n} things need`} fixing first. You’re closer than you think.`,
  },
  inquiry: {
    title: 'Do a pre-submission inquiry',
    stamp: 'Ask first',
    c: '#00769c',
    sub: () => 'Let the editors check the fit before you invest more time. It’s quick and free.',
  },
  out: {
    title: 'Out of scope, sorry!',
    stamp: 'Out of scope',
    c: '#4a5866',
    sub: () => 'This one isn’t for Replication Research – but here’s where it could go.',
  },
};

const LS_MUTE = 'r2-ready.muted';

export default function App() {
  const [screen, setScreen] = useState<'start' | 'quiz' | 'result'>('start');
  const [answers, setAnswers] = useState<Answers>({});
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [muted, setMuted] = useState(() => localStorage.getItem(LS_MUTE) === '1');
  const timer = useRef<number | undefined>(undefined);
  const [flying, setFlying] = useState<{ ids: BadgeId[]; tx: number; ty: number; key: number } | null>(null);
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const ansRef = useRef(answers);
  ansRef.current = answers;

  useEffect(() => {
    sound.setMuted(muted);
    localStorage.setItem(LS_MUTE, muted ? '1' : '0');
  }, [muted]);

  const vis = visibleQuestions(answers);
  const q = vis[Math.min(idx, vis.length - 1)];
  const kind = kindOf(answers);
  // before the article type is known, show the length of the most common path (replication)
  const shown = kind ? vis : visibleQuestions({ kind: 0 });
  const items = q?.multi ? multiItems(q, kind) : [];

  // preload the multi-select state when arriving at a question
  useEffect(() => {
    const a = answers[q?.id ?? ''];
    setSel(Array.isArray(a) ? a : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, screen]);

  const start = () => {
    sound.unlock();
    sound.whoosh();
    clearTimeout(timer.current);
    setAnswers({});
    setIdx(0);
    setPicked(null);
    setLeaving(false);
    setScreen('quiz');
    window.scrollTo({ top: 0 });
  };

  const finish = () => {
    setScreen('result');
    window.scrollTo({ top: 0 });
  };

  const advance = () => {
    clearTimeout(timer.current);
    const a = ansRef.current;
    const list = visibleQuestions(a);
    const cur = list[idx];
    const v = cur ? verdictOf(cur, a[cur.id], kindOf(a)) : undefined;
    if (v === 'out' || idx + 1 >= list.length) {
      finish();
      return;
    }
    setLeaving(true);
    sound.whoosh();
    window.setTimeout(() => {
      setIdx((i) => i + 1);
      setPicked(null);
      setLeaving(false);
    }, 230);
  };

  const pick = (i: number) => {
    if (!q?.options || picked !== null || leaving) return;
    sound.tap(idx);
    setPicked(i);
    const next = { ...answers, [q.id]: i };
    // a new article type changes which questions follow: forget the old path
    if (q.id === 'kind' && answers.kind !== i) for (const k of Object.keys(next)) if (k !== 'kind') delete next[k];
    setAnswers(next);
    ansRef.current = next;
    const v = q.options[i].verdict;
    window.setTimeout(() => sound[v](), 110);
    const had = badgesOf(answers);
    const fresh = badgesOf(next).filter((b) => !had.includes(b));
    if (fresh.length) {
      // badges pop up mid-screen, then fly into the shelf in the header
      window.setTimeout(() => {
        const r = shelfRef.current?.getBoundingClientRect();
        const tx = r ? r.right - 20 - window.innerWidth / 2 : window.innerWidth / 2 - 60;
        const ty = r ? r.top + r.height / 2 - window.innerHeight * 0.42 : -window.innerHeight * 0.4;
        setFlying({ ids: fresh, tx, ty, key: Date.now() });
        sound.badge();
      }, 420);
      window.setTimeout(() => sound.land(), 420 + 1650);
      window.setTimeout(() => setFlying(null), 420 + 1750);
    }
    timer.current = window.setTimeout(advance, fresh.length ? 2350 : v === 'ok' && !q.options[i].fb ? 650 : 1900);
  };

  const submitMulti = () => {
    if (!q?.multi || picked !== null || leaving) return;
    const next = { ...answers, [q.id]: sel };
    setAnswers(next);
    ansRef.current = next;
    setPicked(-1);
    const v = verdictOf(q, sel, kind)!;
    sound[v]();
    timer.current = window.setTimeout(advance, 450);
  };

  const back = () => {
    if (idx === 0) {
      setScreen('start');
      return;
    }
    clearTimeout(timer.current);
    sound.tap(0);
    setPicked(null);
    setIdx((i) => i - 1);
  };

  // keyboard
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (screen === 'start' && e.key === 'Enter') return start();
    if (screen !== 'quiz' || !q) return;
    const n = Number(e.key) || 'abcdef'.indexOf(e.key.toLowerCase()) + 1;
    if (q.options && n >= 1 && n <= q.options.length) pick(n - 1);
    else if (q.multi && n >= 1 && n <= items.length) toggle(items[n - 1].id);
    else if (e.key === 'Enter') {
      if (picked !== null) advance();
      else if (q.multi) submitMulti();
    } else if (e.key === 'Backspace' || e.key === 'ArrowLeft') back();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const toggle = (id: string) => {
    if (picked !== null) return;
    setSel((s) => {
      const on = !s.includes(id);
      sound.toggle(on);
      return on ? [...s, id] : s.filter((x) => x !== id);
    });
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <TopBar
        shelf={
          screen === 'quiz' && (
            <div ref={shelfRef} className="flex items-center gap-1" aria-label="Badges you qualify for">
              {badgesOf(answers)
                .filter((b) => !flying?.ids.includes(b))
                .map((b) => (
                  <img key={b} src={BADGES[b].img} alt={BADGES[b].name} title={BADGES[b].name} className="pop-in h-7 w-auto sm:h-8" />
                ))}
            </div>
          )
        }
        muted={muted}
        onMute={() => setMuted((m) => !m)}
        onHome={() => {
          clearTimeout(timer.current);
          setScreen('start');
        }}
        progress={
          screen === 'quiz' ? (
            <Progress
              segs={shown.map((x, i) => ({
                v: i === idx && picked === null ? undefined : verdictOf(x, answers[x.id], kind),
                cur: i === idx,
              }))}
            />
          ) : null
        }
      />

      {flying && (
        <div
          key={flying.key}
          className="badge-fly pointer-events-none fixed left-1/2 top-[42%] z-50 flex flex-col items-center"
          style={{ '--tx': `${flying.tx}px`, '--ty': `${flying.ty}px` } as CSSProperties}
          aria-live="polite"
        >
          <div className="flex gap-2">
            {flying.ids.map((b, i) => (
              <img key={b} src={BADGES[b].img} alt="" className="badge-pop h-[84px] w-auto drop-shadow-lg" style={{ '--d': `${i * 90}ms` } as CSSProperties} />
            ))}
          </div>
          <div className="badge-cap mt-3 w-max max-w-[88vw] rounded-2xl text-center bg-[var(--ink)] px-4 py-1.5 text-[15px] font-bold text-white shadow-lg">
            Badge{flying.ids.length > 1 ? 's' : ''} unlocked: {flying.ids.map((b) => BADGES[b].name).join(' · ')}
          </div>
        </div>
      )}

      <main className="flex flex-1 flex-col">
        {screen === 'start' && <Start onStart={start} />}

        {screen === 'quiz' && q && (
          <div className="mx-auto grid w-full max-w-[1060px] flex-1 gap-8 px-4 pb-10 pt-5 sm:px-6 sm:pt-10 lg:grid-cols-[1fr_280px]">
            <section key={q.id + idx} className={leaving ? 'q-out' : 'q-in'} aria-live="polite">
              <div className="mb-3 flex items-center gap-3 text-[14px] text-[var(--muted)]">
                <button className="ghost-btn" onClick={back} aria-label="Back">
                  <ArrowLeft size={16} /> Back
                </button>
                <span className="tnum">
                  {idx + 1} / {shown.length}
                </span>
              </div>

              <h1 className="serif m-0 text-[clamp(26px,6.4vw,40px)] font-semibold leading-[1.12] tracking-[-0.01em] text-[var(--ink)]">
                {q.q}
              </h1>
              {q.hint && <p className="mb-0 mt-2 text-[16px] text-[var(--ink-soft)]">{q.hint}</p>}

              {q.options && (
                <div className="mt-6 grid gap-2.5">
                  {q.options.map((o, i) => {
                    const state = picked === null ? '' : picked === i ? 'picked' : 'dim';
                    const vm = V[o.verdict];
                    return (
                      <button
                        key={i}
                        className={`opt ${state}`}
                        style={{ '--d': `${80 + i * 55}ms`, '--vc': vm.c, '--vbg': vm.bg } as CSSProperties}
                        onClick={() => (picked === i ? advance() : pick(i))}
                      >
                        <span className="opt-key">{'ABCDEF'[i]}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[17px] font-semibold leading-snug sm:text-[18px]">{o.label}</span>
                          {o.sub && <span className="mt-0.5 block text-[14.5px] leading-snug text-[var(--muted)]">{o.sub}</span>}
                          {picked === i && (
                            <span className="verdict" style={{ color: vm.c }}>
                              <span className="verdict-ic" style={{ background: vm.c }}>
                                <vm.icon size={14} strokeWidth={3} />
                              </span>
                              <span>
                                <b>{vm.label}</b>
                                {o.fb && (
                                  <span className="block font-normal text-[var(--ink-soft)]">
                                    {o.fb}
                                    {o.link && <span className="font-semibold text-[var(--accent-deep)]"> {o.link.href.replace(/^https?:\/\//, '')}</span>}
                                  </span>
                                )}
                              </span>
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {q.multi && (
                <>
                  <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                    {items.map((m, i) => {
                      const on = sel.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          className={`chk ${on ? 'on' : ''}`}
                          style={{ '--d': `${80 + i * 45}ms` } as CSSProperties}
                          onClick={() => toggle(m.id)}
                          aria-pressed={on}
                        >
                          <span className="chk-box">{on && <Check size={16} strokeWidth={3.2} />}</span>
                          <span className="text-[16px] font-semibold leading-snug">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button className="btn-primary mt-6 w-full sm:w-auto" onClick={submitMulti}>
                    {sel.length === 0 ? 'None of these yet' : sel.length === items.length ? 'All there – continue' : 'Continue'}
                    <ArrowRight size={19} />
                  </button>
                </>
              )}

              {picked !== null && picked >= 0 && (
                <button className="ghost-btn mt-5" onClick={advance}>
                  Next <ArrowRight size={16} />
                </button>
              )}
            </section>

            <Checklist vis={shown} answers={answers} idx={idx} />
          </div>
        )}

        {screen === 'result' && <ResultView answers={answers} onRestart={start} />}
      </main>

      <footer className="border-t border-[var(--rule)] bg-white px-4 py-4 text-center text-[13px] text-[var(--muted)]">
        Based on the{' '}
        <a href={URLS.submissions} target="_blank" rel="noreferrer">
          Replication Research author guidelines
        </a>
        . Nothing you click is stored or sent.
      </footer>
    </div>
  );
}

// ───────────────────────── pieces ─────────────────────────

function TopBar({
  shelf,
  muted,
  onMute,
  onHome,
  progress,
}: {
  shelf?: ReactNode;
  muted: boolean;
  onMute: () => void;
  onHome: () => void;
  progress: ReactNode;
}) {
  return (
    <header className="topbar sticky top-0 z-30">
      <div className="mx-auto flex h-14 max-w-[1060px] items-center gap-3 px-4 sm:h-16 sm:px-6">
        <button onClick={onHome} className="flex items-center gap-3" aria-label="Start">
          <img src="./r2-logo.png" alt="Replication Research" className="h-7 w-auto sm:h-8" />
        </button>
        <span className="hidden h-6 w-px bg-white/20 sm:block" />
        <span className="hidden text-[15px] font-semibold text-white/85 sm:block">Ready to Submit?</span>
        <div className="ml-auto">{shelf}</div>
        <button className="icon-btn" onClick={onMute} aria-label={muted ? 'Sound on' : 'Sound off'}>
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
      {progress}
    </header>
  );
}

function Progress({ segs }: { segs: { v?: Verdict; cur: boolean }[] }) {
  return (
    <div className="mx-auto flex max-w-[1060px] gap-1 px-4 pb-2.5 sm:px-6" aria-hidden>
      {segs.map((s, i) => (
        <span
          key={i}
          className={`seg h-1.5 flex-1 rounded-full ${s.cur ? 'cur' : ''} ${s.v ? 'filled' : ''}`}
          style={{ background: s.v ? V[s.v].c : undefined }}
        />
      ))}
    </div>
  );
}

function Checklist({ vis, answers, idx }: { vis: ReturnType<typeof visibleQuestions>; answers: Answers; idx: number }) {
  const kind = kindOf(answers);
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-28 rounded-[var(--radius)] border border-[var(--rule)] bg-white p-5 shadow-[var(--shadow)]">
        <div className="mb-3 text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Your manuscript</div>
        <ul className="m-0 list-none space-y-2 p-0">
          {vis.map((x, i) => {
            const v = verdictOf(x, answers[x.id], kind);
            const vm = v ? V[v] : null;
            return (
              <li key={x.id} className={`flex items-center gap-2.5 text-[15px] ${i === idx ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink-soft)]'}`}>
                <span
                  key={v ?? 'none'}
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${vm ? 'pop-in text-white' : 'border-2 border-[var(--rule)]'}`}
                  style={vm ? { background: vm.c } : undefined}
                >
                  {vm && <vm.icon size={12} strokeWidth={3.2} />}
                </span>
                {x.topic}
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}

function Start({ onStart }: { onStart: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-[1060px] flex-1 flex-col items-center gap-10 px-4 py-10 sm:px-6 lg:flex-row lg:gap-16 lg:py-16">
      <div className="q-in flex-1">
        <h1 className="serif m-0 text-[clamp(44px,11vw,76px)] font-bold leading-[1] tracking-[-0.02em] text-[var(--ink)]">
          Ready to Submit<span className="text-[var(--accent)]">?</span>
        </h1>
        <p className="mt-5 max-w-[34ch] text-[19px] leading-[1.45] text-[var(--ink-soft)]">
          A few quick questions – then you’ll know what your manuscript still needs for{' '}
          <b className="text-[var(--ink)]">Replication Research</b>.
        </p>
        <button className="btn-primary mt-8 text-[18px]" onClick={onStart}>
          Start the check <ArrowRight size={20} />
        </button>
      </div>
      <Manuscript decision={null} />
    </div>
  );
}

/** little paper illustration; with a decision it gets stamped */
function Manuscript({ decision }: { decision: Decision | null }) {
  const d = decision ? DECISION[decision] : null;
  return (
    <div className="ms-wrap relative w-full max-w-[340px] shrink-0">
      <div className="ms relative rounded-[6px] bg-white px-7 pb-9 pt-8">
        <div className="mb-1 h-2 w-16 rounded bg-[var(--accent)]" />
        <div className="serif mb-4 mt-3 text-[19px] font-semibold leading-tight text-[var(--ink)]">
          A Replication of <span className="text-[var(--muted)]">Someone et al. (2014)</span>
        </div>
        {[92, 100, 86, 97, 64, 0, 100, 94, 88, 72].map((w, i) =>
          w ? <div key={i} className="ms-line" style={{ width: `${w}%`, '--d': `${300 + i * 60}ms` } as CSSProperties} /> : <div key={i} className="h-3" />
        )}
        {d && (
          <div className="stamp" style={{ color: d.c, borderColor: d.c } as CSSProperties}>
            {d.stamp}
          </div>
        )}
        {!d && <div className="stamp stamp-ghost">Ready?</div>}
      </div>
      {d && decision === 'ready' && <Confetti />}
    </div>
  );
}

const CONF_COLORS = ['#009dd0', '#00769c', '#f2a900', '#16875c', '#e8505b', '#9ec8e8'];
function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        x: (Math.random() - 0.5) * 520,
        y: -120 - Math.random() * 260,
        r: Math.random() * 720 - 360,
        c: CONF_COLORS[i % CONF_COLORS.length],
        d: 520 + Math.random() * 260,
        w: 6 + Math.random() * 6,
      })),
    []
  );
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-20" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className="confetti"
          style={
            {
              '--x': `${b.x}px`,
              '--y': `${b.y}px`,
              '--r': `${b.r}deg`,
              '--d': `${b.d}ms`,
              background: b.c,
              width: b.w,
              height: b.w * 0.45,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function ResultView({ answers, onRestart }: { answers: Answers; onRestart: () => void }) {
  const r = useMemo(() => evaluate(answers), [answers]);
  const d = DECISION[r.decision];

  useEffect(() => {
    const t1 = window.setTimeout(() => sound.stamp(), 520);
    const t2 = window.setTimeout(() => (r.decision === 'ready' ? sound.fanfare() : r.decision === 'out' ? sound.sad() : r.decision === 'inquiry' ? sound.ask() : sound.later()), 560);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [r.decision]);

  const links = r.out.filter((x) => x.link).map((x) => x.link!);
  const outLinks = links.length ? links : r.out.some((x) => x.topic === 'Article type') ? [] : [{ href: URLS.partners, text: 'Other replication journals' }];
  const kind = kindOf(answers);
  const checklist = visibleQuestions(answers)
    .map((q) => ({ topic: q.topic, v: verdictOf(q, answers[q.id], kind) }))
    .filter((x): x is { topic: string; v: Verdict } => !!x.v);

  return (
    <div className="mx-auto w-full max-w-[1060px] px-4 pb-14 pt-8 sm:px-6 sm:pt-12">
      <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:gap-14">
        <Manuscript decision={r.decision} />

        <div className="w-full min-w-0 flex-1">
          <div className="r-in" style={{ '--d': '700ms' } as CSSProperties}>
            <h1 className="serif m-0 text-[clamp(32px,8vw,52px)] font-bold leading-[1.05] tracking-[-0.015em]" style={{ color: d.c }}>
              {d.title}
            </h1>
            <p className="mt-3 text-[18px] leading-[1.45] text-[var(--ink-soft)]">{d.sub(r.must.length)}</p>
          </div>

          {/* the one thing to do next, right under the verdict */}
          {(r.decision === 'ready' || r.decision === 'inquiry' || (r.decision === 'out' && outLinks.length > 0)) && (
            <div className="r-in mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap" style={{ '--d': '800ms' } as CSSProperties}>
              {r.decision === 'ready' && (
                <a className="btn-primary" href={URLS.portal} target="_blank" rel="noreferrer">
                  Submit your manuscript <ExternalLink size={18} />
                </a>
              )}
              {r.decision === 'inquiry' && (
                <a className="btn-primary" href={URLS.inquiry} target="_blank" rel="noreferrer">
                  Send a pre-submission inquiry <ExternalLink size={18} />
                </a>
              )}
              {r.decision === 'inquiry' && (
                <span className="flex items-center gap-1.5 self-center text-[14.5px] text-[var(--muted)]">
                  <Mail size={15} /> or e-mail <a href={`mailto:${URLS.contact}`}>{URLS.contact}</a>
                </span>
              )}
              {r.decision === 'out' &&
                outLinks.map((l) => (
                  <a key={l.href} className="btn-primary" href={l.href} target="_blank" rel="noreferrer">
                    {l.text} <ExternalLink size={18} />
                  </a>
                ))}
            </div>
          )}

          <div className="mt-6 space-y-6">
            {r.decision === 'out' && <Block v="out" title="Why" items={r.out} delay={850} />}
            {r.decision === 'inquiry' && <Block v="ask" title="Worth checking with the editors" items={r.ask} delay={850} />}
            {r.decision !== 'out' && (
              <>
                <Block v="must" title="Fix before submitting" items={r.must} delay={950} />
                <Block v="later" title="Quick to add" items={r.later} delay={1050} />
                <div className="r-in" style={{ '--d': '1150ms' } as CSSProperties}>
                  <div className="mb-2 text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Checklist</div>
                  <ul className="m-0 grid list-none gap-x-6 gap-y-1.5 rounded-[var(--radius)] border border-[var(--rule)] bg-white p-4 sm:grid-cols-2">
                    {checklist.map((c) => {
                      const vm = V[c.v];
                      return (
                        <li key={c.topic} className="flex items-center gap-2.5 text-[15px] text-[var(--ink)]">
                          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-white" style={{ background: vm.c }} title={vm.label}>
                            <vm.icon size={12} strokeWidth={3.2} />
                          </span>
                          {c.topic}
                        </li>
                      );
                    })}
                  </ul>
                </div>
                {(r.kind === 'rep' || r.kind === 'repro' || r.kind === 'review' || r.kind === 'meta') && <BadgeBoard answers={answers} />}
                {r.decision !== 'inquiry' && (
                  <div className="r-in rounded-[var(--radius)] border border-[var(--rule)] bg-[var(--bg-alt)] p-4 sm:p-5" style={{ '--d': '1250ms' } as CSSProperties}>
                    <div className="mb-2 text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">When you click “submit”</div>
                    <ul className="m-0 list-disc space-y-1 pl-5 text-[15.5px] text-[var(--ink-soft)]">
                      {AT_SUBMISSION.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                      {badgesOf(answers).length > 0 && (
                        <li>Apply for your badges: {badgesOf(answers).map((b) => BADGES[b].name).join(', ')}</li>
                      )}
                    </ul>
                    <div className="mt-3 text-[14.5px] text-[var(--muted)]">
                      Tip: {NICE.join(' ')} Publishing is Diamond Open Access – no fees.
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="r-in mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap" style={{ '--d': '1350ms' } as CSSProperties}>
            {r.decision === 'ready' && (
              <a className="btn-secondary" href={URLS.submissions} target="_blank" rel="noreferrer">
                Submission guidelines <ExternalLink size={18} />
              </a>
            )}
            {r.decision === 'inquiry' && (
              <a className="btn-secondary" href={URLS.portal} target="_blank" rel="noreferrer">
                Submission portal <ExternalLink size={18} />
              </a>
            )}
            {r.decision === 'notready' && (
              <>
                <a className="btn-primary" href={URLS.submissions} target="_blank" rel="noreferrer">
                  Read the guidelines <ExternalLink size={18} />
                </a>
                <a className="btn-secondary" href={URLS.portal} target="_blank" rel="noreferrer">
                  Submission portal <ExternalLink size={18} />
                </a>
              </>
            )}
            <button className="btn-secondary" onClick={onRestart}>
              <RotateCcw size={18} /> Check again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BadgeBoard({ answers }: { answers: Answers }) {
  const have = badgesOf(answers);
  const cert = reproEligible(answers);
  const Cell = ({ id, on, note }: { id: BadgeId; on: boolean; note: string }) => (
    <div className={`badge-cell ${on ? 'on' : ''}`}>
      <img src={BADGES[id].img} alt="" className="h-14 w-auto shrink-0" />
      <div className="min-w-0">
        <div className="text-[15.5px] font-bold leading-tight text-[var(--ink)]">{BADGES[id].name}</div>
        <div className="mt-0.5 text-[13.5px] leading-snug text-[var(--muted)]">{note}</div>
      </div>
    </div>
  );
  return (
    <div className="r-in" style={{ '--d': '1200ms' } as CSSProperties}>
      <div className="mb-2 text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--accent-deep)]">Badges</div>
      <div className="grid gap-2 sm:grid-cols-2">
        {AUTHOR_BADGES.map((b) => (
          <Cell key={b} id={b} on={have.includes(b)} note={have.includes(b) ? 'You qualify – apply for it when you submit' : `Missing: ${BADGES[b].how.toLowerCase()}`} />
        ))}
      </div>
      <div className="mb-2 mt-4 text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">Awarded by R2</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Cell
          id="reprocert"
          on={cert}
          note={cert ? 'Within reach: R2 checks reproducibility (human and/or AI)' : BADGES.reprocert.how}
        />
        <Cell id="openreview" on note="Every R2 article – your reviews will be published" />
      </div>
    </div>
  );
}

function BlockTitle({ v, title }: { v: Verdict; title: string }) {
  const vm = V[v];
  return (
    <div className="mb-2 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.08em]" style={{ color: vm.c }}>
      <span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ background: vm.c }}>
        <vm.icon size={12} strokeWidth={3.2} />
      </span>
      {title}
    </div>
  );
}

function Block({ v, title, items, delay }: { v: Verdict; title: string; items: Item[]; delay: number }) {
  if (!items.length) return null;
  const vm = V[v];
  return (
    <div className="r-in" style={{ '--d': `${delay}ms` } as CSSProperties}>
      <BlockTitle v={v} title={title} />
      <div className="space-y-2">
        {items.map((it, i) => (
          <div
            key={i}
            className="rounded-[var(--radius)] border-l-4 bg-white px-4 py-3 shadow-[var(--shadow)]"
            style={{ borderColor: vm.c }}
          >
            <div className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-[var(--muted)]">{it.topic}</div>
            <div className="mt-0.5 text-[16px] leading-snug text-[var(--ink)]">
              {it.text}
              {it.link && (
                <>
                  {' '}
                  <a href={it.link.href} target="_blank" rel="noreferrer" className="font-semibold">
                    {it.link.inline ?? it.link.href.replace(/^https?:\/\//, '')}
                  </a>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
