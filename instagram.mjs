// Public GEZCN posts. Register new Instagram shortcodes here.
const posts = [
  'reel/DhdU292pR2y', 'reel/Dhcrm20Biil', 'reel/DhapBXLJOUF',
  'p/DhagCmnpb7H', 'reel/DhaFnYohVRo', 'reel/DhLfgsIJv5u',
  'reel/DhLVu3epOOZ', 'reel/DhLHsHqptui', 'reel/DhKvu_ZBWlM',
  'reel/DhIBK2uJsgn', 'reel/DhGmyqCpBkm', 'reel/Dhf-BhdJ3LN'
]
const base = 'https://www.instagram.com/'
const account = 'gezcnn'

async function read(path) {
  const response = await fetch(base + path, {
    credentials: 'omit', redirect: 'manual', signal: AbortSignal.timeout(10000),
    headers: { Accept: 'text/html', 'Accept-Language': 'en-US' }
  })
  if (response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
    await response.body?.cancel()
    throw Error('Instagram HTTP '+response.status)
  }
  const decoder = new TextDecoder()
  let html = '', size = 0
  for await (const chunk of response.body) {
    if ((size += chunk.length) > 2 * 1024 * 1024) throw Error('Instagram response too large')
    html += decoder.decode(chunk, { stream: true })
  }
  return (html + decoder.decode()).replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
}

function count(raw) {
  if (!raw || !/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)$/.test(raw)) return null
  const n = Number(raw.replaceAll(',', ''))
  return Number.isSafeInteger(n) ? n : null
}

function profile(html) {
  const meta = new Map()
  for (const [tag] of html.matchAll(/<meta\b[^>]+>/gi)) {
    const key = tag.match(/\sproperty=["']og:(url|description)["']/i)?.[1]
    if (!key) continue
    if (meta.has(key)) return null
    meta.set(key, tag.match(/\scontent=["']([^"']*)/i)?.[1])
  }
  if (meta.get('url') !== base + account + '/') return null
  return count(meta.get('description')?.match(/^([\d,]+)\s+followers?\s*,/i)?.[1])
}

function likes(html, post) {
  const author = html.match(/<span\b[^>]*\sclass=["']UsernameText["'][^>]*>\s*([^<]+)<\/span>/i)
  if (author?.[1].trim().toLowerCase() !== account) return null
  const values = new Set()
  for (const [, attrs, text] of html.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/gi)) {
    if (!/\sdata-log-event=["']likeCountClick["']/i.test(attrs) ||
        /\s(?:hidden\b|aria-hidden=["']true["'])/i.test(attrs)) continue
    const href = attrs.match(/\shref=["']([^"'?#]+)/i)?.[1]
    if (href !== base + post + '/' && href !== '/' + post + '/') continue
    const label = text.replace(/&(?:nbsp|#160|#xa0);/gi, ' ').trim()
    const value = count(label.match(/^([\d,]+)\s+likes?$/i)?.[1])
    if (value !== null) values.add(value)
  }
  return values.size === 1 ? [...values][0] : null
}

export async function instagram() {
  let total = 0, measuredPosts = 0, publicFollowers = null
  // The profile and embedded posts are independent measurements.
  try { publicFollowers = profile(await read(account + '/')) }
  catch (e) { console.log('Instagram profile unavailable', /^Instagram HTTP \d{3}$/.test(e.message)?e.message:e.name) }
  try {
    // The first embed is the availability check. Stop on any incomplete card,
    // login page, redirect, limit or timeout; never publish a partial sum.
    for (const post of posts) {
      const n = likes(await read(post + '/embed/'), post)
      if (n === null || !Number.isSafeInteger(total + n)) break
      total += n
      measuredPosts++
    }
  } catch (e) { console.log('Instagram posts unavailable', e.name) }
  if(measuredPosts!==posts.length)console.log('Instagram complete cards', measuredPosts, '/', posts.length)
  return {
    checkedAt: new Date().toISOString(),
    followers: publicFollowers,
    likes: measuredPosts === posts.length ? total : null,
    posts: posts.length, measuredPosts
  }
}
