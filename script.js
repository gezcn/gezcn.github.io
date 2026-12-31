const pageLanguage=document.documentElement.lang||'de'
const numberLocale=pageLanguage==='ar'?'ar-EG':pageLanguage
const homePath=['en','it','tr','nl','ar'].includes(pageLanguage)?'/'+pageLanguage+'/':'/'
const languagePicker=document.querySelector('details.locale')
if(languagePicker){
 const toggle=languagePicker.querySelector('summary')
 function syncHash(){
  const hash=['#ideen','#codes','#homary','#kave-home','#esstisch','#zoha','#plattformen','#statistik','#start','#inhalt'].includes(location.hash)?location.hash:''
  for(const link of languagePicker.querySelectorAll('a'))link.hash=hash
 }
 syncHash()
 window.addEventListener('hashchange',syncHash)
 document.addEventListener('click',e=>{if(!languagePicker.contains(e.target))languagePicker.open=false})
 document.addEventListener('focusin',e=>{if(!languagePicker.contains(e.target))languagePicker.open=false})
 document.addEventListener('keydown',e=>{
  if(languagePicker.open&&e.key==='Escape'){
   e.preventDefault();languagePicker.open=false;toggle.focus()
  }
 })
 window.addEventListener('pageshow',()=>{languagePicker.open=false})
}
// A local hint for iPhone/iPad visitors who prefer shopping in Safari.
if(/iPhone|iPad|iPod/i.test(navigator.userAgent)&&/Instagram|TikTok|BytedanceWebview|musical_ly|trill/i.test(navigator.userAgent)){
 for(const tip of document.querySelectorAll('.safari-tip'))tip.hidden=false
}
for(const button of document.querySelectorAll('.link-copy')){
 const link=document.getElementById(button.dataset.copyLink)
 if(!link)continue
 const url=link.href, text=button.querySelector('span'), target=button.nextElementSibling
 const label=text.textContent
 target.textContent=url
 button.hidden=false
 let reset
 button.addEventListener('click',async()=>{
  clearTimeout(reset)
  try{
   await navigator.clipboard.writeText(url)
   text.textContent='Kopiert!'
   button.querySelector('use').setAttribute('href','#tick')
   reset=setTimeout(()=>{
    text.textContent=label
    button.querySelector('use').setAttribute('href','#two')
   },2500)
  }catch{
   text.textContent=label
   button.querySelector('use').setAttribute('href','#two')
   const selection=window.getSelection()
   const range=document.createRange()
   range.selectNodeContents(target)
   selection.removeAllRanges()
   selection.addRange(range)
  }
 })
}
// Keep the native Instagram app link intact, even when clipboard access fails.
const zohaChat=document.querySelector('.zoha-request')
if(zohaChat&&navigator.clipboard?.writeText){
 const pasteTip=document.querySelector('.zoha-paste')
 const manualTip=document.querySelector('.zoha-manual')
 pasteTip.hidden=false
 manualTip.hidden=true
 zohaChat.addEventListener('click',async event=>{
  if(!event.isTrusted||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  try{
   await navigator.clipboard.writeText('ZOHA')
  }catch{
   pasteTip.hidden=true
   manualTip.hidden=false
  }
 })
}
let reportCodeCopy
if(document.getElementById('copy')){
const copy=document.getElementById('copy'),code=document.getElementById('code')
let timer
copy.addEventListener('click',async event=>{
 const report=event.isTrusted&&!event.defaultPrevented?reportCodeCopy:undefined
 clearTimeout(timer)
 let done=false
 const message=document.getElementById('message')
 try{await navigator.clipboard.writeText(code.textContent);done=true}catch{
  const range=document.createRange()
  range.selectNodeContents(code)
  const sel=window.getSelection()
  sel.removeAllRanges()
  sel.addRange(range)
  try{done=document.execCommand('copy')}catch{}
  if(done)sel.removeAllRanges()
 }
 message.textContent=done?'':'Der Code ist markiert. Du kannst ihn jetzt selbst kopieren.'
 copy.querySelector('span').textContent=done?'Kopiert!':'Code kopieren'
 copy.querySelector('use').setAttribute('href',done?'#tick':'#two')
 if(done)timer=setTimeout(()=>{copy.querySelector('span').textContent='Code kopieren';copy.querySelector('use').setAttribute('href','#two')},3000)
 if(done)report?.()
})

}
const picture=document.getElementById('picture')
if(picture){
 const cover=picture.closest('.cover')
 const number=document.getElementById('position')
 const slides=[picture,...document.querySelectorAll('.story img')].map(img=>({src:img.getAttribute('src'),alt:img.alt}))
 let active=0,origin
 function showSlide(direction) {
  active=(active+direction+slides.length)%slides.length
  const slide=slides[active]
  picture.src=slide.src
  picture.alt=slide.alt
  cover.dataset.slide=active+1
  number.textContent=String(active+1).padStart(2,'0')
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&picture.animate)picture.animate([{opacity:.63,transform:'scale(1.02)'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'ease-out'})
 }
 cover.querySelector('.photo-controls').hidden=false
 document.getElementById('prev').onclick=()=>showSlide(-1)
 document.getElementById('next').onclick=()=>showSlide(1)
 cover.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   showSlide(e.key==='ArrowRight'?1:-1)
  }
 })
 cover.addEventListener('touchstart',e=>{
  origin=e.touches.length===1&&!e.target.closest('button')?e.touches[0]:null
 },{passive:true})
 cover.addEventListener('touchend',e=>{
  if(!origin)return
  const dx=e.changedTouches[0].clientX-origin.clientX
  const dy=e.changedTouches[0].clientY-origin.clientY
  origin=null
  if(Math.abs(dx)>48&&Math.abs(dx)>1.7*Math.abs(dy))showSlide(dx<0?1:-1)
 },{passive:true})
 cover.addEventListener('touchcancel',()=>{origin=null})
}
const form=document.getElementById('kontakt')
if(form){
 const endpoint=form.dataset.endpoint
 const ready=/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{40,160}\/exec$/.test(endpoint)
 const fields=form.querySelector('fieldset'),send=form.querySelector('button')
 const address=form.elements.email,text=form.elements.message
 const person=form.elements.namedItem('name'),privacy=form.elements.privacy
 const count=document.getElementById('count'),feedback=document.getElementById('feedback')
 let start=0, busy=false
 function startTimer(){
  if(!ready||document.hidden||start)return
  start=Date.now()
  setTimeout(()=>{if(!busy)send.disabled=false},2000)
 }
 function show(message,error=false){
  feedback.querySelector('span').textContent=message
  feedback.querySelector('a').hidden=!error
  feedback.classList.toggle('error',error)
  feedback.hidden=false
  feedback.focus()
 }
 function update(){
  const name=person.value.trim()
  const validName=/\p{L}/u.test(name)&&Array.from(name).length<=100&&!/[\x00-\x1f\x7f]/.test(person.value)
  person.setCustomValidity(validName?'':'Bitte gib einen Namen mit mindestens einem Buchstaben und höchstens 100 Zeichen ein.')
  privacy.setCustomValidity(privacy.checked?'':'Bitte lies und akzeptiere die Datenschutzhinweise.')
  text.setCustomValidity(text.value&&Array.from(text.value.trim()).length<10?'Bitte schreibe mindestens zehn Zeichen.':'')
  count.textContent=text.value.length.toLocaleString(numberLocale)+' / '+(4000).toLocaleString(numberLocale)
  feedback.hidden=true
 }
 form.addEventListener('input',update)
 form.addEventListener('change',update)
 form.addEventListener('submit',async e=>{
  e.preventDefault()
  if(!ready||busy||!start)return
  const age=Date.now()-start
  if(age<2000)return show('Bitte warte einen Moment und versuche es erneut.',true)
  if(age>7200000)return show('Die Seite ist seit über zwei Stunden geöffnet. Kopiere deinen Text und lade die Seite neu.',true)
  update()
  if(!form.reportValidity()||!privacy.checked)return
  const name=person.value.trim()
  const email=address.value.trim(),message=text.value.trim(),_honey=form.elements._honey.value
  if(_honey)return show('Die Nachricht konnte nicht gesendet werden.',true)
  busy=true
  fields.disabled=true
  send.querySelector('span').textContent='Wird gesendet …'
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000)
  try{
   const response=await fetch(endpoint,{
    method:'POST',mode:'cors',credentials:'omit',redirect:'follow',
    body:new URLSearchParams({name,email,message,privacy:'accepted',_honey,started:String(start)}),signal:controller.signal
   })
   if(!response.ok||(await response.json()).ok!==true)throw Error('Keine Bestätigung')
   form.reset()
   update()
   show('Danke für deine Nachricht. Ich melde mich per E-Mail.')
  }catch{
   show('Ich konnte den Eingang nicht bestätigen. Dein Text ist noch da. Du kannst mir auch direkt schreiben.',true)
  }finally{
   clearTimeout(timeout)
   send.querySelector('span').textContent='Nachricht senden'
   busy=false
   fields.disabled=false
  }
 })
 fields.disabled=false
 count.hidden=false
 update()
 document.addEventListener('visibilitychange',startTimer)
 startTimer()
}


