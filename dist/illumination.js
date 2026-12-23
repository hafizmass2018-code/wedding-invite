/* Four original verses of one wedding poem. */
(() => {
 const verses = [
  {
   en: 'When two paths meet,\na new sky opens wide.\nWhen two names sound together,\na dream quietly comes to life.',
   ta: 'இரு பாதைகள் சந்திக்கும் வேளையில்,\nஒரு புதிய வானம் விரிகிறது.\nஇரு பெயர்கள் ஒன்றாய் ஒலிக்க,\nஒரு கனவு நனவாகிறது.'
  },
  {
   en: 'Like morning light through a window,\nyour smile fills my day.\nAs little moments gather,\nour home blossoms with memories.',
   ta: 'சாளரம் வழியே வரும் காலை ஒளிபோல்,\nஉன் புன்னகை என் நாளை நிறைக்கிறது.\nசிறு சிறு தருணங்கள் சேரச் சேர,\nநம் இல்லம் நினைவுகளால் மலர்கிறது.'
  },
  {
   en: 'Through days of rain and days of sun,\nwe will stand by one another.\nThe love that hears the unspoken,\nwe will nurture along the way.',
   ta: 'மழை வரும் நாளிலும் வெயில் வரும் நாளிலும்,\nஒருவருக்கொருவர் துணையாக இருப்போம்.\nசொல்லாத சொற்களையும் புரிந்துகொள்ளும் அன்பை,\nநம் வாழ்வின் வழியெங்கும் வளர்ப்போம்.'
  },
  {
   en: 'Let time turn the pages of our story,\nlet every page be filled with smiles.\nThis lovely journey beginning today,\nmay it go on with hope, day by day.',
   ta: 'காலம் நம் கதையின் பக்கங்களைத் திருப்பட்டும்,\nஒவ்வொரு பக்கமும் சிரிப்பால் நிரம்பட்டும்.\nஇன்று தொடங்கும் இந்த இனிய பயணம்,\nநாள்தோறும் நம்பிக்கையுடன் தொடரட்டும்.'
  }
 ];
 const scene = $('.archScene'), section = $('#readings');
 const halo = $('.readingHalo'), dots = $('#readingDots');
 const poem = $('.readingMobileExcerpt');
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 const accents = ['#dcb579', '#83b9a8', '#a698c5', '#e0a770'];
 const labels = {
  prev: ['Previous verse', 'முந்தைய கவிதை வரிகள்'],
  next: ['Next verse', 'அடுத்த கவிதை வரிகள்'],
  choose: ['Choose verse', 'கவிதைப் பகுதியைத் தேர்ந்தெடுக்கவும்'],
  hint: ['Use the arrows or swipe to turn the verse', 'அடுத்த வரிகளுக்கு அம்புகளைப் பயன்படுத்தவும் அல்லது பக்கமாக நகர்த்தவும்']
 };
 let index = 0, animation, haloAnimation;
 function ornament(n) {
  const petals = [8, 12, 10, 6][n];
  const curve = (radius, depth, phase = 0) => {
   const points = Array.from({length: 121}, (_, k) => {
    const a = k * Math.PI * 2 / 120;
    const r = radius * (1 - depth + depth * Math.cos(petals * a + phase));
    return (k ? 'L' : 'M') + (250 + r * Math.cos(a)).toFixed(1) + ' ' + (250 + r * Math.sin(a)).toFixed(1);
   });
   return points.join('') + 'Z';
  };
  const ticks = Array.from({length: petals * 2}, (_, i) =>
   '<path d="M250 28V42" transform="rotate(' + (i * 180 / petals) + ' 250 250)"/>').join('');
  return '<svg viewBox="0 0 500 500" fill="none" stroke="currentColor" stroke-width="1"><circle cx="250" cy="250" r="219"/><circle cx="250" cy="250" r="207"/>' +
   ticks + '<path d="' + curve(203, .075) + '"/><path d="' + curve(185, .12, Math.PI) + '"/><path d="' + curve(165, .22) + '"/></svg>';
 }
 const controls = verses.map((_, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'readingDot';
  b.onclick = () => show(i, i > index ? 1 : -1);
  dots.append(b);
  return b;
 });
 const number = n => String(n + 1).padStart(2, '0');
 function show(n, direction = 0) {
  const next = (n + verses.length) % verses.length;
  const changed = next !== index;
  index = next;
  if (changed && direction) window.inviteSound?.page();
  if (changed || !halo.firstElementChild) {
   section.style.setProperty('--reading-accent', accents[index]);
   section.style.setProperty('--reading-light', accents[index] + '55');
   halo.innerHTML = ornament(index);
  }
  $('.readingType').textContent = (lang ? 'பகுதி ' : 'Verse ') + number(index);
  $('.mobileTranslation').textContent = lang ? verses[index].ta : verses[index].en;
  $('#readingCount').textContent = number(index) + ' / ' + String(verses.length).padStart(2, '0');
  $('#readingCount').setAttribute('aria-label', lang ? 'கவிதைப் பகுதி' : 'Verse position');
  controls.forEach((b, i) => {
   b.setAttribute('aria-current', String(i === index));
   b.setAttribute('aria-label', (lang ? 'கவிதைப் பகுதி ' : 'Verse ') + number(i));
  });
  $('#prevReading').setAttribute('aria-label', labels.prev[lang]);
  $('#nextReading').setAttribute('aria-label', labels.next[lang]);
  dots.setAttribute('aria-label', labels.choose[lang]);
  scene.setAttribute('aria-label', labels.choose[lang]);
  $('#readingInstructions').textContent = labels.hint[lang];
  if (animation) animation.cancel();
  if (haloAnimation) haloAnimation.cancel();
  if (direction && !motion.matches && poem.animate) {
   animation = poem.animate([
    {opacity: .25, transform: 'translateY(' + (direction * 7) + 'px)'},
    {opacity: 1, transform: 'translateY(0)'}
   ], {duration: 300, easing: 'ease-out'});
   haloAnimation = halo.animate([
    {opacity: .3, transform: 'translate(-50%,-50%) rotate(' + (-direction * 12) + 'deg)'},
    {opacity: .55, transform: 'translate(-50%,-50%) rotate(0deg)'}
   ], {duration: 380, easing: 'ease-out'});
  }
 }
 $('#prevReading').onclick = () => show(index - 1, -1);
 $('#nextReading').onclick = () => show(index + 1, 1);
 scene.addEventListener('keydown', e => {
  if (e.target.closest('a,button')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
   e.preventDefault();
   show(index + (e.key === 'ArrowLeft' ? -1 : 1), e.key === 'ArrowLeft' ? -1 : 1);
  }
 });
 for (const surface of [scene, poem]) {
  let touch = null;
  surface.addEventListener('touchstart', e => {
   touch = [e.touches[0].clientX, e.touches[0].clientY];
  }, {passive: true});
  surface.addEventListener('touchend', e => {
   if (!touch) return;
   const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1];
   if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
   touch = null;
  }, {passive: true});
  surface.addEventListener('touchcancel', () => { touch = null; }, {passive: true});
 }
 all('nav button').forEach(b => b.addEventListener('click', () => show(index)));
 show(0);
})();
