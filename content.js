(() => {
  const api = globalThis.browser ?? chrome;
  function downloadIcon() {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    const attributes = {
      width: "17", height: "17", viewBox: "0 0 24 24", fill: "none",
      stroke: "currentColor", "stroke-width": "2", "aria-hidden": "true"
    };
    for (const [name, value] of Object.entries(attributes)) svg.setAttribute(name, value);
    const path = document.createElementNS(namespace, "path");
    path.setAttribute("d", "M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5");
    svg.append(path);
    return svg;
  }
  function tweetId(node, article) {
    const direct = node.closest('a[href*="/status/"]')?.getAttribute("href");
    if (direct) return direct.match(/\/status\/(\d+)/)?.[1];
    const timed = article.querySelector('a[href*="/status/"] time')?.closest("a")?.getAttribute("href");
    return (timed ?? location.pathname).match(/\/status\/(\d+)/)?.[1];
  }

  function addButton(host, media, kind) {
    if (!host || host.querySelector(":scope > .fleche-media")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fleche-media";
    const label = kind === "photo" ? "Télécharger la photo" : "Télécharger la vidéo";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.replaceChildren(downloadIcon());
    if (getComputedStyle(host).position === "static") host.classList.add("fleche-media-anchor");
    host.append(button);
    button.addEventListener("click", async event => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled) return;
      button.disabled = true;
      button.textContent = "…";
      try {
        const article = media.closest("article");
        const id = article && tweetId(media, article);
        if (!id) throw new Error("Publication introuvable.");
        const result = await api.runtime.sendMessage({
          action: "download", id, kind, source: media.currentSrc || media.src || ""
        });
        if (!result?.ok) throw new Error(result?.error || "Téléchargement impossible.");
        button.textContent = "✓";
        button.title = "Téléchargement lancé";
      } catch (error) {
        button.textContent = "!";
        button.title = error.message;
        const status = document.createElement("span");
        status.className = "fleche-media-status";
        status.setAttribute("role", "status");
        status.textContent = error.message;
        host.append(status);
        setTimeout(() => status.remove(), 3500);
      }
      setTimeout(() => {
        button.replaceChildren(downloadIcon());
        button.title = label;
        button.disabled = false;
      }, 1800);
    });
  }

  function scan() {
    for (const video of document.querySelectorAll("article video")) {
      addButton(video.closest('[data-testid="videoPlayer"]') || video.parentElement, video, "video");
    }
    for (const player of document.querySelectorAll('article [data-testid="videoPlayer"]')) {
      if (!player.querySelector("video")) addButton(player, player, "video");
    }
    for (const img of document.querySelectorAll('article [data-testid="tweetPhoto"] img[src*="pbs.twimg.com/media/"]')) {
      const host = img.closest('[data-testid="tweetPhoto"]');
      if (!host.closest('[data-testid="videoPlayer"], [data-testid="videoComponent"]')) addButton(host, img, "photo");
    }
  }

  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; scan(); });
  }).observe(document.body, {childList: true, subtree: true});
  scan();
})();
