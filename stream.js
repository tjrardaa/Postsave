import { parsePlaylist, streamUrl } from "./hls.mjs";

const api = globalThis.browser ?? chrome;
const status = document.getElementById("status");
const progress = document.getElementById("progress");

async function get(url) {
  const response = await fetch(url, {
    credentials: "omit", redirect: "error", signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error("X a refusé le téléchargement (" + response.status + ").");
  return response;
}

async function start() {
  const params = new URLSearchParams(location.hash.slice(1));
  const id = params.get("id");
  let url = streamUrl(params.get("url"));
  if (!/^\d{1,20}$/.test(id)) throw new Error("Publication introuvable.");
  let media = await parsePlaylist(await (await get(url)).text(), url);
  if (media.variant) {
    url = media.variant;
    media = parsePlaylist(await (await get(url)).text(), url);
  }
  if (!media.segments) throw new Error("Liste de segments introuvable.");
  progress.max = media.segments.length;
  progress.value = 0;
  let bytes = 0;
  const parts = [];
  for (const segment of media.segments) {
    const part = await (await get(segment)).blob();
    bytes += part.size;
    if (bytes > 512 * 1024 * 1024) throw new Error("Le flux dépasse la limite de 512 Mio.");
    parts.push(part);
    progress.value = parts.length;
    status.textContent = "Segments récupérés : " + parts.length + " / " + media.segments.length;
  }
  const mime = media.extension === "mp4" ? "video/mp4" : "video/mp2t";
  const blobUrl = URL.createObjectURL(new Blob(parts, {type: mime}));
  try {
    await api.downloads.download({url: blobUrl, filename: "x-" + id + "." + media.extension});
  } catch (error) {
    URL.revokeObjectURL(blobUrl);
    throw error;
  }
  status.textContent = "Fichier envoyé au gestionnaire de téléchargements du navigateur.";
}

start().catch(error => {
  status.textContent = error.message;
  progress.hidden = true;
});
