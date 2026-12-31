// The published shop buttons are the source of the affiliate URLs.
// Only these three destinations may be used. Never forward visitor input.
export const shortLinks=[
 {slug:'esstisch',id:'bodahl-colorado',title:'Esstisch Bodahl Colorado',
  shop:'Massive Naturmöbel',section:'esstisch',path:'/esstisch-colorado.html'},
 {slug:'angebote',id:'bodahl-angebote',title:'Reduzierte Tische und Stühle von Bodahl',
  shop:'Massive Naturmöbel',section:'esstisch',path:'/typenprogramme/bod/aktion.html'},
 {slug:'insel',id:'homary-island',title:'Unsere Ankleideinsel von Homary',
  shop:'Homary',section:'homary'}
]

function getTarget(html,link){
 const anchors=[...html.matchAll(/<a\b[^>]*>/g)].map(m=>m[0])
  .filter(a=>a.includes(' id="'+link.id+'"'))
 const source=anchors[0]?.match(/\shref="([^"]+)"/)?.[1]?.replaceAll('&amp;','&')
 if(anchors.length!==1||!source||!anchors[0].includes('sponsored')){
  throw Error('Eindeutigen Partnerlink prüfen: '+link.id)
 }
 const expected=link.path
  ?'https://t.adcell.com/click.php?bid=273221-167197&param0='+encodeURIComponent('https://massive-naturmoebel.de'+link.path)
  :'https://homary.pxf.io/gezcn-insel'
 if(source!==expected)throw Error('Partnerkennung oder Produktziel prüfen: '+link.id)
 return source
}

export function renderShortcut(home,link,escape){
 const url=escape(getTarget(home,link))
 const title=escape(link.title),shop=escape(link.shop)
 return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="strict-origin">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'">
<title>${title} · GEZCN</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="GEZCN">
<meta property="og:title" content="${title}">
<meta property="og:description" content="Werbung · Affiliate-Link zu ${shop}. Bei einem Kauf kann ich eine Provision erhalten.">
<meta property="og:url" content="https://gezcn.com/${link.slug}/">
<meta property="og:image" content="https://gezcn.com/gezcn-home-interior.jpg">
<link rel="icon" href="/favicon.svg">
<style>
body{display:grid;place-items:center;min-height:100vh;min-height:100svh;margin:0;background:#faf8f3;color:#30251e;text-align:center;font:16px/1.5 system-ui,sans-serif}
main{max-width:28rem;padding:1.5rem}header{font:1.7rem Georgia,serif;letter-spacing:.1em}
small{display:block;color:#805132;margin:2.4rem 0 1rem;letter-spacing:.08em;text-transform:uppercase;font-size:.73rem}
h1{font:normal clamp(1.9rem,7vw,2.7rem)/1.08 Georgia,serif;text-wrap:balance;margin:0 0 1.2rem}
a{color:inherit;text-underline-offset:.2em}#partner{display:block;background:#38271f;color:white;text-decoration:none;padding:1rem;border-radius:.5rem}
p,footer{font-size:.875rem;color:#685949}footer{margin-top:2rem;display:flex;flex-wrap:wrap;justify-content:center;gap:1rem}
</style>
</head>
<body>
<main>
<header>GEZCN</header>
<small>Werbung · Affiliate-Link</small>
<h1>${title}</h1>
<p>Du wirst zu ${shop} weitergeleitet.</p>
<a id="partner" rel="sponsored nofollow" href="${url}">Weiter zu ${shop} →</a>
<p>Wenn du über diesen Link einkaufst, kann ich eine Provision erhalten.</p>
<footer><a href="/#${link.section}">Zur Übersicht</a><a href="/impressum.html">Impressum</a><a href="/datenschutz.html">Datenschutz</a></footer>
</main>
<script>
// Keep link previews and prerendered pages from generating affiliate clicks.
function redirect(){
 if(document.visibilityState!=='visible'||document.prerendering||window.top!==window.self)return
 document.removeEventListener('visibilitychange',redirect)
 document.removeEventListener('prerenderingchange',redirect)
 location.replace(document.getElementById('partner').href)
}
document.addEventListener('visibilitychange',redirect)
document.addEventListener('prerenderingchange',redirect)
redirect()
</script>
</body>
</html>
`
}
