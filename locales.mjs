import fs from 'node:fs'

export const languages={
 de:['Deutsch','de_DE'],en:['English','en_GB'],it:['Italiano','it_IT'],
 tr:['Türkçe','tr_TR'],nl:['Nederlands','nl_NL'],ar:['العربية','ar_AR']
}
export const locales=Object.keys(languages)
export const folder=lang=>lang==='de'?'':lang+'/'
export const base=lang=>'https://gezcn.com/'+folder(lang)
function catalog(lang){
 const file=lang+'.json'
 if(!fs.lstatSync(file).isFile())throw Error(file)
 return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
}
const master=catalog('de')
const ids=new Map(Object.entries(master).map(([id,line])=>[line,id]))
const tokens=s=>(s.match(/\{\w+\}|@@[A-Z_]+@@/g)||[]).join(' ')
export function load(lang){
 const t=catalog(lang)
 if(Object.keys(t).length!==ids.size)throw Error(lang+' – Anzahl der Texte prüfen')
 for(const [id,value] of Object.entries(master)){
  if(typeof t[id]!=='string'|| !t[id].trim()||/[\x00-\x1f<>]/.test(t[id])||tokens(t[id])!==tokens(value)){
   throw Error(lang+' – Text oder Platzhalter prüfen '+id)
  }
 }
 return t
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const code=lang=>lang==='ar'?'عربي':lang.toUpperCase()

function selector(lang,name,t){
 const list=locales.map(to=>{
  const target=base(to)+(name==='index.html'?'':name)
  return '<a lang="'+to+'" hreflang="'+to+'" href="'+target+'"'+(to===lang?' aria-current="true"':'')+'><span dir="auto">'+languages[to][0]+'</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 12 5 5 11-11"/></svg></a>'
 }).join('')
 return '<details class="locale" dir="ltr"><summary aria-label="'+escape(t.t114)+' · '+languages[lang][0]+'"><svg class="globe" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2.5 12h19M4.6 6.5Q12 10 19.4 6.5M4.6 17.5Q12 14 19.4 17.5"/></svg><span>'+code(lang)+'</span><svg class="chevron" aria-hidden="true" viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg></summary><div class="language-list"><strong dir="auto">'+escape(t.t115)+'</strong>'+list+'</div></details>'
}

function translate(source,t){
 // Protect inline markup, attribute boundaries and JSON-LD. Only translators' text is inserted.
 const saved=[]
 const keep=string=>'\u0001'+(saved.push(string)-1)+'\u0002'
 const locate=s=>ids.get(s.trim().replaceAll('&amp;','&'))
 const convert=s=>{
  const key=locate(s)
  if(key)return s.replace(s.trim(),()=>escape(t[key]))
  if(/[a-zA-ZäöüÄÖÜß]/.test(s)&&!/^(?:@@(?:ADDRESS|EMAIL)@@|Home &amp; Interior|GEZCNN?|Kave Home|Instagram|TikTok|YouTube|@[a-z]+|(?:Instagram|TikTok|YouTube) [· ]? ?@[\w]+)$/.test(s.trim()))
   throw Error('Übersetzung fehlt für '+s.slice(0,40))
  return s
 }
 return source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,keep)
  .replace(/((?:aria-label|alt|placeholder|(?:name="description"|property="og:(?:title|description|image:alt)") content)=")([^"]+)"/g,(_,prefix,value)=>prefix+convert(value)+'"')
  .replace(/<(p|h2|h1|span)(?: [^>]+)?>([^\n]*?)<\/\1>/g,(all,tag,body)=>{
   if(/<svg|<span|<small/.test(body)||!/<(?:a |em>|strong>)/.test(body))return all
   const tags=[]
   const text=body.replace(/<[^>]+>/g,part=>'{'+tags.push(part)+'}')
   const result=convert(text).replace(/\{(\d+)\}/g,(_,i)=>tags[Number(i)-1])
   return all.replace(body,()=>keep(result))
  })
  .replace(/>([^<>]+)</g,(_,plain)=>'>'+convert(plain)+'<')
  .replace(/\u0001(\d+)\u0002/g,(_,idx)=>saved[Number(idx)])
}

export function localPage(html,name,lang,t){
 const home=name==='index.html'
 const menu=selector(lang,name,t)
 let page=translate(html,t)
  .replace('<html lang="de">','<html lang="'+lang+'"'+(lang==='ar'?' dir="rtl"':'')+'>')
  .replace(/<a class="word" href="([^"]+)">GEZCN<\/a>/,(_,href)=>
    '<div class="copyright"><a class="word" dir="ltr" href="'+href+'">© 2026 GEZCN | Home &amp; Interior</a> <small>'+escape(t.t141)+'</small></div>')
 if(!page.includes('class="copyright"'))throw Error('Urheberrechtshinweis fehlt: '+name)
 if(home){
  const alternatives=[...locales,'x-default'].map(to=>'<link rel="alternate" hreflang="'+to+'" href="'+base(to==='x-default'?'de':to)+'">').join('\n')
  page=page.replace(/<a href="kontakt\.html" class="contact-link">.*?<\/a>/,
    item=>'<div class="portal-tools">'+item+menu+'</div>')
   .replace('<link rel="canonical" href="https://gezcn.com/">','<link rel="canonical" href="'+base(lang)+'">\n'+alternatives)
   .replace('property="og:url" content="https://gezcn.com/"','property="og:url" content="'+base(lang)+'"')
   .replace('property="og:locale" content="de_DE"','property="og:locale" content="'+languages[lang][1]+'"')
   .replace('"inLanguage": "de"','"inLanguage": '+JSON.stringify(locales))
 }else{
  page=page.replace(/(<div class="social">[\s\S]*?)(\s*<\/div>\s*<\/header>)/,(_,social,end)=>social+menu+end)
 }
 if(!page.includes('class="locale"'))throw Error('Sprachwahl fehlt: '+name)
 if(lang!=='de')page=page.replace(/(src|href)="([\w-]+\.(?:avif|svg|css))"/g,'$1="/$2"')
 if(lang==='ar')page=page.replace('<address>','<address dir="ltr">')
   .replace('type="email"','dir="ltr" type="email"')
   .replaceAll('<a href="mailto:','<a dir="ltr" href="mailto:')
   .replace('id="code"','dir="ltr" id="code"')
   .replace('id="name" autocomplete','dir="auto" id="name" autocomplete')
   .replace('<textarea ','<textarea dir="auto" ')
 return page
}

export function localScript(source,t){
 // The public script needs only the interaction copy, never the full catalog.
 const live=['t042','t071',...Object.keys(master).filter(id=>id>='t116'&&id<='t138'&&id!=='t127')]
 for(const id of live){
  const gap=id==='t131'?' ':''
  const token="'"+master[id]+gap+"'"
  if(!source.includes(token))throw Error('Skripttext fehlt '+id)
  source=source.replaceAll(token,()=>JSON.stringify(t[id]+gap))
 }
 return source.replace(/panel\.querySelector\('p'\)\.textContent='Gezählt[^\r\n]*/,()=>
  "panel.querySelector('p').textContent="+JSON.stringify(t.t127)+".replace('{ig}',format.format(data.instagram.likes.posts)).replace('{yt}',format.format(data.youtube.likes.posts))")
}

