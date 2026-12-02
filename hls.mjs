export function streamUrl(value, base) {
  const url = new URL(value, base);
  if (url.protocol !== "https:" || url.host !== "video.twimg.com" || url.username || url.password) {
    throw new Error("Adresse vidéo non prise en charge.");
  }
  return url.href;
}

function attribute(line, name) {
  const value = line.slice(line.indexOf(":") + 1);
  return value.match(new RegExp("(?:^|,)" + name + '=(?:"([^"]*)"|([^,]*))'))?.slice(1).find(item => item !== undefined);
}

export function parsePlaylist(body, url) {
  const lines = body.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines[0] !== "#EXTM3U") throw new Error("Liste vidéo illisible.");
  const variants = [];
  const separateAudio = new Set(lines.filter(line => line.startsWith("#EXT-X-MEDIA:") &&
    attribute(line, "TYPE") === "AUDIO" && attribute(line, "URI")).map(line => attribute(line, "GROUP-ID")));
  for (const [index, line] of lines.entries()) {
    if (!line.startsWith("#EXT-X-STREAM-INF:")) continue;
    const uri = lines[index + 1];
    if (!uri || uri.startsWith("#")) continue;
    const resolution = attribute(line, "RESOLUTION")?.split("x").map(Number);
    variants.push({
      url: streamUrl(uri, url),
      pixels: resolution ? resolution[0] * resolution[1] : 0,
      bandwidth: Number(attribute(line, "BANDWIDTH")) || 0,
      separateAudio: separateAudio.has(attribute(line, "AUDIO"))
    });
  }
  if (variants.length) {
    const best = variants.filter(variant => !variant.separateAudio)
      .sort((a, b) => b.pixels - a.pixels || b.bandwidth - a.bandwidth)[0];
    if (!best) throw new Error("Ce flux utilise des pistes audio et vidéo séparées.");
    return {variant: best.url};
  }
  if (!lines.includes("#EXT-X-ENDLIST")) throw new Error("Les vidéos en direct ne sont pas prises en charge.");
  if (lines.some(line => line.startsWith("#EXT-X-KEY:") && attribute(line, "METHOD") !== "NONE")) {
    throw new Error("Ce flux est chiffré.");
  }
  if (lines.some(line => /^#EXT-X-(BYTERANGE|DISCONTINUITY|GAP)(:|$)/.test(line))) {
    throw new Error("Ce flux utilise des segments incompatibles.");
  }
  const maps = lines.filter(line => line.startsWith("#EXT-X-MAP:"));
  if (maps.length > 1 || maps.some(line => attribute(line, "BYTERANGE") || !attribute(line, "URI"))) {
    throw new Error("Ce flux utilise une initialisation incompatible.");
  }
  const segments = lines.filter(line => !line.startsWith("#")).map(line => streamUrl(line, url));
  if (!segments.length) throw new Error("Aucun segment vidéo trouvé.");
  if (maps.length && lines.indexOf(maps[0]) > lines.findIndex(line => !line.startsWith("#"))) {
    throw new Error("Initialisation du flux manquante.");
  }
  return {
    extension: maps.length ? "mp4" : "ts",
    segments: maps.length ? [streamUrl(attribute(maps[0], "URI"), url), ...segments] : segments
  };
}
