if(document.getElementById('copy')){
const copy=document.getElementById('copy'),code=document.getElementById('code')
let timer
copy.addEventListener('click',async()=>{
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
  count.textContent=text.value.length.toLocaleString('de-DE')+' / 4.000'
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
