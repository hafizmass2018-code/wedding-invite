(()=>{
 const exact=Number.isFinite(start)
 const deadline=exact?start:Date.parse(E.year+'-01-01T00:00:00+05:30')
 const dialog=$('#clockDialog'),host=$('#countdown .timepiece'),wide=host.cloneNode(true)
 wide.querySelector('h2').id='largeTitle'
 wide.querySelector('.clockActions').remove()
 const signature=document.createElement('div')
 signature.className='clockNames'
 signature.textContent='Ayaan & Zoya'
 wide.append(signature)
 $('#wideFace').append(wide)
 const dial=svg('160 160',`
 <circle cx="80" cy="80" r="75" fill="none" stroke="#d6ab6159"/>
 <circle cx="80" cy="80" r="57" fill="none" stroke="#eec37e66" stroke-width=".65"/>
 ${many(60,k=>`<path d="M80 10V${k%5===0?20:14}" transform="rotate(${k*6} 80 80)" stroke="#ebc682" stroke-width="${k%5===0?1.8:1}" opacity="${k%5===0?1:.58}"/>`)}
 <circle class="secondsArc" cx="80" cy="80" r="75" pathLength="60" stroke-dasharray="60 60" transform="rotate(-90 80 80)" stroke="#ffe1a0" stroke-width="2.25" fill="none"/>
 <path fill="url(#gold)" d="M82 42A38 38 0 1 0 116 96A33 33 0 0 1 82 42M99 46Q101 62 115 64Q101 66 99 82Q97 66 83 64Q97 62 99 46"/>
 <g class="secondHand"><circle cx="80" cy="5" r="4.2" fill="#fff2bb"/></g>`)
 const clocks=[host,wide].map(node=>{
  node.querySelector('.dial').innerHTML=dial
  const timer=node.querySelector('.flipClock')
  timer.innerHTML=many(4,i=>`<div class="clockUnit" aria-hidden="true"><div class="places"></div><span class="unitLabel"></span></div>`)
  return {node,timer,units:[...timer.children],arc:node.querySelector('.secondsArc'),hand:node.querySelector('.secondHand'),last:null}
 })
 function part(side,text){
  const panel=document.createElement('div')
  panel.className='leaf '+side
  const number=document.createElement('span')
  number.textContent=text
  panel.append(number)
  return panel
 }
 function change(digit,next,animate){
  const prev=digit.dataset.value
  if(prev===next)return
  digit.dataset.value=next
  digit.replaceChildren(part('upper',next),part('lower',next))
  if(!animate||!prev||reduced||!digit.animate)return
  const top=part('upper movingTop',prev),bottom=part('lower movingBottom',next)
  digit.append(top,bottom)
  const duration=matchMedia('(pointer:coarse)').matches?150:230
  const opts={duration,fill:'both'}
  top.animate([{transform:'rotateX(0)',filter:'brightness(1)'},{transform:'rotateX(-90deg)',filter:'brightness(.42)'}],{...opts,easing:'ease-in'})
  bottom.animate([{transform:'rotateX(90deg)',filter:'brightness(.58)'},{transform:'rotateX(-4deg)',filter:'brightness(1.1)',offset:.84},{transform:'rotateX(0)',filter:'brightness(1)'}],{...opts,delay:duration,easing:'ease-out'}).onfinish=()=>{top.remove();bottom.remove()}
 }
 function tick(face,now,force=false){
  const seconds=Math.max(0,Math.ceil((deadline-now)/1000))
  const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
  const labels=lang?['நாள்','மணி','நிமிடம்','வினாடி']:['Days','Hours','Minutes','Seconds']
  const animate=!force&&face.last===seconds+1
  face.last=seconds
  const nextYear=Date.parse((Number(E.year)+1)+'-01-01T00:00:00+05:30')
  const title=seconds?(exact?'nikahTitle':'yearTitle'):(now>=(exact?end:nextYear)?'finished':exact?'reachedDate':'reachedYear')
  const heading=t(title)+(exact?'':' · '+E.year)
  const h=face.node.querySelector('h2')
  if(h.textContent!==heading)h.textContent=heading
  const when=dateOnly?weddingDay()+' · IST':exact?dateLabel(deadline,{dateStyle:'long',timeStyle:'short'})+' IST':
   (lang?'ஜனவரி 1, '+E.year+' வரை · இந்திய நேரம்':'Until 1 January '+E.year+' · 12:00 AM IST')
  const note=face.node.querySelector('.target')
  const description=dateOnly?when+'\n'+t('pending'):exact?when:((seconds?when+'\n':'')+(lang?'நிக்காஹ் தேதியும் நேரமும் பின்னர் அறிவிக்கப்படும்.':'The Nikah date and time will be announced later.'))
  if(note.textContent!==description)note.textContent=description
  face.timer.hidden=!seconds
  face.node.querySelector('.eyebrow').hidden=!seconds
  if(exact&&seconds===0)$('#cal').hidden=true
  face.timer.setAttribute('aria-label',values.map((n,i)=>n+' '+labels[i]).join(', '))
  face.arc.style.strokeDashoffset=60-values[3]
  face.hand.style.transform='rotate('+values[3]*6+'deg)'
  face.units.forEach((unit,i)=>{
   const text=String(values[i]).padStart(2,'0'),slots=unit.firstElementChild
   if(unit.lastElementChild.textContent!==labels[i])unit.lastElementChild.textContent=labels[i]
   if(slots.childElementCount!==text.length)slots.innerHTML=many(text.length,()=>'<div class="clockDigit"></div>')
   ;[...text].forEach((v,j)=>change(slots.children[j],v,animate))
  })
 }
 let timerId,visible=false
 function update(force=true){
  clearTimeout(timerId)
  const now=Date.now()
  if(force||visible)tick(clocks[0],now,force)
  if(dialog.open)tick(clocks[1],now,force)
  $('#closeClock').setAttribute('aria-label',t('closeTime'))
  if((visible||dialog.open)&&!document.hidden&&now<deadline)timerId=setTimeout(()=>update(false),1008-now%1000)
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(host)
 $('.expandClock').onclick=()=>{window.inviteSound?.tap();dialog.showModal();update()}
 $('#closeClock').onclick=()=>{window.inviteSound?.tap();dialog.close()}
 dialog.addEventListener('close',()=>update())
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 all('nav button').forEach(b=>b.addEventListener('click',()=>update()))
 document.addEventListener('visibilitychange',()=>update())
 window.addEventListener('pageshow',()=>update())
 update()
})()
