/* Additional depth is reserved for large, fine-pointer displays. */
(()=>{
 const mode=matchMedia('(min-width:721px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
 const items=[...document.querySelectorAll('[data-depth]')],visible=new Set()
 const props=['--left-fold','--right-fold','--book-pitch','--book-yaw','--map-turn','--pin-lift','--pin-turn','--light-x']
 let frame=0
 const clamp=x=>Math.max(0,Math.min(1,x))
 function draw(){
  frame=0
  if(!mode.matches)return
  const rects=[...visible].map(el=>[el,el.getBoundingClientRect()])
  for(const [el,r] of rects){
   const p=clamp((innerHeight*.92-r.top)/(innerHeight*.62+r.height*.22))
   const closed=1-p,set=(k,v)=>el.style.setProperty(k,v)
   set('--light-x',(34+p*32)+'%')
   if(el.dataset.depth==='book'){
    set('--left-fold',(-3-closed*42)+'deg');set('--right-fold',(3+closed*42)+'deg')
    set('--book-pitch',(closed*6)+'deg');set('--book-yaw',(-closed*6)+'deg')
   }else{
    set('--map-turn',(-26+p*8)+'deg');set('--pin-lift',(closed*10)+'px');set('--pin-turn',(-closed*10)+'deg')
   }
  }
 }
 function schedule(){if(mode.matches&&visible.size&&!frame)frame=requestAnimationFrame(draw)}
 const observer=new IntersectionObserver(entries=>{
  entries.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target));schedule()
 },{rootMargin:'100px'})
 items.forEach(el=>observer.observe(el))
 window.addEventListener('scroll',schedule,{passive:true})
 window.addEventListener('resize',schedule,{passive:true})
 mode.addEventListener('change',()=>{
  if(!mode.matches){cancelAnimationFrame(frame);frame=0;items.forEach(el=>props.forEach(k=>el.style.removeProperty(k)))}
  else schedule()
 })
})()
