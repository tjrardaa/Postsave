const api = globalThis.browser ?? chrome;
const allowedSites = new Set(["x.com", "www.x.com", "twitter.com", "www.twitter.com"]);

function mediaUrl(value, host) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === host && !url.port &&
      !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

async function download(message) {
  const { id, kind, source } = message;
  if (!/^\d{1,20}$/.test(id)) throw new Error("Publication introuvable.");
  if (kind === "photo") {
    const url = mediaUrl(source, "pbs.twimg.com");
    if (!url || !url.pathname.startsWith("/media/")) throw new Error("Photo introuvable.");
    const format = url.searchParams.get("format") || url.pathname.split(".").pop().toLowerCase();
    const extension = ["jpg", "jpeg", "png", "webp", "gif"].includes(format) ? format : "jpg";
    url.searchParams.set("name", "orig");
    const basename = url.pathname.split("/").pop().replace(/\.[a-z]+$/i, "").replace(/[^\w-]/g, "");
    return api.downloads.download({url: url.href, filename: `x-${id}-${basename}.${extension}`});
  }
  if (kind !== "video") throw new Error("Type de média inconnu.");
  const params = new URLSearchParams({
    id, lang: "en", token: ((Number(id) / 1e15) * Math.PI).toString(36).replace(/[0.]/g, "")
  });
  const visible = mediaUrl(source, "video.twimg.com");
  let variants = [];
  try {
    const response = await fetch("https://cdn.syndication.twimg.com/tweet-result?" + params, {
      credentials: "omit", signal: AbortSignal.timeout(12000)
    });
    if (response.ok) {
      const post = await response.json();
      const sets = (post.mediaDetails ?? []).map(media => media.video_info?.variants ?? [])
        .filter(group => group.length);
      const mediaId = visible?.pathname.match(/^\/(?:amplify_video|ext_tw_video|tweet_video)\/([^/]+)/)?.[1];
      const selected = mediaId && sets.find(group => group.some(item =>
        mediaUrl(item.url ?? item.src, "video.twimg.com")?.pathname.split("/")[2] === mediaId));
      variants = selected || (sets.length === 1 ? sets[0] : sets.length === 0 ? post.video?.variants ?? [] : []);
    }
  } catch {
    // The player may already expose a usable public media URL.
  }
  const sources = variants.map(variant => ({
    url: mediaUrl(variant.url ?? variant.src, "video.twimg.com"),
    bitrate: Number(variant.bitrate) || 0
  })).filter(item => item.url);
  if (visible) sources.push({url: visible, bitrate: 0});
  sources.sort((a, b) => b.bitrate - a.bitrate);
  const mp4 = sources.find(item => /\.mp4$/i.test(item.url.pathname));
  if (mp4) return api.downloads.download({url: mp4.url.href, filename: `x-${id}.mp4`});
  const hls = sources.find(item => /\.m3u8$/i.test(item.url.pathname));
  if (!hls) throw new Error("Vidéo introuvable. Ouvre la publication et réessaie.");
  const query = new URLSearchParams({id, url: hls.url.href});
  return api.tabs.create({url: api.runtime.getURL("stream.html") + "#" + query});
}

api.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.action !== "download" || !sender.url || !allowedSites.has(new URL(sender.url).hostname)) return false;
  download(message).then(() => reply({ok: true}), error => reply({error: error.message}));
  return true;
});
