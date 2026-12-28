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
 const caption=document.getElementById('subject')
 const watch=document.getElementById('watch')
 const items=[{image:picture,href:watch.href,title:caption.textContent},
  ...[...document.querySelectorAll('.reel')].map(a=>({
   image:a.querySelector('img'),href:a.href,title:a.querySelector('h3').textContent.trim()
  }))]
 const slides=items.map(({image,href,title})=>({src:image.getAttribute('src'),alt:image.alt,href,title}))
 const counter=document.getElementById('position')
 let index=0
 function move(n){
  index=(index+slides.length+n)%slides.length
  const slide=slides[index]
  picture.src=slide.src
  picture.alt=slide.alt
  caption.textContent=slide.title
  watch.href=slide.href
  watch.setAttribute('aria-label','Reel ansehen – '+slide.title)
  counter.textContent=String(index+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0')
 }
 const arrows=document.querySelector('.arrows')
 arrows.hidden=false
 document.getElementById('prev').onclick=()=>move(-1)
 document.getElementById('next').onclick=()=>move(1)
 arrows.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   move(e.key==='ArrowRight'?1:-1)
  }
 })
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
