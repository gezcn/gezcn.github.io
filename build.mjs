import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {locales,folder,load,localPage,localScript} from './locales.mjs'
import {shortLinks,renderShortcut} from './kurzlinks.mjs'

process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const pages=['index.html','kontakt.html','impressum.html','datenschutz.html']
const preview='gezcn-home-interior.jpg'
const assets=['community.json','style.css','script.js','CNAME','robots.txt','sitemap.xml','favicon.svg','ankleide.avif','pendelleuchten.avif','esstisch.avif','gaeste-wc.avif','zoha.avif',preview]
const files=[...pages,...assets]
// HTML character references preserve the same accessible, copyable mail link
// without printing a plain address in the source. This only deters simple bots.
const business=['gezcn.business','gmail.com'].join('@')
const emailHtml=Array.from(business,c=>'&#'+c.codePointAt(0)+';').join('')
const escape=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const check=(condition,message)=>{if(!condition)throw Error(message)}
function renderAddress(input){
 let lines
 try{lines=JSON.parse(input)}
 catch{throw Error('LEGAL_ADDRESS muss ein JSON-Array mit den Zeilen der Anschrift sein.')}
 check(Array.isArray(lines)&&lines.length>=2&&lines.length<=8&&
  lines.every(s=>typeof s==='string'&&s.trim()&&s.length<=160&&!/[\x00-\x1f]/.test(s)),
  'Angaben im Impressum prüfen.')
 return lines.map(s=>escape(s.trim())).join('<br>')
}
function assemble(release){
 const output=new Map()
 const version=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,12)
 const address=release?renderAddress(process.env.LEGAL_ADDRESS):'Die Anschrift wird für die Veröffentlichung ergänzt.'
 const formURL=release?(process.env.FORM_URL||'').trim():''
 if(release)check(/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{40,160}\/exec$/.test(formURL),'FORM_URL muss eine gültige Apps-Script-Web-App sein.')
 const catalogs=new Map(locales.map(lang=>[lang,load(lang)]))
 for(const name of [...assets,...pages]){
  check(fs.lstatSync(name).isFile(),'Quelldatei fehlt oder ist keine Datei.')
  if(!pages.includes(name)){output.set(name,fs.readFileSync(name));continue}
  let source=fs.readFileSync(name,'utf8')
  if(name==='index.html'){
   check(source.includes('rel="canonical" href="https://gezcn.com/"')&&!/name="robots" content="[^"]*noindex/i.test(source),'Indexierbarkeit der Startseite prüfen.')
   const data=JSON.parse(source.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)?.[1]||'null')
   check(data?.['@graph']?.some(entry=>entry['@type']==='WebSite'&&entry.name==='GEZCN'&&entry.url==='https://gezcn.com/'),'Seitennamen prüfen.')
  }else{
   check(source.includes('name="robots" content="noindex,'),'Suchschutz der Unterseite prüfen.')
  }
  check(source.split('@@ADDRESS@@').length===(name==='impressum.html'?2:1),'Adressplatzhalter prüfen.')
  if(release)check(!source.includes('data-datenschutz-entwurf'),'Bitte zuerst die Datenschutzhinweise fertigstellen.')
  for(const lang of locales){
   const t=catalogs.get(lang), prefix=folder(lang)
   if(name==='index.html'){
    const picture=output.get(preview)
    check(picture?.length>1024&&picture.length<600000&&picture.readUInt16BE(0)===0xffd8,'JPEG für die Linkvorschau prüfen.')
    check(source.split('property="og:image"').length===2&&source.includes('property="og:image" content="https://gezcn.com/'+preview+'"'),'Bildadresse der Linkvorschau prüfen.')
    output.set(prefix+'script.js',localScript(fs.readFileSync('script.js','utf8'),t))
   }
   let translated=localPage(source,name,lang,t)
   translated=translated.replaceAll('@@EMAIL@@',()=>emailHtml).replace('@@ADDRESS@@',()=>address)
   check(!translated.includes(business),'Uncodierte Mailadresse in '+name)
   if(name==='impressum.html'||name==='datenschutz.html'){
    check(translated.includes('href="mailto:'+emailHtml+'">'+emailHtml+'</a>'),'E-Mail muss direkt erreichbar sein.')
   }
   if(name==='kontakt.html'){
    translated=translated.replace('@@FORM_URL@@',()=>escape(formURL))
     .replace('@@CONNECT@@',()=>release?formURL+' https://script.googleusercontent.com':"'none'")
    if(release)translated=translated.replace(/<p class="note" data-vorschau>.*?<\/p>/,'')
   }
   check(!translated.includes('@@')&&translated.includes('<h1')&&translated.includes('</html>'),'Unvollständige Vorlage in '+name)
   for(const [,url] of translated.matchAll(/(?:src|href)="([^"]+)"/g)){
    if(/^(https:\/\/|mailto:|data:|#)/.test(url))continue
    check(files.includes(url.split('#')[0].replace(/^\//,'')),'Fehlerhafter lokaler Verweis in '+name)
   }
   const css=(prefix?'/':'')+'style.css'
   translated=translated.replace('href="'+css+'"','href="'+css+'?v='+version(output.get('style.css'))+'"')
    .replace('src="script.js"','src="script.js?v='+version(output.get(prefix+'script.js'))+'"')
   output.set(prefix+name,translated)
  }
 }
 const home=output.get('index.html')
 for(const link of shortLinks){
  const key=link.slug+'/index.html'
  check(/^[a-z]+$/.test(link.slug)&&!output.has(key)&&!locales.includes(link.slug),'Kurzlink-Pfad prüfen.')
  output.set(key,renderShortcut(home,link,escape))
 }
 return output
}
const release=process.argv.includes('--release')
const built=assemble(release)
if(!process.argv.includes('--check')){
 if(!fs.existsSync('dist'))fs.mkdirSync('dist')
 check(fs.lstatSync('dist').isDirectory(),'Ausgabepfad prüfen.')
 const dirs=[...locales.filter(lang=>lang!=='de'),...shortLinks.map(link=>link.slug)]
 for(const lang of dirs){
  const destination=path.join('dist',lang)
  if(!fs.existsSync(destination))fs.mkdirSync(destination)
  check(fs.lstatSync(destination).isDirectory(),'Sprachverzeichnis prüfen.')
 }
 for(const dir of ['',...dirs]){
  for(const entry of fs.readdirSync(path.join('dist',dir))){
   const name=dir?dir+'/'+entry:entry
   const info=fs.lstatSync(path.join('dist',name))
   if(!dir&&dirs.includes(name)&&info.isDirectory())continue
   check(built.has(name)&&info.isFile()&&info.nlink===1,'Nur vorgesehene Dateien in dist zulässig.')
  }
 }
 for(const [name,bytes] of built)fs.writeFileSync('dist/'+name,bytes)
}
console.log('24 Seiten in sechs Sprachen und '+shortLinks.length+' Kurzlinks geprüft. '+(release?'Freigabefassung.':'Vorschau mit deaktiviertem Formular.'))
