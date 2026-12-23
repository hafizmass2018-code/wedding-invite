/* Scroll is never intercepted. Only the visible portrait is updated. */
(() => {
  const chapter = document.querySelector('.portraitChapter');
  if (!chapter) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 600px)');
  const properties = ['--portrait-rx', '--portrait-ry', '--portrait-scale', '--portrait-y',
    '--portrait-side', '--portrait-bottom', '--portrait-glint', '--portrait-light'];
  let visible = false;
  let frame = 0, lastPaint = -Infinity;
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => n * n * (3 - 2 * n);
  const set = (name, value) => chapter.style.setProperty(name, value);

  function draw(time) {
    frame = 0;
    if (small.matches && time - lastPaint < 32) { frame = requestAnimationFrame(draw); return; }
    lastPaint = time;
    if (!visible || reduced.matches) return;
    const rect = chapter.getBoundingClientRect();
    const height = window.innerHeight;
    const progress = clamp((height * .88 - rect.top) /
      (height * .88 + Math.max(0, rect.height - height * .75)));
    const reveal = smooth(clamp(progress / .62));
    const drift = smooth(clamp((progress - .42) / .58));
    const depth = small.matches ? .48 : 1;
    set('--portrait-rx', ((1 - reveal) * 8 - drift * 2) * depth + 'deg');
    set('--portrait-ry', ((1 - reveal) * 13 - drift * 5) * depth + 'deg');
    set('--portrait-scale', String(1.14 - reveal * .1 - drift * .02));
    set('--portrait-y', ((1 - reveal) * 2 - drift) + '%');
    set('--portrait-side', (1 - reveal) * 4 + '%');
    set('--portrait-bottom', (1 - reveal) * 22 + '%');
    set('--portrait-light', (-130 + progress * 280) + '%');
    set('--portrait-glint', String(Math.sin(Math.PI * clamp((progress - .18) / .68)) * .48));
  }
  function schedule() {
    if (visible && !reduced.matches && !frame) frame = requestAnimationFrame(draw);
  }
  function updatePreference() {
    chapter.classList.toggle('portraitAnimated', !reduced.matches);
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      properties.forEach(name => chapter.style.removeProperty(name));
    } else schedule();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  }, { rootMargin: '120px' });
  observer.observe(chapter);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  reduced.addEventListener('change', updatePreference);
  updatePreference();
})();
