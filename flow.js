(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll progress bar across the top, like the main portfolio.
  function initProgress() {
    let bar = document.querySelector(".scroll-progress");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "scroll-progress va-progress";
      bar.setAttribute("aria-hidden", "true");
      document.body.prepend(bar);
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty("--progress", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : "0");
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  }

  // Case study pages keep "Projects" lit in their menu.
  function initCaseMenu() {
    document.querySelectorAll(".site-header .site-nav a[href*='#projects']").forEach((link) => link.classList.add("is-active"));
  }

  // Background: threads of light that drift like slow waves, with small lights travelling along them.
  // The main portfolio floats green particles; this site draws flowing teal lines instead.
  function initThreads() {
    let canvas = document.querySelector("canvas.va-threads");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "va-threads va-flow";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
    }
    const context = canvas.getContext && canvas.getContext("2d");
    if (!context) return;

    const colors = [[45, 212, 191], [56, 189, 248], [251, 191, 36], [94, 234, 212]];
    const pick = () => {
      const roll = Math.random();
      return roll < 0.55 ? colors[0] : roll < 0.75 ? colors[3] : roll < 0.9 ? colors[1] : colors[2];
    };
    const random = (min, max) => min + Math.random() * (max - min);
    let width = 0;
    let height = 0;
    let threads = [];
    let glow = null;
    let frame = 0;
    let last = 0;
    let time = 0;
    let scroll = window.scrollY;
    const pointer = { x: -9999, y: -9999, strength: 0, target: 0 };

    function makeGlow() {
      const size = 48;
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = size;
      const g = sprite.getContext("2d");
      const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.18, "rgba(255, 255, 255, 0.55)");
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
      g.fillStyle = gradient;
      g.fillRect(0, 0, size, size);
      return sprite;
    }

    function tint(sprite, [r, g, b]) {
      const tinted = document.createElement("canvas");
      tinted.width = sprite.width;
      tinted.height = sprite.height;
      const t = tinted.getContext("2d");
      t.drawImage(sprite, 0, 0);
      t.globalCompositeOperation = "source-in";
      t.fillStyle = `rgb(${r}, ${g}, ${b})`;
      t.fillRect(0, 0, tinted.width, tinted.height);
      return tinted;
    }

    function build() {
      const count = Math.max(8, Math.min(16, Math.round(height / 64)));
      const base = glow || (glow = makeGlow());
      threads = Array.from({ length: count }, (_, index) => {
        const color = pick();
        const alpha = random(0.07, 0.2);
        const gradient = context.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, `rgba(${color.join(", ")}, 0)`);
        gradient.addColorStop(0.18, `rgba(${color.join(", ")}, ${alpha})`);
        gradient.addColorStop(0.82, `rgba(${color.join(", ")}, ${alpha})`);
        gradient.addColorStop(1, `rgba(${color.join(", ")}, 0)`);
        return {
          y: (index + 0.5) * (height / count) + random(-18, 18),
          depth: random(0.25, 1),
          amplitude: random(16, 54),
          k1: random(0.0022, 0.0055), k2: random(0.007, 0.013),
          w1: random(0.12, 0.34), w2: random(0.22, 0.6),
          p1: random(0, Math.PI * 2), p2: random(0, Math.PI * 2),
          width: Math.random() < 0.25 ? 1.5 : 1,
          stroke: gradient,
          sprite: tint(base, color),
          lights: Array.from({ length: Math.random() < 0.6 ? 1 : 2 }, () => ({ x: random(-40, width), speed: random(36, 110) * (Math.random() < 0.5 ? -1 : 1), size: random(14, 22) })),
        };
      });
    }

    const span = () => height + 160;
    function yAt(thread, x) {
      const drift = ((thread.y - scroll * thread.depth * 0.18) % span() + span()) % span() - 80;
      let y = drift + thread.amplitude * Math.sin(thread.k1 * x + thread.w1 * time + thread.p1)
        + thread.amplitude * 0.42 * Math.sin(thread.k2 * x - thread.w2 * time + thread.p2);
      if (pointer.strength > 0.01) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const pull = Math.exp(-(dx * dx + dy * dy) / 9000) * 26 * pointer.strength;
        y += dy > 0 ? pull : -pull;
      }
      return y;
    }

    function draw(elapsed) {
      time += elapsed;
      pointer.strength += (pointer.target - pointer.strength) * Math.min(1, elapsed * 4);
      context.clearRect(0, 0, width, height);
      context.lineJoin = "round";
      for (const thread of threads) {
        context.beginPath();
        for (let x = -20; x <= width + 20; x += 10) {
          const y = yAt(thread, x);
          if (x === -20) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.strokeStyle = thread.stroke;
        context.lineWidth = thread.width;
        context.stroke();
      }
      context.globalCompositeOperation = "lighter";
      for (const thread of threads) {
        for (const light of thread.lights) {
          light.x += light.speed * elapsed;
          if (light.x > width + 60) light.x = -60;
          if (light.x < -60) light.x = width + 60;
          const fade = Math.min(1, Math.max(0, Math.min(light.x, width - light.x) / 140));
          if (fade <= 0) continue;
          for (let step = 5; step >= 0; step -= 1) {
            const x = light.x - Math.sign(light.speed) * step * 7;
            const size = light.size * (1 - step / 7);
            context.globalAlpha = fade * (step ? 0.16 * (1 - step / 6) : 0.95);
            context.drawImage(thread.sprite, x - size / 2, yAt(thread, x) - size / 2, size, size);
          }
        }
      }
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      build();
      draw(0);
    }

    function loop(now) {
      const elapsed = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      draw(elapsed);
      frame = window.requestAnimationFrame(loop);
    }

    function setRunning(running) {
      if (reduceMotion) return;
      if (running && !frame) {
        last = 0;
        frame = window.requestAnimationFrame(loop);
      } else if (!running && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    }

    resize();
    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    });
    window.addEventListener("scroll", () => {
      scroll = window.scrollY;
      if (reduceMotion) draw(0);
    }, { passive: true });
    window.addEventListener("pointermove", (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.target = event.pointerType === "mouse" ? 1 : 0;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { pointer.target = 0; });
    document.addEventListener("visibilitychange", () => setRunning(!document.hidden));
    setRunning(true);
  }

  const start = () => {
    initThreads();
    initProgress();
    initCaseMenu();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
