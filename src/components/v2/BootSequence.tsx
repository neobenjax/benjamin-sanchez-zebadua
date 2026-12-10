'use client';
/**
 * Story Mode boot (Benjamin's t14u feedback, D-030). On the first visit a short console
 * "compiles" into the hero headline. Server HTML never contains it, so no-JS,
 * reduced-motion and pixel-gate (?pg=1) visitors get the hero directly.
 * The last line morphs into the <h1> through a native View Transition
 * (shared view-transition-name "hero-title", see v2.css).
 * While it plays it is a modal dialog: the page behind is inert, Esc or Skip ends it,
 * and focus moves to the headline afterwards. A "Replay intro" button plays it again.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { SITE } from '@/data/site';

export const BOOT_KEY = 'bsz-booted';
/** One beat. Lines land on the beat so the sequence reads like a rhythm track. */
export const BEAT_MS = 125;

export interface BootLine { text: string; tag?: 'ok' | 'run' | '..'; beats: number }

export const BOOT_LINES: BootLine[] = [
  { text: 'boot benjaminsz.com --mode=story', beats: 2 },
  { tag: 'ok', text: 'developer since the 2010s, then Product Owner', beats: 2 },
  { tag: '..', text: 'reading the brief', beats: 2 },
  { tag: 'ok', text: 'asking the questions first', beats: 2 },
  { tag: 'ok', text: 'found: the real problem', beats: 2 },
  { tag: 'run', text: 'building it', beats: 2 },
  { text: SITE.headline, beats: 8 },
];

export const bootTotalMs = () => BOOT_LINES.reduce((ms, l) => ms + l.beats * BEAT_MS, 0);

const INERT = 'body > header, main, body > footer';

function storage(): Storage | null {
  try { return window.sessionStorage; } catch { return null; }
}

function canAnimate(): boolean {
  if (document.documentElement.dataset.pg === '1') return false;
  const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!mq) return false; // unknown environment: do not animate
  return !mq.matches;
}

type Doc = Document & { startViewTransition?: (cb: () => void) => { finished?: Promise<void> } | undefined };

export default function BootSequence() {
  const [phase, setPhase] = useState<'idle' | 'booting' | 'done'>('idle');
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(0);
  const timers = useRef<number[]>([]);
  const skipRef = useRef<HTMLButtonElement>(null);
  const live = useRef(false);

  const setInert = (on: boolean) => {
    document.querySelectorAll<HTMLElement>(INERT).forEach((el) => {
      if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
  };

  const finish = useCallback(() => {
    if (!live.current) return;
    live.current = false;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    try { storage()?.setItem(BOOT_KEY, '1'); } catch { /* private mode or full quota */ }
    const root = document.documentElement;
    const land = () => {
      flushSync(() => setPhase('done'));
      delete root.dataset.booting;
      setInert(false);
      root.dataset.landing = '1';
      document.getElementById('hero-title')?.focus({ preventScroll: true });
    };
    const doc = document as Doc;
    const clear = () => { delete root.dataset.landing; };
    if (typeof doc.startViewTransition === 'function') {
      try {
        const vt = doc.startViewTransition(land);
        if (vt?.finished) vt.finished.then(clear, clear); else clear();
        return;
      } catch { /* fall through */ }
    }
    land();
    clear();
  }, []);

  const play = useCallback(() => {
    live.current = true;
    document.documentElement.dataset.booting = '1';
    setInert(true);
    setShown(0);
    setPhase('booting');
    let at = 0;
    BOOT_LINES.forEach((l, i) => {
      timers.current.push(window.setTimeout(() => setShown(i + 1), at));
      at += l.beats * BEAT_MS;
    });
    timers.current.push(window.setTimeout(finish, at));
  }, [finish]);

  useEffect(() => {
    const start = window.setTimeout(() => {
      setMounted(true);
      let seen = true;
      try { seen = storage()?.getItem(BOOT_KEY) === '1'; } catch { seen = true; }
      if (!seen && canAnimate()) play();
      else delete document.documentElement.dataset.booting; // drop the pre-paint cover
    }, 0);
    return () => {
      window.clearTimeout(start);
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      if (live.current) {
        live.current = false;
        delete document.documentElement.dataset.booting;
        setInert(false);
      }
    };
  }, [play]);

  useEffect(() => {
    if (phase !== 'booting') return;
    skipRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finish]);

  const [first, ...rest] = SITE.headline.split('. ');

  return (
    <>
      {mounted && phase !== 'booting' && canAnimate() && (
        <button type="button" className="v2-replay" onClick={play}>Replay intro</button>
      )}
      {phase === 'booting' && createPortal(
        <div className="v2-boot" data-boot="1" role="dialog" aria-modal="true" aria-label="Intro" aria-describedby="v2-boot-desc">
          <p id="v2-boot-desc" className="v2-vh">A 2.5 second intro. Press Escape or Skip intro to go to the page.</p>
          <ol className="v2-boot-log" aria-hidden="true">
            {BOOT_LINES.map((l, i) => {
              const hiddenStyle = i < shown ? undefined : ({ visibility: 'hidden', animation: 'none', viewTransitionName: 'none' } as const);
              const last = i === BOOT_LINES.length - 1;
              if (last) {
                return (
                  <li key={l.text} className="v2-boot-final" style={hiddenStyle}>
                    <span className="v2-h1-a">{first}.</span> <span className="v2-h1-b">{rest.join('. ')}</span>
                  </li>
                );
              }
              return (
                <li key={l.text} style={hiddenStyle}>
                  {l.tag ? <span className="v2-tag" data-kind={l.tag === 'run' ? 'run' : 'ok'}>[{l.tag}]</span> : <span className="v2-boot-prompt">$</span>}
                  <span>{l.text}</span>
                </li>
              );
            })}
          </ol>
          <div className="v2-boot-meter" aria-hidden="true"><i style={{ width: `${(shown / BOOT_LINES.length) * 100}%` }} /></div>
          <button ref={skipRef} type="button" className="v2-boot-skip" onClick={finish}>
            Skip intro <kbd>Esc</kbd>
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}
