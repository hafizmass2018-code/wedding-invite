/* Native scrolling remains available. Reveals run once and never hide content. */
(() => {
  if (!('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const elements = [...document.querySelectorAll([
    '#details > section > small', '#details > section > h2',
    '#details > section > p', '#details > section > .readingIntro',
    '#details .readingIntro', '.journey .sticky > small',
    '.journey .sticky > h2', '.journey .sticky > p',
    '.portraitHeading', '#ending .credit'
  ].join(','))];
  let observer;
  function clear() {
    observer?.disconnect();
    elements.forEach(el => el.classList.remove('scroll-ready', 'scroll-pending'));
  }
  function setup() {
    clear();
    if (motion.matches) return;
    observer = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        target.classList.remove('scroll-pending');
        observer.unobserve(target);
      });
    }, {threshold: 0, rootMargin: '0px 0px -5% 0px'});
    elements.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (!el.closest('[hidden]') && rect.top < innerHeight * .95) return;
      el.classList.add('scroll-ready', 'scroll-pending');
      observer.observe(el);
    });
  }
  motion.addEventListener('change', setup);
  setup();
})();
