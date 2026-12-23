/* Reveal the couple when the scene enters the viewport on touch and desktop. */
(() => {
 const section = document.querySelector('.journey')
 const scene = document.querySelector('#scene svg')
 const groom = scene?.querySelector('#him')
 const bride = scene?.querySelector('#her')
 if (!section || !scene || !groom || !bride || !('IntersectionObserver' in window)) return

 const ns = 'http://www.w3.org/2000/svg'
 const make = (tag, attrs) => {
  const node = document.createElementNS(ns, tag)
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value))
  return node
 }
 const defs = scene.querySelector('defs')
 const glow = make('radialGradient', {id:'journeyGlow', cx:'.5', cy:'.42', r:'.62'})
 glow.append(make('stop', {'stop-color':'#fff8cf', 'stop-opacity':'.9'}),
  make('stop', {offset:'.6', 'stop-color':'#ffcf75', 'stop-opacity':'.3'}),
  make('stop', {offset:'1', 'stop-color':'#ffcf75', 'stop-opacity':'0'}))
 const sheen = make('linearGradient', {id:'journeySheen'})
 sheen.append(make('stop', {'stop-color':'#fff6cf', 'stop-opacity':'0'}),
  make('stop', {offset:'.5', 'stop-color':'#fff6cf', 'stop-opacity':'.8'}),
  make('stop', {offset:'1', 'stop-color':'#fff6cf', 'stop-opacity':'0'}))
 defs.append(glow, sheen)
 const light = make('rect', {width:'500', height:'385', fill:'url(#journeyGlow)', 'pointer-events':'none'})
 groom.before(light)
 const effects = make('g', {'pointer-events':'none'})
 const shine = make('rect', {width:'88', height:'500', y:'-50', fill:'url(#journeySheen)'})
 effects.append(shine)
 const stars = [[113,153], [361,132], [250,71], [386,234]].map(([x,y]) => {
  const star = make('path', {d:'M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7Z',
   fill:'#ffe3a0', transform:`translate(${x} ${y})`})
  effects.append(star)
  return star
 })
 groom.parentNode.append(effects)

 const preference = matchMedia('(prefers-reduced-motion: reduce)')
 const clamp = n => Math.max(0, Math.min(1, n))
 const smooth = n => n * n * (3 - 2 * n)
 let visible = false, started = null, frame = 0
 function draw(reveal, scroll, moving) {
  const amount = smooth(reveal)
  groom.setAttribute('transform', `translate(${-38 * (1 - amount)} 0)`)
  bride.setAttribute('transform', `translate(${38 * (1 - amount)} 0)`)
  groom.setAttribute('opacity', String(.45 + .55 * amount))
  bride.setAttribute('opacity', String(.45 + .55 * amount))
  light.setAttribute('opacity', String(.12 + .25 * amount))
  const sweep = clamp(reveal * .8 + scroll * .2)
  shine.setAttribute('transform', `translate(${-120 + 700 * sweep} 0) rotate(-14)`)
  shine.setAttribute('opacity', moving ? String(Math.sin(Math.PI * sweep) * .36) : '0')
  stars.forEach((star, i) => {
   const glint = Math.sin(Math.PI * clamp((reveal - .23 - i * .10) / .38))
   star.setAttribute('opacity', moving ? String(glint * .85) : '0')
  })
 }
 const lightMode = matchMedia('(pointer:coarse), (max-width:600px)')
 let lastPaint = -Infinity
 function render(time) {
  frame = 0
  if (!visible || preference.matches) return
  if (lightMode.matches && time - lastPaint < 32) {
   frame = requestAnimationFrame(render)
   return
  }
  lastPaint = time
  if (started === null) started = time
  const reveal = clamp((time - started) / (lightMode.matches ? 900 : 1600))
  const bounds = section.getBoundingClientRect()
  const scroll = clamp(-bounds.top / Math.max(1, bounds.height - innerHeight))
  draw(reveal, scroll, true)
  if (reveal < 1) frame = requestAnimationFrame(render)
 }
 function schedule() {
  if (visible && !preference.matches && !frame) frame = requestAnimationFrame(render)
 }
 function reset() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  started = null
  lastPaint = -Infinity
  draw(1, 1, false)
 }
 const observer = new IntersectionObserver(entries => {
  const entry = entries[entries.length - 1]
  const next = entry.isIntersecting && entry.intersectionRatio >= .2
  if (next === visible) return
  visible = next
  reset()
  if (visible) schedule()
 }, {threshold:[0, .2]})
 observer.observe(scene)
 window.addEventListener('scroll', schedule, {passive:true})
 window.addEventListener('resize', schedule, {passive:true})
 preference.addEventListener('change', () => { reset(); if (visible) schedule() })
 draw(1, 1, false)
})()
