const envelope=$('#env'),flap=$('#lid'),seal=$('#seal'),back=$('#back'),pocket=$('#pocket')
const face=document.createElement('span')
face.className='face'
face.append(flap.querySelector('svg'))
flap.append(face)
flap.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="lining">'+svg('500 680',`
<defs><pattern id="liningGold" width="86" height="86" patternUnits="userSpaceOnUse">
<g transform="translate(43 43) scale(.36)" opacity=".48">${filigree}</g>
<path d="M0 43L43 0L86 43L43 86Z" fill="none" stroke="#d7ae78" opacity=".55"/>
</pattern></defs>
<path d="M0 0H500L261 354Q250 370 239 354Z" fill="#5c1125"/>
<path d="M0 0H500L261 354Q250 370 239 354Z" fill="url(#liningGold)" stroke="#dbad70" stroke-width="2"/>
<path d="M20 9H480L250 342Z" fill="none" stroke="#dbad70"/>`)+'</span>')
// One coordinate system for the pocket, hinge and card.
const ease=x=>x*x*x*(x*(6*x-15)+10)
const progress=(time,start,end)=>ease(Math.min(1,Math.max(0,(time-start)/(end-start))))
const pose=(x,y,z,rx,ry,rz)=>`translate3d(${x}px,${y}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`
let ax=0,ay=0,tx=0,ty=0,tiltFrame
function tilt(){
 tiltFrame=0
 if(opened)return
 ax+=(tx-ax)*.14;ay+=(ty-ay)*.14
 const still=Math.abs(tx-ax)+Math.abs(ty-ay)<.025
 envelope.style.transform=still&&!tx&&!ty?'':pose(0,0,0,ax,ay,0)
 if(!still)tiltFrame=requestAnimationFrame(tilt)
}
function target(x,y){
 if(opened||reduced)return
 tx=x;ty=y
 if(!tiltFrame)tiltFrame=requestAnimationFrame(tilt)
}
envelope.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||opened||reduced)return
 const r=envelope.getBoundingClientRect()
 target(8*(.5-(e.clientY-r.top)/r.height),10*((e.clientX-r.left)/r.width-.5))
})
envelope.addEventListener('pointerleave',()=>target(0,0))
async function unfoldInvitation(card){
 const startX=ax,startY=ay
 ax=ay=tx=ty=0
 cancelAnimationFrame(tiltFrame);tiltFrame=0
 envelope.style.transform='none'
 const box=envelope.getBoundingClientRect(),page=card.getBoundingClientRect()
 const dx=page.left+page.width/2-box.left-box.width/2
 const dy=page.top+page.height/2-box.top-box.height/2
 const h=box.height,scale=.925*h/page.height
 const travel=Math.max(h*1.25,innerHeight-box.top+h*.61)
 const timeline=2850,duration=matchMedia("(pointer:coarse)").matches?1850:2300
 const base=performance.now()
 envelope.insertBefore(card,pocket)
 card.style.width=page.width+'px'
 card.style.height=page.height+'px'
 const parts=[envelope,back,pocket,flap,seal,card]
 const previous=parts.map(node=>node.style.cssText)
 function draw(ms){
  const lift=progress(ms,0,680),rest=progress(ms,1210,2520)
  const pitch=lift-rest,angle=progress(ms,320,1390)
  const release=progress(ms,40,620),separate=progress(ms,1090,2360)
  const exit=progress(ms,1280,2550),land=progress(ms,2090,timeline)
  const raise=progress(ms,0,1060)
  const shell=h*.21*raise+travel*exit
  const turn=6*progress(ms,2060,2530)
  const tz=-55*progress(ms,2060,2530)
  envelope.style.transform=pose(0,0,36*pitch,startX*(1-lift)-7*pitch,startY*(1-lift)+5*pitch,-2.2*pitch)
  back.style.transform=pose(0,shell,tz-3,0,0,turn)
  pocket.style.transform=pose(0,shell,tz+3,0,0,turn)
  // Rotate about the back panel's top edge, then move with its centre.
  flap.style.transform=pose(0,shell,tz+4-8*progress(ms,780,1350),0,0,turn)+' translateY(-50%) rotateX('+(angle*184)+'deg) translateY(50%)'
  flap.style.setProperty('--shade',String(.36*Math.sin(angle*Math.PI)))
  seal.style.transform=pose(h*.18*release,shell-h*.06*release,7+142*release,-33*release,50*release,-25*release)
  seal.style.opacity=1-progress(ms,295,615)
  const raised=progress(ms,2020,2460)-land
  const cardY=h*.21*raise*(1-separate)-h*.115*separate*(1-land)+dy*land
  const size=scale+(1-scale)*land
  card.style.transform=pose(dx*land,cardY,78*raised,-10*raised,5*raised,-3*raised)+' translate(-50%,-50%) scale('+size+')'
  card.style.setProperty('--reflection',String(raised*.45))
  card.style.setProperty('--sheen',(progress(ms,1920,2780)*180-90)+'%')
  const depth=progress(ms,1220,2160)-land
  card.style.boxShadow='2px 3px 6px #5b240e40, '+(10+16*depth)+'px '+(24+22*depth)+'px '+(45+28*depth)+'px #56230740'
 }
 try{
  draw(0)
  await new Promise(resolve=>{
   function step(now){
    const ms=now-base
    if(ms>=duration||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){resolve();return}
    draw(ms*timeline/duration);requestAnimationFrame(step)
   }
   requestAnimationFrame(step)
  })
 }finally{
  parts.forEach((node,i)=>node.style.cssText=previous[i])
  card.style.width='';card.style.height=''
  envelope.style.transform=''
 }
}
