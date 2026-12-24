// Runtime for NextStepHero.astro: plays the V1 "next step" timeline on each stage, with the rules WCAG 2.2.2 asks of
// motion that starts on its own and lasts more than 5 s.
//   - 8 s loop, the main action at 0.5 s (prototype it-hero/anim3, right3.js V1T / V1BEATS); 3 loops, then it stops
//     on the final frame (the third loop ends at the still moment, 6.6 s, so nothing jumps).
//   - it goes live on the still moment too (6.6 s: the same picture as the still PNG and the card image), so the
//     stage fading in over the PNG changes nothing, also while the card-to-page transition morphs the card image
//     into this frame; its clock starts only after that transition (html[data-vt], CardTransition.astro) and then
//     runs the loop's own reset into the 3 loops. Going live on the first moment instead swapped the lit final
//     picture for the dim start state in the middle of the morph (the "jump" the owner saw).
//   - a pause / play button (aria-pressed = paused); play after the end starts 3 loops again.
//   - paused while the stage is out of view (IntersectionObserver) and while the tab is hidden (visibilitychange).
//   - prefers-reduced-motion: reduce, no JS, or fonts still loading: the frame keeps the still PNG of the final frame.
// State lives in classes only: f-<flag> on the stage, plus on / press / done / current / lit / go on the elements
// that carry data-f / data-p / data-c / data-pulse. The scale (--nsh-k) is set with style.setProperty, so the
// built HTML carries no style attribute.

type Beat = [flag: string, on: number, off?: number];
type System = 'csr' | 'pa' | 'ar';

const T = 8; // loop length (s)
const RESET = 7.2; // every beat clears here; the loop restarts at T
const STILL = 6.6; // the final frame: everything lit (= the still PNG)
const LOOPS = 3;
// Going live at STILL: the tail of that loop (hold, reset), then 3 loops ending on the still moment.
const LIVE_END = LOOPS * T + STILL;
// Play after the end starts at 0: 3 loops ending on the still moment.
const REPLAY_END = (LOOPS - 1) * T + STILL;
const DESIGN_WIDTH = 1600;

// Flags that hold the main screen's starting state for the whole loop.
const BASE: Record<System, string[]> = {
  csr: ['typing', 'onfile', 'picked', 'cat'],
  pa: ['off', 'fixed', 'match', 'ready'],
  ar: ['choosing', 'supporting', 'chain'],
};
// [flag, on, off?] in seconds.
const BEATS: Record<System, Beat[]> = {
  csr: [['submitpress', 0.5, 0.8], ['next', 0.85], ['p1', 0.9], ['c1', 1.25], ['s2c', 1.25, 2.5], ['s2d', 2.5], ['s3c', 2.5, 3.5], ['s3d', 3.5], ['p2', 3.7], ['c2', 4.05], ['row', 4.3]],
  pa: [['sendpress', 0.5, 0.8], ['next', 0.85], ['p1', 0.9], ['c1', 1.25], ['c1b', 1.75], ['c1c', 2.15], ['p2', 3.4], ['c2', 3.75], ['c2a', 4.1], ['c2b', 4.7]],
  ar: [['confirmpress', 0.5, 0.8], ['next', 0.85], ['p1', 0.9], ['c1', 1.25], ['s2c', 1.25, 2.9], ['approvepress', 2.4, 2.7], ['s2d', 2.9], ['s3c', 2.9], ['p2', 3.5], ['c2', 3.85], ['c2a', 4.2], ['c2b', 4.75]],
};

