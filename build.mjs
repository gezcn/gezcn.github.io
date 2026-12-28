import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'

process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const pages=['index.html','kontakt.html','impressum.html','datenschutz.html']
const assets=['community.json','style.css','script.js','CNAME','robots.txt','sitemap.xml','favicon.svg','ankleide.avif','pendelleuchten.avif','esstisch.avif','gaeste-wc.avif']
const files=[...pages,...assets]
const business='gezcn.business@gmail.com'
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
 const versions=new Map(['style.css','script.js'].map(asset=>[
  asset,createHash('sha256').update(fs.readFileSync(asset)).digest('hex').slice(0,12)
 ]))
 const address=release?renderAddress(process.env.LEGAL_ADDRESS):'Die Anschrift wird für die Veröffentlichung ergänzt.'
 const formURL=release?(process.env.FORM_URL||'').trim():''
 if(release)check(/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{40,160}\/exec$/.test(formURL),'FORM_URL muss eine gültige Apps-Script-Web-App sein.')
 for(const name of files){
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
  source=source.replaceAll('@@EMAIL@@',()=>escape(business)).replace('@@ADDRESS@@',()=>address)
  if(name==='kontakt.html'){
   source=source.replace('@@FORM_URL@@',()=>escape(formURL))
    .replace('@@CONNECT@@',()=>release?formURL+' https://script.googleusercontent.com':"'none'")
   if(release)source=source.replace(/<p class="note" data-vorschau>.*?<\/p>/,'')
  }
  check(!source.includes('@@')&&source.includes('<h1')&&source.includes('</html>'),'Unvollständige Vorlage in '+name)
  for(const [,url] of source.matchAll(/(?:src|href)="([^"]+)"/g)){
   if(/^(https:\/\/|mailto:|data:|#)/.test(url))continue
   check(files.includes(url.split('#')[0]),'Fehlerhafter lokaler Verweis in '+name)
  }
  for(const [asset,version] of versions){
   source=source.replaceAll('"'+asset+'"','"'+asset+'?v='+version+'"')
  }
  output.set(name,source)
 }
 return output
}
const release=process.argv.includes('--release')
const built=assemble(release)
if(!process.argv.includes('--check')){
 if(!fs.existsSync('dist'))fs.mkdirSync('dist')
 check(fs.lstatSync('dist').isDirectory(),'Ausgabepfad prüfen.')
 for(const name of fs.readdirSync('dist')){
  const info=fs.lstatSync(path.join('dist',name))
  check(files.includes(name)&&info.isFile()&&info.nlink===1,'Nur vorgesehene Dateien in dist zulässig.')
 }
 for(const [name,bytes] of built)fs.writeFileSync('dist/'+name,bytes)
}
console.log('Vier statische Seiten geprüft. '+(release?'Freigabefassung.':'Vorschau mit deaktiviertem Formular.'))
