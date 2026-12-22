const recipient=$('#recipient'),photo=new Image(),stamp=$('#seal img'),save=$('#downloadInvite')
photo.src='desk.webp'
let ready
function assetsReady(){return ready??=Promise.all([photo.decode(),stamp.decode(),...['122px S','46px C','36px T'].map(font=>document.fonts.load(font))])}
let generation=0,currentFile,previousURL,cardReady=false
async function compose(){
 const id=++generation
 save.removeAttribute('href')
 $('#fileShare').hidden=true
 $('#message').textContent=''
 recipient.placeholder=lang?'பெயர்':'Name'
 await assetsReady()
 if(id!==generation)return
 const guest=recipient.value.trim().replace(/\s+/g,' ')
 const page=document.createElement('canvas')
 page.width=1200;page.height=1600
 const ctx=page.getContext('2d')
 ctx.save()
 ctx.translate(0,1600);ctx.rotate(-Math.PI/2);ctx.drawImage(photo,0,0,1600,1200);ctx.restore()
 const wine='#591329',gold='#98652f'
 ctx.shadowColor='#3b120d57';ctx.shadowOffsetY=18;ctx.shadowBlur=55
 ctx.fillStyle='#fff8ecef';ctx.fillRect(123,146,954,1308)
 ctx.shadowColor='transparent';ctx.strokeStyle=gold
 for(const inset of [12,21]){ctx.lineWidth=inset===12?3:1;ctx.strokeRect(123+inset,146+inset,954-inset*2,1308-inset*2)}
 ctx.textAlign='center'
 const line=(text,y,font,color=wine,width=804)=>{
  ctx.fillStyle=color;ctx.font=font;ctx.fillText(text,600,y,width)
 }
 const rule=y=>{
  ctx.beginPath();ctx.moveTo(390,y);ctx.lineTo(565,y);ctx.moveTo(635,y);ctx.lineTo(810,y);ctx.stroke()
  line('✦',y+11,'32px serif',gold)
 }
 ctx.drawImage(stamp,520,69,160,160)
 rule(337)
 line(t('welcome'),guest?426:462,lang?'32px T':'48px C')
 if(guest)line(guest,504,'58px C,T')
 line(t('inviteLine'),guest?580:554,lang?'30px T':'43px C')
 line('Ayaan',764,'149px S')
 line('&',853,'74px C',gold)
 line('Zoya',1014,'149px S')
 rule(1081)
 line(weddingDay(),1171,lang?'49px T':'70px C')
 line(t('area'),1240,lang?'37px T':'51px C')
 line(dateLabel(start,{timeStyle:'short'})+' IST',1311,lang?'29px T':'38px C',gold)
 line('Designed by Mohamed Mydeen',1391,'26px C',gold)
 page.toBlob(blob=>{
  if(!blob||id!==generation)return
  const url=URL.createObjectURL(blob)
  $('#portrait').src=save.href=url
  if(previousURL)URL.revokeObjectURL(previousURL)
  previousURL=url
  currentFile=new File([blob],save.download,{type:'image/png'})
  $('#fileShare').hidden=!navigator.canShare?.({files:[currentFile]})
 },'image/png')
}
function refreshCard(){
 compose().catch(()=>{$('#message').textContent=lang?'மீண்டும் முயற்சிக்கவும்.':'Please reload to prepare the invitation.'})
}
$('#fileShare').onclick=async()=>{
 try{await navigator.share({files:[currentFile]})}
 catch(e){if(e.name!=='AbortError')$('#message').textContent=t('sorry')}
}
let delay
recipient.oninput=()=>{
 generation++;save.removeAttribute('href');$('#fileShare').hidden=true
 clearTimeout(delay);delay=setTimeout(refreshCard,160)
}
all('nav button').forEach(b=>b.addEventListener('click',()=>{if(cardReady)refreshCard()}))
$('#again').addEventListener('click',()=>{recipient.value='';if(cardReady)refreshCard()})
const cardObserver=new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting){cardReady=true;cardObserver.disconnect();refreshCard()}
},{rootMargin:'300px'})
cardObserver.observe($('#souvenir'))
