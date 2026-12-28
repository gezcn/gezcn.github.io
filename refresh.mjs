// Run before the Pages build. No credentials, storage or calls from visitors to social networks.
import {readFileSync, writeFileSync} from 'node:fs'
import {instagram} from './instagram.mjs'
import {tiktok} from './tiktok.mjs'
import {youtube} from './youtube.mjs'

const file=new URL('community.json', import.meta.url)
const keys=['instagram','tiktok','youtube']
function clean(m){
 if(!m || !Number.isSafeInteger(m.value) || m.value < 0 || m.value > 1e11 ||
    !/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(m.at) ||
    !Number.isFinite(Date.parse(m.at)) || Date.parse(m.at)>Date.now()+60000)return null
 const data={value:m.value,at:m.at}
 if(m.rounded===true)data.rounded=true
 if(Number.isInteger(m.posts)&&m.posts>0&&m.posts<=5000)data.posts=m.posts
 return data
}
const data=JSON.parse(readFileSync(file,'utf8'))
let prior={}
try{
 const res=await fetch('https://gezcn.com/community.json?v='+Math.floor(Date.now()/60000),{
  credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(9000)
 })
 if(res.ok&&res.headers.get('content-type')?.includes('application/json')){
  const text=await res.text()
  if(text.length<4096)prior=JSON.parse(text)
 }
}catch{console.log('Previous public snapshot unavailable')}
for(const name of keys){
 for(const type of ['followers','likes']){
  const base=clean(data[name][type])
  const latest=clean(prior?.[name]?.[type])
  if(!base)throw Error('Ungültiger Ausgangswert')
  const complete=!base.posts||latest?.posts>=base.posts
  data[name][type]=complete&&latest?.at>base.at?latest:base
 }
}

const jobs={instagram,tiktok,youtube}
await Promise.all(keys.map(async name=>{
 let result
 try{result=await jobs[name]()}catch(e){
  // Never publish response bodies, redirect URLs or account details in logs.
  const reason=name==='tiktok'&&/^TikTok: [^\r\n]{1,70}$/.test(e.message)?e.message:e.name
  console.log(name,'source unavailable',reason)
 }
 const current=data[name]
 for(const key of ['followers','likes']){
  const old=current[key]
  const next=clean({
   value:key==='followers'?(result?.followers??result?.subscribers):result?.likes,
   rounded:key==='followers'?result?.approxFollowers:result?.approxLikes,
   posts:key==='likes'?result?.posts:undefined,
   at:new Date().toISOString()
  })
  // Public social previews may lag well behind a verified profile.
  // Never publish a truncated post list, an implausible drop or a new date on error.
  const missing=!next?'unavailable':next.at<=old.at?'older reading':
   old.posts&&!(next.posts>=old.posts)?'incomplete list':
   next.value<old.value*.92&&!(old.value<20&&next.value>=old.value-1)?'stale or unexpected drop':''
  if(!missing){
   current[key]=next
  }else{
   const issue=name+' '+key+' — '+missing+'; last confirmed '+old.at
   console.log((Date.now()-Date.parse(old.at)>90*60000?'::warning::':'')+issue)
  }
  console.log(name,key,current[key].value,current[key]===old?'retained':'updated',current[key].at)
 }
}))
writeFileSync(file,JSON.stringify(data,null,2)+'\n')
