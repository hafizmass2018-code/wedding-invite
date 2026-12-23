/* The camera and every paper layer are driven by native scroll progress.
   No wheel interception, external libraries or device sensors are required. */
(()=>{
 const section=$('#cinema'),details=$('#details'),view=$('.cineViewport')
 const rig=$('.cineRig'),back=$('.cineBack'),pocket=$('.cinePocket')
 const flap=$('.cineFlap'),seal=$('.cineSeal'),card=$('.cineCard')
 const captions=[...all('.cineCaption')],steps=[...all('[data-cine-step]')]
 const atmosphere=$('.cineAtmos'),orbits=[...all('.cineOrbit')],ground=$('.cineGround')
 const rosette=Array.from({length:12},(_,i)=>'<path d="M0 0Q-13 -17 0 -30Q13 -17 0 0Z" transform="rotate('+(i*30)+')"/>').join('')
 all('.cineRosette').forEach(el=>el.innerHTML=rosette)
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
 const lightMode=matchMedia('(max-width:720px), (pointer:coarse)')
 const words=[
  [['From the seal','முத்திரையிலிருந்து'],['A handcrafted invitation unfolds as you scroll.','நீங்கள் நகர்த்தும்போது அழகிய அழைப்பிதழ் விரிகிறது.']],
  [['The unveiling','அழைப்பிதழ் திறப்பு'],['The folds open, revealing the invitation within.','மடிப்புகள் திறந்து அழைப்பிதழை வெளிப்படுத்துகின்றன.']],
  [['Our Nikah','எங்கள் நிக்காஹ்'],['Ayaan & Zoya invite you to celebrate with their families.','அயான் மற்றும் ஸோயா தங்கள் குடும்பத்தினருடன் உங்களை அன்புடன் அழைக்கிறார்கள்.']]
 ]
 let current=0,target=0,frame=0,visible=false,active=-1,lastPaint=-Infinity
 const clamp=x=>Math.max(0,Math.min(1,x))
 const smooth=(x,a,b)=>{let n=clamp((x-a)/(b-a));return n*n*n*(n*(n*6-15)+10)}
 function labels(){
  $('#cineLabel').textContent=lang?'அழைப்பிதழ் காட்சி':'The invitation film'
  $('#cineSkip').textContent=lang?'விவரங்களுக்குச் செல்லவும்':'Continue to details'
  $('.cineSteps').setAttribute('aria-label',lang?'காட்சி பகுதிகள்':'Animation chapters')
  section.setAttribute('aria-label',lang?'அழைப்பிதழ் காட்சி':'Cinematic invitation journey')
  captions.forEach((el,i)=>{
   el.querySelector('h2').textContent=words[i][0][lang]
   el.querySelector('p').textContent=words[i][1][lang]
   steps[i].setAttribute('aria-label',words[i][0][lang])
  })
 }
 function draw(p){
  const open=smooth(p,.09,.40),lift=smooth(p,.32,.72)
  const clear=smooth(p,.55,.91),settle=smooth(p,.62,.98)
  const turn=smooth(p,0,1)
  const fade=1-smooth(p,.76,.92)
  rig.style.transform='translate3d(0,'+(8-13*turn)+'px,0) rotateX('+(9-12*turn)+'deg) rotateY('+(-19+27*turn)+'deg) rotateZ('+(-7+8*turn)+'deg) scale('+(1+.09*settle)+')'
  const move='translate3d(0,'+(35*clear)+'%,'
  back.style.transform=move+'-5px)'
  pocket.style.transform=move+'5px)'
  flap.style.transform=move+'7px) rotateX('+(-174*open)+'deg)'
  ;[back,pocket,flap].forEach(el=>el.style.opacity=String(fade))
  seal.style.transform='translate3d('+(30*open)+'%,'+(-35*open+35*clear)+'%,'+(9+95*open)+'px) rotateY('+(32*open)+'deg) rotateZ('+(-12*open)+'deg)'
  seal.style.opacity=String(1-smooth(p,.08,.32))
  card.style.transform='translate3d(0,'+(-43*lift+43*settle)+'%,'+(1+75*lift)+'px) scale('+(1+.015*settle)+')'
  atmosphere.style.setProperty('--glow-x',(65+20*turn)+'%')
  atmosphere.style.setProperty('--glow-y',(34+25*turn)+'%')
  orbits[0].style.transform='translate(-50%,-50%) rotateX(65deg) rotate('+(-15+42*turn)+'deg)'
  orbits[1].style.transform='translate(-50%,-50%) rotateX(65deg) rotate('+(12-28*turn)+'deg)'
  ground.style.opacity=String(.8-.32*settle)
  section.style.setProperty('--cine-progress',String(p))
  const next=motionPreference.matches?2:p<.30?0:p<.70?1:2
  if(next!==active){
   active=next
   captions.forEach((el,i)=>{el.classList.toggle('active',i===next);el.setAttribute('aria-hidden',String(i!==next))})
   steps.forEach((el,i)=>el.setAttribute('aria-current',String(i===next)))
  }
 }
 function measure(){
  if(section.hidden)return
  const bounds=section.getBoundingClientRect()
  const range=Math.max(1,bounds.height-view.offsetHeight)
  target=clamp(-bounds.top/range)
 }
 function animate(time){
  frame=0
  if(lightMode.matches && time-lastPaint<32){frame=requestAnimationFrame(animate);return}
  lastPaint=time
  if(!visible||section.hidden)return
  measure()
  if(motionPreference.matches){current=1;draw(1);return}
  const delta=target-current
  current=lightMode.matches||Math.abs(delta)<.0005?target:current+delta*.24
  draw(current)
  if(current!==target)frame=requestAnimationFrame(animate)
 }
 function schedule(){
  if(!frame&&visible&&!section.hidden)frame=requestAnimationFrame(animate)
 }
 function onScroll(){if(visible)schedule()}
 const observer=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible){measure();current=target;draw(current);schedule()}
  else if(frame){cancelAnimationFrame(frame);frame=0}
 },{rootMargin:'120px'})
 observer.observe(section)
 const visibility=new MutationObserver(()=>{
  section.hidden=details.hidden
  if(section.hidden){current=target=0;active=-1}
  else {measure();current=target;draw(current);schedule()}
 })
 visibility.observe(details,{attributes:true,attributeFilter:['hidden']})
 section.hidden=details.hidden
 window.addEventListener('scroll',onScroll,{passive:true})
 window.addEventListener('resize',onScroll,{passive:true})
 motionPreference.addEventListener('change',()=>{measure();current=target;draw(current);schedule()})
 all('nav button').forEach(el=>el.addEventListener('click',labels))
 steps.forEach((el,i)=>el.addEventListener('click',()=>{
  const top=section.getBoundingClientRect().top+window.scrollY
  const range=section.offsetHeight-view.offsetHeight
  const positions=[0,.50,.94]
  window.scrollTo({top:top+range*positions[i],behavior:motionPreference.matches?'instant':'smooth'})
 }))
 $('#cineSkip').onclick=()=>{
  const target=$('#countdown')
  target.tabIndex=-1
  target.focus({preventScroll:true})
  target.scrollIntoView({behavior:motionPreference.matches?'instant':'smooth',block:'start'})
 }
 $('.hint[href]').onclick=e=>{
  e.preventDefault()
  section.scrollIntoView({behavior:motionPreference.matches?'instant':'smooth',block:'start'})
 }
 labels();draw(0)
})()