// Refresh only our small, public snapshot while this page is visible.
;(() => {
 const panel=document.querySelector('details.community')
 if(!panel||!['gezcn.com','localhost','127.0.0.1'].includes(location.hostname))return
 const platforms={instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube'}
 const format=new Intl.NumberFormat(numberLocale)
 const stamp=new Intl.DateTimeFormat(numberLocale,{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
 const age=new Intl.RelativeTimeFormat(numberLocale,{numeric:'always',style:'short'})
 const data={}
 let requested=0, busy=false
 function updateAges(){
  for(const time of panel.querySelectorAll('time')){
   const minutes=Math.floor((Date.now()-Date.parse(time.dateTime))/60000)
   const old=minutes>=90
   time.classList.toggle('delayed',old)
   time.textContent=stamp.format(new Date(time.dateTime)).replace(',','')
   if(old){
    const note=document.createElement('span')
    note.textContent=minutes<1440?age.format(-Math.floor(minutes/60),'hour'):age.format(-Math.floor(minutes/1440),'day')
    time.append(note)
   }
  }
 }
 function render(incoming){
  const keys=Object.keys(platforms)
  let changed=false
  for(const key of keys){
   data[key]??={}
   for(const type of ['followers','likes']){
    const m=incoming?.[key]?.[type],old=data[key][type]
    if(!m||!Number.isSafeInteger(m.value)||m.value<0||m.value>1e11||
       !Number.isFinite(Date.parse(m.at))||Date.parse(m.at)>Date.now()+300000)continue
    if(type==='likes'&&key!=='tiktok'&&(!Number.isSafeInteger(m.posts)||m.posts<1||m.posts>5000||m.posts<old?.posts))continue
    if(old&&Date.parse(old.at)>=Date.parse(m.at))continue
    data[key][type]=m
    changed=true
   }
  }
  if(!changed||keys.some(k=>!data[k].followers||!data[k].likes))return
  const rows=document.createDocumentFragment()
  function sum(metric){
   const parts=keys.map(key=>data[key][metric])
   const total=parts.reduce((s,n)=>s+n.value,0)
   if(!parts.some(p=>p.rounded))return format.format(total)
   return '≈ '+format.format(Math.round(total/100)*100)
  }
  for(const key of keys){
   const tr=document.createElement('tr')
   const th=document.createElement('th')
   th.scope='row'
   th.textContent=platforms[key]
   tr.append(th)
   for(const m of [data[key].followers,data[key].likes]){
    const cell=tr.insertCell()
    cell.textContent=(m.rounded?'≈ ':'')+format.format(m.value)
    const time=document.createElement('time')
    time.dateTime=m.at
    cell.append(time)
   }
   rows.append(tr)
  }
  panel.querySelector('tbody').replaceChildren(rows)
  panel.querySelector('p').textContent='Gezählt werden Abos pro Plattform. Wer mir auf mehreren folgt, zählt mehrfach. Die Likes stammen von '+data.instagram.likes.posts+' Instagram-Beiträgen, dem TikTok-Profil und '+data.youtube.likes.posts+' YouTube-Videos. ≈ bedeutet gerundet. Alle Zeiten in Berliner Zeit.'
  document.getElementById('community-fans').textContent=sum('followers')
  document.getElementById('community-likes').textContent=sum('likes')
  panel.hidden=false
  updateAges()
 }
 async function refresh(){
  if(document.hidden||busy)return
  updateAges()
  if(Date.now()-requested<15000)return
  busy=true
  requested=Date.now()
  try{
   // One public cache key per minute, shared by every visitor and language.
   const response=await fetch('/community.json?v='+Math.floor(requested/60000),{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8500)})
   if(response.ok)render(await response.json())
  }catch{}finally{busy=false}
 }
 panel.addEventListener('toggle',()=>{if(panel.open)refresh()})
 window.addEventListener('online',refresh)
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('pageshow',refresh)
 setInterval(refresh,60000)
 refresh()
})()

// The preference is shared by all pages. Only the home page can load the tag.
;(() => {
 'use strict'
 if(location.origin!=='https://gezcn.com')return
 const settings=document.querySelectorAll('button[data-cookies]')
 const dialog=document.createElement('dialog')
 if(!settings.length||typeof dialog.show!=='function')return
 const id=document.querySelector('meta[name="gezcn-ga4"]')?.content||''
 const configured=/^G-[A-Z0-9]{10}$/.test(id)&&!/^G-(?:X{10}|0{10})$/.test(id)
 const home=()=>configured&&(location.pathname===homePath||location.pathname===homePath+'index.html')
 const pref='__Host-gezcn-statistik',lifetime=180*86400,disabled='ga-disable-'+id
 let running=false,started=false,blocked=false,failed=false,tag,timer,channel

 function cookies(){
  try{return document.cookie.split(/;\s*/)}catch{return []}
 }
 function choice(){
  if(blocked)return null
  const cookie=cookies().find(c=>c.startsWith(pref+'='))
  const match=cookie&&/^(ja|nein)\.(\d{13})$/.exec(cookie.slice(pref.length+1))
  if(!match)return null
  const left=Number(match[2])-Date.now()
  return left>0&&left<=lifetime*1000?{allowed:match[1]==='ja',left}:null
 }
 function clearAnalytics(){
  for(const cookie of cookies()){
   const name=cookie.split('=')[0]
   if(!/^_(?:ga|gid|gat)(?:_[a-zA-Z0-9_-]+)?$/.test(name))continue
   for(const domain of ['','; Domain=gezcn.com']){
    try{document.cookie=name+'=; Path=/; Max-Age=0; Secure; SameSite=Lax'+domain}catch{}
   }
  }
 }

 // Only fixed values leave the browser. Never pass on a raw query, URL or link text.
 function campaign(){
  const direct={campaign_source:'(direct)',campaign_medium:'(none)'}
  const source=(new URLSearchParams(location.search).get('utm_source')||'').toLowerCase()
  const social=new Map([['ig','instagram'],['instagram','instagram'],['tiktok','tiktok'],
   ['tt','tiktok'],['youtube','youtube'],['yt','youtube'],['fb','facebook'],['facebook','facebook']])
  if(social.has(source))return {campaign_source:social.get(source),campaign_medium:'social'}
  let url
  try{url=new URL(document.referrer)}catch{return direct}
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return direct
  const from=domain=>url.hostname===domain||url.hostname.endsWith('.'+domain)
  const sources=[
   ['instagram',['instagram.com']],['tiktok',['tiktok.com']],
   ['youtube',['youtube.com','youtu.be']],['facebook',['facebook.com','fb.com']],
   ['google',['google.com','google.de','google.at','google.ch']]
  ]
  for(const [source,hosts] of sources){
   if(hosts.some(from))return {campaign_source:source,campaign_medium:source==='google'?'organic':'social'}
  }
  return direct
 }
 const links=new Map([
  ['https://homary.pxf.io/gezcn-insel',['homary_click']],
  ['https://homary.pxf.io/gezcn',['homary_shop_click']],
  ['https://www.tiktok.com/@gezcn/video/7723981957729701153',['room_click',{room:'ankleide'}]],
  ['https://kavehome.com/',['kave_home_click']],
  ['https://ig.me/m/gezcnn',['zoha_dm_click']],
  ['https://bems-home.de/',['zoha_click']],
  ['https://www.instagram.com/gezcnn/',['instagram_click']],
  ['https://www.instagram.com/gezcnn/reels/',['instagram_click']],
  ['https://www.tiktok.com/@gezcn',['tiktok_click']],
  ['https://www.youtube.com/@GEZCN',['youtube_click']],
  ['https://www.instagram.com/gezcnn/reel/Dhf-BhdJ3LN/',['chair_instagram']],
  ['https://www.tiktok.com/@gezcn/video/7724382789444914465',['chair_tiktok']],
  ['https://www.instagram.com/gezcnn/reel/Dhcrm20Biil/',['room_click',{room:'kueche'}]],
  ['https://www.instagram.com/gezcnn/reel/DhapBXLJOUF/',['room_click',{room:'gaeste_wc'}]],
  ['https://www.instagram.com/gezcnn/reel/DhdU292pR2y/',['room_click',{room:'ankleide'}]],
  ['https://www.instagram.com/gezcnn/reel/DhaFnYohVRo/',['room_click',{room:'pendelleuchten'}]]
 ])
 function gtag(){window.dataLayer.push(arguments)}
 function send(name,labels){
  if(!running)return
  if(!home()||!choice()?.allowed)return sync()
  gtag('event',name,{send_to:id,...labels})
 }
 function clicked(event){
  if(!event.isTrusted||event.defaultPrevented)return
  const link=event.target.closest?.('a[href]')
  if(!link)return
  if(link.matches('a.quick[href="#codes"]'))return send('codes_view')
  if(link.id==='bodahl-colorado')return send('esstisch_click')
  if(link.id==='bodahl-angebote')return send('bodahl_angebote_click')
  const action=links.get(link.origin+link.pathname)
  if(action)send(...action)
 }
 function start(left){
  if(failed)return
  // After withdrawal the loaded library may still exist in memory.
  if(started)return location.reload()
  running=started=true
  window[disabled]=false
  window.dataLayer=[]
  const denied={
   analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',
   ad_personalization:'denied',personalization_storage:'denied'
  }
  gtag('consent','default',denied)
  gtag('consent','update',{...denied,analytics_storage:'granted'})
  gtag('set','ads_data_redaction',true)
  gtag('set','url_passthrough',false)
  gtag('set','send_page_view',false)
  gtag('js',new Date())
  // Also keep enhanced measurement and user-provided data disabled in the stream.
  gtag('config',id,{
   allow_google_signals:false,allow_ad_personalization_signals:false,
   page_location:'https://gezcn.com'+homePath,page_title:'GEZCN Home & Interior',
   page_referrer:'',ignore_referrer:true,send_page_view:false,...campaign(),
   cookie_domain:'none',cookie_path:'/',cookie_flags:'SameSite=Lax;Secure',
   cookie_expires:Math.max(1,Math.floor(left/1000)),cookie_update:false
  })
  send('page_view')
  if(!running)return
  tag=document.createElement('script')
  tag.referrerPolicy='no-referrer'
  tag.async=true
  tag.onerror=()=>{failed=true;stop()}
  tag.src='https://www.googletagmanager.com/gtag/js?id='+id
  document.head.append(tag)
  document.addEventListener('click',clicked)
  reportCodeCopy=()=>send('code_copy')
 }
 function stop(){
  if(!running)return
  window[disabled]=true
  running=false
  reportCodeCopy=undefined
  document.removeEventListener('click',clicked)
  tag?.remove()
  window.dataLayer.length=0
 }
 function sync(){
  clearTimeout(timer)
  const state=choice()
  if(!state?.allowed||!home())stop()
  if(!state?.allowed)clearAnalytics()
  if(state?.allowed&&home()){
   timer=setTimeout(sync,Math.min(state.left,2147483000))
   if(!running)start(state.left)
  }
  if(dialog.open)update(state)
 }
 function save(allowed){
  if(!allowed)stop()
  blocked=false
  const value=(allowed?'ja.':'nein.')+(Date.now()+lifetime*1000)
  try{document.cookie=pref+'='+value+'; Path=/; Secure; SameSite=Lax; Max-Age='+lifetime}catch{}
  if(choice()?.allowed!==allowed){
   blocked=true
   try{document.cookie=pref+'=; Path=/; Secure; SameSite=Lax; Max-Age=0'}catch{}
   channel?.postMessage('off')
   sync()
   status.textContent='Deine Wahl ließ sich nicht speichern. In diesem Tab bleibt die Statistik aus. Du kannst im Browser die Cookies für gezcn.com löschen.'
   return
  }
  dialog.close()
  sync()
  channel?.postMessage('changed')
 }
 function add(parent,tag,text,attrs={}){
  const el=document.createElement(tag)
  el.textContent=text
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value)
  parent.append(el)
  return el
 }
 dialog.id='gezcn-consent'
 dialog.setAttribute('aria-label','Cookies')
 dialog.setAttribute('aria-describedby','gezcn-purpose gezcn-choice')
 const close=add(dialog,'button','×',{type:'button','aria-label':'Ohne Änderung schließen'})
 const note=add(dialog,'p','Mit deiner Zustimmung nutze ich Cookies von Google Analytics, um Besuche und Klicks zu zählen. ',{id:'gezcn-purpose'})
 add(note,'a','Mehr erfahren',{href:'datenschutz.html#statistik'})
 const status=add(dialog,'p','',{id:'gezcn-choice',role:'status'})
 const actions=add(dialog,'div','')
 const reject=add(actions,'button','Ablehnen',{type:'button'})
 const accept=add(actions,'button','Akzeptieren',{type:'button'})
 function update(state){
  status.textContent=state?(state.allowed?'Statistik ist erlaubt.':'Statistik ist aus.'):''
  reject.textContent=state?.allowed?'Widerrufen':'Ablehnen'
  accept.textContent=state?.allowed?'Beibehalten':'Akzeptieren'
 }
 function open(){
  update(choice())
  dialog.show()
 }
 document.addEventListener('keydown',event=>{
  if(dialog.open&&event.key==='Escape'&&!event.defaultPrevented)dialog.close()
 })
 close.addEventListener('click',()=>dialog.close())
 reject.addEventListener('click',()=>save(false))
 accept.addEventListener('click',()=>choice()?.allowed?dialog.close():save(true))
 document.body.append(dialog)
 for(const button of settings){
  button.addEventListener('click',open)
  button.setAttribute('aria-haspopup','dialog')
  button.setAttribute('aria-controls',dialog.id)
  button.hidden=false
 }
 try{
  channel=new BroadcastChannel(pref)
  channel.onmessage=event=>{
   if(event.data==='off')blocked=true
   sync()
  }
 }catch{}
 window.addEventListener('pageshow',sync)
 window.addEventListener('focus',sync)
 document.addEventListener('visibilitychange',sync)
 sync()
 if(home()&&!choice())open()
})()
