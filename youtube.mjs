// Public GEZCN YouTube counters. Node 20+, no cookies, credentials or redirects.
// Run directly for JSON, or import youtube(). Preserve existing readings on null.
import {pathToFileURL} from 'node:url'

export const channelId = 'UCaqI29yyGX_ABJqzOWOa2Gg'
const channel = 'https://www.youtube.com/channel/' + channelId
const profile = 'https://www.youtube.com/@GEZCN'
const feed = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + channelId

function count(raw) {
  return /^(0|[1-9]\d*)$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : null
}
function unique(text, pattern) {
  const values = [...text.matchAll(pattern)]
  return values.length === 1 ? values[0][1] : null
}
function sum(videos, key) {
  if (!videos.length || videos.some(video => video[key] === null)) return null
  return count(videos.reduce((n, video) => n + video[key], 0))
}

// YouTube's public Atom feed uses a short channel ID at the root and the full
// one on each video. Reject mismatches, duplicates and partially received feeds.
export function parseFeed(xml) {
  if (!/<feed\s/.test(xml) || !/<\/feed>\s*$/.test(xml) || /<!/.test(xml)) return null
  const [head, ...chunks] = xml.split('<entry>')
  const rootId = unique(head, /<yt:channelId>([^<]+)<\/yt:channelId>/g)
  if (![channelId, channelId.slice(2)].includes(rootId) ||
      !head.includes('<uri>' + channel + '</uri>') || !chunks.length) return null
  const videos = [], seen = new Set()
  for (const chunk of chunks) {
    const entry = unique(chunk, /^([\s\S]*?)<\/entry>\s*(?:<\/feed>)?\s*$/g)
    if (!entry || unique(entry, /<yt:channelId>([^<]+)<\/yt:channelId>/g) !== channelId ||
        !entry.includes('<uri>' + channel + '</uri>')) return null
    const id = unique(entry, /<yt:videoId>([\w-]{11})<\/yt:videoId>/g)
    const published = unique(entry, /<published>([^<]+)<\/published>/g)
    if (!id || seen.has(id) || !entry.includes('<id>yt:video:' + id + '</id>') ||
        !Number.isFinite(Date.parse(published))) return null
    seen.add(id)
    const views = count(unique(entry, /<media:statistics\s[^>]*?\bviews="(\d+)"/g))
    // media:starRating.count is a rating count, not a documented likeCount.
    const ratings = count(unique(entry, /<media:starRating\s[^>]*?\bcount="(\d+)"/g))
    videos.push({id, published: new Date(published).toISOString(), views, ratings})
  }
  return {videos, feedViews: sum(videos, 'views'), feedRatings: sum(videos, 'ratings')}
}

// Read the page's public labels as JSON. No script execution or internal API.
function publicLabels(html) {
  const encoded = unique(html, /<script\b[^>]*>\s*var ytInitialData\s*=\s*(\{[^<]*\})\s*;?\s*<\/script>/g)
  if (!encoded) return null
  try { return JSON.parse(encoded) } catch { return null }
}

// Only the public channel header. Never search descriptions, comments, related
// channels or scripts for arbitrary numbers. Ignore compact/rounded counts.
export function parseChannel(html) {
  const data = publicLabels(html)
  const meta = data?.metadata?.channelMetadataRenderer
  if (meta?.externalId !== channelId || meta.channelUrl !== channel) return null
  const header = data.header
  const rows = header?.pageHeaderRenderer?.content?.pageHeaderViewModel?.metadata?.contentMetadataViewModel?.metadataRows
  const labels = [header?.c4TabbedHeaderRenderer?.subscriberCountText?.simpleText]
  if (Array.isArray(rows)) {
    for (const row of rows) {
      if (Array.isArray(row?.metadataParts)) {
        for (const part of row.metadataParts) labels.push(part?.text?.content)
      }
    }
  }
  return subscriberCount(labels)
}

function subscriberCount(labels) {
  const values = new Set()
  for (const label of labels) {
    if (typeof label !== 'string') continue
    const match = label.trim().match(/^(\d+)\s+(?:subscribers?|Abonnent(?:en)?|Abos?)$/i)
    if (match) values.add(count(match[1]))
    if (/^(?:no subscribers|keine (?:Abonnenten|Abos))$/i.test(label.trim())) values.add(0)
  }
  return values.size === 1 ? [...values][0] : null
}