function setUp(root: HTMLElement) {
  const system = root.dataset.nsh as System;
  const frame = root.querySelector<HTMLElement>('.nsh-frame');
  const stage = root.querySelector<HTMLElement>('.nsh-stage');
  const button = root.querySelector<HTMLButtonElement>('.nsh-toggle');
  if (!frame || !stage || !button || !BASE[system]) return;
  const base = BASE[system];
  const beats = BEATS[system];
  const flags = [...new Set([...beats.map((b) => b[0]), ...base])];
  const flagsAt = (t: number) => {
    const on = new Set(base);
    if (t >= RESET) return on;
    for (const [f, a, b] of beats) if (t >= a && (b === undefined || t < b)) on.add(f);
    return on;
  };

  const swaps = [...stage.querySelectorAll<HTMLElement>('[data-f]')];
  const presses = [...stage.querySelectorAll<HTMLElement>('[data-p]')];
  const states = [...stage.querySelectorAll<Element>('[data-c]')].map((el) => ({
    el,
    pairs: (el.getAttribute('data-c') ?? '').split(' ').map((pair) => pair.split(':')),
  }));
  const pulses = [...stage.querySelectorAll<HTMLElement>('[data-pulse]')];

  let lastKey = '';
  let prev = flagsAt(0);
  function apply(t: number) {
    const on = flagsAt(t);
    const key = [...on].join(',');
    if (key === lastKey) return;
    lastKey = key;
    flags.forEach((f) => stage!.classList.toggle('f-' + f, on.has(f)));
    swaps.forEach((el) => el.classList.toggle('on', on.has(el.dataset.f ?? '')));
    presses.forEach((el) => el.classList.toggle('press', on.has(el.dataset.p ?? '')));
    states.forEach(({ el, pairs }) => {
      const want: Record<string, boolean> = {};
      pairs.forEach(([f, c]) => { want[c] = want[c] || on.has(f); });
      Object.entries(want).forEach(([c, v]) => el.classList.toggle(c, v));
    });
    // a signal runs once along its connector each time its flag turns on
    pulses.forEach((el) => {
      const f = el.dataset.pulse ?? '';
      if (on.has(f) && !prev.has(f)) { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
      if (!on.has(f)) el.classList.remove('go');
    });
    prev = on;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let live = false;
  let visible = false;
  let userPaused = false;
  let ended = false;
  let playing = false;
  let elapsed = STILL;
  let end = LIVE_END;
  let last = 0;
  let raf = 0;

  const setPressed = () => button.setAttribute('aria-pressed', String(userPaused || ended));
  function tick(now: number) {
    elapsed += Math.min(now - last, 1000) / 1000; // a stalled frame never skips more than 1 s ahead
    last = now;
    if (elapsed >= end) {
      apply(STILL);
      ended = true;
      setPressed();
      halt();
      return;
    }
    apply(elapsed % T);
    raf = requestAnimationFrame(tick);
  }
  // The card-to-page transition sets html[data-vt] while it runs; the clock waits for it to end.
  let waitingVt = false;
  function afterTransition() {
    const html = document.documentElement;
    if (!html.dataset.vt) return true;
    if (!waitingVt) {
      waitingVt = true;
      const mo = new MutationObserver(() => {
        if (html.dataset.vt) return;
        mo.disconnect();
        waitingVt = false;
        run();
      });
      mo.observe(html, { attributes: true, attributeFilter: ['data-vt'] });
    }
    return false;
  }
  function run() {
    if (playing || !live || !visible || document.hidden || userPaused || ended || !afterTransition()) return;
    playing = true;
    stage!.classList.remove('is-paused');
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function halt() {
    playing = false;
    cancelAnimationFrame(raf);
    stage!.classList.add('is-paused');
  }

  async function goLive() {
    if (reduce.matches || live) return;
    await document.fonts.ready;
    if (reduce.matches || live) return;
    stage!.classList.add('no-trans');
    lastKey = '';
    elapsed = STILL;
    end = LIVE_END;
    prev = flagsAt(STILL);
    apply(STILL);
    frame.classList.add('is-live');
    button!.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      stage!.classList.remove('no-trans');
      live = true;
      run();
    }));
  }
  function goStill() {
    halt();
    live = false;
    userPaused = false;
    ended = false;
    elapsed = STILL;
    end = LIVE_END;
    setPressed();
    frame.classList.remove('is-live');
    button!.hidden = true;
  }

  button.addEventListener('click', () => {
    if (ended) {
      ended = false;
      userPaused = false;
      elapsed = 0;
      end = REPLAY_END;
      apply(0);
    } else {
      userPaused = !userPaused;
    }
    setPressed();
    if (userPaused) halt();
    else run();
  });

  new ResizeObserver(() => {
    stage.style.setProperty('--nsh-k', String(frame.clientWidth / DESIGN_WIDTH));
  }).observe(frame);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) run();
    else halt();
  }).observe(frame);
  document.addEventListener('visibilitychange', () => (document.hidden ? halt() : run()));
  reduce.addEventListener('change', () => (reduce.matches ? goStill() : goLive()));
  goLive();
}

export function initNextStepHeroes() {
  document.querySelectorAll<HTMLElement>('[data-nsh]').forEach(setUp);
}
