/* The invitation opens only after the heart is activated. */
(() => {
  const root = document.documentElement;
  const intro = document.getElementById('heartIntro');
  const heart = document.getElementById('openHeart');
  const skip = document.getElementById('skipIntro');
  const images = [...(intro?.querySelectorAll('.heart-door img') || [])];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let timers = [], opening = false, active = false;
  const main = document.querySelector('main');
  const controls = document.querySelector('.topControls');

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function finish(playGift = false) {
    const moveFocus = opening;
    clearTimers();
    clearTimeout(window.heartIntroWatchdog);
    opening = active = false;
    if (images.every(img => img.complete && img.naturalWidth > 0)) {
      intro?.classList.remove('heart-image-loading');
    }
    root.classList.remove('intro-active', 'intro-opening', 'intro-exit');
    intro?.setAttribute('aria-hidden', 'true');
    main?.removeAttribute('inert');
    controls?.removeAttribute('inert');
    if (playGift && window.invitationEntry?.openGift) {
      window.invitationEntry.openGift().catch(() => window.invitationEntry.show());
    } else {
      window.invitationEntry?.show();
      if (moveFocus) document.querySelector('#invitation article')?.focus({preventScroll: true});
    }
  }
  function present(replay = false) {
    clearTimers();
    if (!intro || !heart || !window.invitationEntry) {
      clearTimeout(window.heartIntroWatchdog);
      root.classList.remove('intro-active');
      return;
    }
    clearTimeout(window.heartIntroWatchdog);
    opening = false;
    if (replay) {
      window.invitationEntry.reset();
      window.scrollTo({top: 0, behavior: 'instant'});
    }
    root.classList.remove('intro-opening', 'intro-exit');
    root.classList.add('intro-active');
    intro.setAttribute('aria-hidden', 'false');
    main?.setAttribute('inert', '');
    controls?.setAttribute('inert', '');
    active = true;
    heart.disabled = false;
    if (replay) heart.focus({preventScroll: true});
  }
  function open() {
    if (!active || opening) return;
    opening = true;
    heart.disabled = true;
    window.inviteSound?.heartOpen();
    root.classList.add('intro-opening');
    // Reduced motion still requires the visitor to activate the heart.
    if (motion.matches || document.hidden) { finish(); return; }
    timers.push(setTimeout(() => root.classList.add('intro-exit'), 1050));
    timers.push(setTimeout(() => finish(true), 1550));
  }
  if (intro) {
    intro.classList.add('heart-image-loading');
    const updateImage = () => {
      if (!opening && images.every(img => img.complete && img.naturalWidth > 0)) {
        intro.classList.remove('heart-image-loading');
      }
    };
    images.forEach(img => {
      const fallback = () => {
        intro.classList.remove('heart-image-loading');
        intro.classList.add('heart-image-fallback');
      };
      img.addEventListener('error', fallback);
      img.addEventListener('load', updateImage);
      if (img.complete && !img.naturalWidth) fallback();
    });
    updateImage();
  }
  heart?.addEventListener('click', open);
  skip?.addEventListener('click', () => {
    if (!active || opening) return;
    finish();
    document.querySelector('#invitation article')?.focus({preventScroll: true});
  });
  motion.addEventListener('change', () => { if (motion.matches && opening) finish(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && opening) finish(); });
  window.heartIntro = {replay: () => present(true), skip: () => finish()};

  // A direct section link is an explicit request to visit that section.
  let target = null;
  if (location.hash) {
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch {}
  }
  if (target && window.invitationEntry) {
    window.invitationEntry.revealAll();
    finish();
    requestAnimationFrame(() => target.scrollIntoView());
  } else present();
})();