// For IDs from the verified feed only. Require a single public VideoObject
// and matching author, channel ID, video ID and canonical URL on its watch page.
export function parseWatch(html, id) {
  if (!/^[\w-]{11}$/.test(id)) return null
  const canonical = unique(html, /<link rel="canonical" href="([^"]+)">/g)
  if (!['https://www.youtube.com/shorts/' + id, 'https://www.youtube.com/watch?v=' + id].includes(canonical)) return null
  const object = unique(html, /<div id="watch7-content" [^>]*itemid="([^"]+)" itemtype="https?:\/\/schema\.org\/VideoObject">/g)
  if (object !== canonical) return null
  const start = html.indexOf('<div id="watch7-content"')
  const end = html.indexOf('<meta itemprop="uploadDate"', start)
  if (end < start || end - start > 100_000) return null
  const video = html.slice(start, end)
  if (unique(video, /<meta itemprop="identifier" content="([^"]+)">/g) !== id ||
      !/<span itemprop="author"[^>]*>\s*<link itemprop="url" href="https?:\/\/www\.youtube\.com\/@GEZCN">/.test(video)) return null
  const sections = publicLabels(html)?.contents?.twoColumnWatchNextResults?.results?.results?.contents
  if (!Array.isArray(sections)) return null
  const owners = sections.map(section => section?.videoSecondaryInfoRenderer?.owner?.videoOwnerRenderer).filter(Boolean)
  if (owners.length !== 1 || owners[0].navigationEndpoint?.browseEndpoint?.browseId !== channelId) return null
  const subscribers = subscriberCount([owners[0].subscriberCountText?.simpleText])
  // Match exactly one LikeAction pair. WatchAction and starRating are unrelated.
  const likes = count(unique(video, /<div itemprop="interactionStatistic" itemscope itemtype="https?:\/\/schema\.org\/InteractionCounter">\s*<meta itemprop="interactionType" content="https?:\/\/schema\.org\/LikeAction">\s*<meta itemprop="userInteractionCount" content="(\d+)">\s*<\/div>/g))
  return {likes, subscribers}
}

async function read(url, mime, parse) {
  try {
    const response = await fetch(url, {redirect:'error', credentials:'omit', signal:AbortSignal.timeout(12000)})
    const source=url===profile?'channel':url===feed?'feed':'video'
    if (response.status !== 200 || !mime.test(response.headers.get('content-type') || '')) {
      console.error('YouTube',source,'HTTP',response.status)
      await response.body?.cancel()
      return null
    }
    const text = await response.text()
    const result=text.length <= 8_000_000 ? parse(text) : null
    if(result==null)console.error('YouTube',source,'no confirmed public metrics')
    return result
  } catch (e) { console.error('YouTube unavailable',e.name);return null }
}

export async function youtube() {
  const [profileCount, stats] = await Promise.all([
    read(profile, /^text\/html\b/i, parseChannel),
    read(feed, /^(?:application\/(?:atom\+)?xml|text\/xml)\b/i, parseFeed)
  ])
  const counts = new Set()
  const posts = stats?.videos.length ?? null
  // A full feed can omit older uploads. Do not claim a lifetime sum then.
  const complete = posts !== null && posts < 15
  if (complete) {
    for (const video of stats.videos) {
      const data = await read('https://www.youtube.com/watch?v=' + video.id, /^text\/html\b/i,
        html => parseWatch(html, video.id))
      video.likes = data?.likes ?? null
      if (data?.subscribers != null) counts.add(data.subscribers)
    }
  }
  const subscribers = profileCount ?? (counts.size === 1 ? [...counts][0] : null)
  return {
    channelId, checkedAt:new Date().toISOString(), subscribers, posts,
    likes:complete ? sum(stats.videos, 'likes') : null,
    videos:stats?.videos ?? null, feedViews:stats?.feedViews ?? null, feedRatings:stats?.feedRatings ?? null
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await youtube()
  console.log(JSON.stringify(result))
  if (result.subscribers === null && result.videos === null) process.exitCode = 1
}
