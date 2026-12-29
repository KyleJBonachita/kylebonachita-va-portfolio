/* Screenshot viewer: any element with data-shots (a JSON list of image URLs) opens a lightbox. */
(() => {
  const css = `.va-shots{position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:18px;background:rgba(2,8,8,.88)}
.va-shots-frame{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:10px;width:min(1180px,100%);max-height:100%;padding:14px;color:#e6f4f1;background:#071312;border:1px solid rgba(45,212,191,.35);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.va-shots-top{display:flex;align-items:center;gap:12px;min-width:0;font:600 15px/1.3 Inter,system-ui,sans-serif}
.va-shots-top b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.va-shots-top span{font-weight:400;color:#9bb7b2;white-space:nowrap}
.va-shots-top button{display:grid;place-items:center;width:36px;height:36px;margin-left:auto;font-size:20px;color:#e6f4f1;cursor:pointer;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);border-radius:10px}
.va-shots-stage{position:relative;display:grid;place-items:center;min-height:0;overflow:hidden;background:#020808;border-radius:10px}
.va-shots-stage img{display:block;max-width:100%;max-height:68vh;object-fit:contain}
.va-shots-nav{position:absolute;top:50%;display:grid;place-items:center;width:42px;height:42px;font-size:22px;color:#fff;cursor:pointer;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.25);border-radius:50%;transform:translateY(-50%)}
.va-shots-nav.prev{left:10px}.va-shots-nav.next{right:10px}
.va-shots-thumbs{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px}
.va-shots-thumbs button{flex:none;padding:0;overflow:hidden;cursor:pointer;background:none;border:2px solid transparent;border-radius:8px;opacity:.6}
.va-shots-thumbs button.on{border-color:#2dd4bf;opacity:1}
.va-shots-thumbs img{display:block;width:110px;height:69px;object-fit:cover}
.va-shots-note{margin:0;font:13px/1.4 Inter,system-ui,sans-serif;color:#9bb7b2}`;
  let styled = false;
  const thumb = (src) => src.replace("c_limit,w_1600", "c_fill,w_220,h_138");
  function open(list, title, start = 0) {
    if (!styled) { const st = document.createElement("style"); st.textContent = css; document.head.append(st); styled = true; }
    let i = start;
    const before = document.activeElement;
    const box = document.createElement("div");
    box.className = "va-shots";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", title + ": real screenshots");
    box.innerHTML = '<div class="va-shots-frame"><div class="va-shots-top"><b></b><span></span><button type="button" aria-label="Close screenshots">×</button></div><div class="va-shots-stage"><img alt=""><button type="button" class="va-shots-nav prev" aria-label="Previous screenshot">‹</button><button type="button" class="va-shots-nav next" aria-label="Next screenshot">›</button></div><div class="va-shots-thumbs"></div><p class="va-shots-note">Captured from the real tool. Only screenshots without names, IDs or internal data are shown.</p></div>';
    box.querySelector("b").textContent = title;
    const img = box.querySelector(".va-shots-stage img");
    const thumbs = box.querySelector(".va-shots-thumbs");
    list.forEach((src, k) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Screenshot " + (k + 1)); b.innerHTML = '<img alt="" loading="lazy">'; b.querySelector("img").src = thumb(src); b.addEventListener("click", () => show(k)); thumbs.append(b); });
    if (list.length < 2) box.querySelectorAll(".va-shots-nav").forEach((b) => b.remove());
    function show(k) {
      i = (k + list.length) % list.length;
      img.src = list[i];
      img.alt = title + ": real screenshot " + (i + 1) + " of " + list.length;
      box.querySelector(".va-shots-top span").textContent = "Real screenshot " + (i + 1) + " of " + list.length;
      [...thumbs.children].forEach((b, n) => b.classList.toggle("on", n === i));
    }
    function close() { box.remove(); document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; if (before && before.focus) before.focus(); }
    function onKey(e) { if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); }
    box.addEventListener("click", (e) => { if (e.target === box) close(); });
    box.querySelector(".va-shots-top button").addEventListener("click", close);
    box.querySelector(".va-shots-nav.prev")?.addEventListener("click", () => show(i - 1));
    box.querySelector(".va-shots-nav.next")?.addEventListener("click", () => show(i + 1));
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    document.body.append(box);
    show(i);
    box.querySelector(".va-shots-top button").focus();
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-shots]");
    if (!el) return;
    e.preventDefault();
    try { open(JSON.parse(el.dataset.shots), el.dataset.shotsTitle || "Screenshots", Number(el.dataset.shotsStart) || 0); } catch { /* ignore bad data */ }
  });
})();
