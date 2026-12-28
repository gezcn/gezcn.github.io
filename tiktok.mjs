const profile = 'https://www.tiktok.com/embed/@gezcn'
const limit = 2 * 1024 * 1024

// The English profile card abbreviates larger numbers, e.g. 27.8K.
function count(label) {
  const short = /^(\d+(?:\.\d+)?)\s*([KMB])$/i.exec(label)
  let value
  if (short) {
    const scale = { K: 1000, M: 1000000, B: 1000000000 }[short[2].toUpperCase()]
    value = Math.round(Number(short[1]) * scale)
  } else if (/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(label)) {
    value = Number(label.replaceAll(',', ''))
  }
  if (!Number.isSafeInteger(value)) throw new Error('TikTok: unlesbare Zahl')
  return { value, approx: !!short }
}

function visible(html) {
  return html.replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|#160|#xa0);/gi, ' ').replace(/\s+/g, ' ').trim()
}

export function parseCard(html) {
  const card = html.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  // Both the visible username and its destination must identify our profile.
  const links = /<a\b[^>]*?\shref=(["'])https:\/\/www\.tiktok\.com\/@gezcn\/?(?:\?[^"']*)?\1[^>]*>([\s\S]*?)<\/a>/gi
  const names = [...card.matchAll(links)].filter(m => /^@?gezcn$/i.test(visible(m[2])))
  if (names.length !== 1) throw new Error('TikTok: Profil nicht eindeutig')
  const name = names[0]
  // Some card versions insert extra labels between the name and the counters.
  // Read only the visible public profile counters. No video or caption totals.
  const blocks = /<div\b[^>]*\bdata-e2e=["']creator-profile-userInfo-NumberContainer["'][^>]*>([\s\S]*?)<\/div>/gi
  const figures = [...card.matchAll(blocks)].map(match=>visible(match[1]))
  if(figures.length){
    const values = label => figures.map(x=>label.exec(x)?.[1]).filter(Boolean)
    const fans = values(/^([\d.,]+(?: ?[KMB])?) (?:Followers?|Follower:innen)$/i)
    const hearts = values(/^([\d.,]+(?: ?[KMB])?) (?:Likes?|Gefällt mir)$/i)
    if(fans.length===1 && hearts.length===1){
      const followers=count(fans[0]),likes=count(hearts[0])
      return {followers:followers.value,likes:likes.value,approxFollowers:followers.approx,approxLikes:likes.approx}
    }
    if(fans.length>1 || hearts.length>1)throw new Error('TikTok: mehrdeutige Profilzahlen')
  }
  const info = visible(card.slice(name.index + name[0].length))
  const metrics = /^([\d.,]+(?: ?[KMB])?) (?:Following|Folge ich) ([\d.,]+(?: ?[KMB])?) Followers? ([\d.,]+(?: ?[KMB])?) (?:Likes?|Gefällt mir)\b/i.exec(info)
  if (!metrics) throw new Error('TikTok: Profilzahlen fehlen')
  const followers = count(metrics[2])
  const likes = count(metrics[3])
  return { followers: followers.value, likes: likes.value, approxFollowers: followers.approx, approxLikes: likes.approx }
}

export async function tiktok() {
  const response = await fetch(profile, {
    headers: { Accept: 'text/html', 'Accept-Language': 'en-US' },
    redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(10000)
  })
  if (response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
    await response.body?.cancel()
    throw new Error('TikTok: keine Profilkarte (HTTP ' + response.status + ')')
  }
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > limit) throw new Error('TikTok: Profilkarte zu groß')
    chunks.push(chunk)
  }
  return parseCard(Buffer.concat(chunks).toString('utf8'))
}
