(() => {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const config = window.PORTFOLIO_CONFIG || {};
  const EMAIL = config.email || "kylejosefbonachita@gmail.com";

  // Same copy protection as the main portfolio: no copying, dragging, saving or printing outside the form.
  function protectCopy() {
    const within = (event, selector) => event.target instanceof Element && event.target.closest(selector);
    const blockCopy = (event) => { if (!within(event, "input, textarea")) event.preventDefault(); };
    const blockMenu = (event) => {
      if (within(event, "input, textarea") || (within(event, "a[href]") && !within(event, "img, canvas"))) return;
      event.preventDefault();
    };
    const blockSaveAndPrint = (event) => {
      if ((event.ctrlKey || event.metaKey) && ["s", "p"].includes((event.key || "").toLowerCase())) event.preventDefault();
    };
    [["copy", blockCopy], ["cut", blockCopy], ["dragstart", blockCopy], ["contextmenu", blockMenu], ["keydown", blockSaveAndPrint]]
      .forEach(([type, listener]) => document.addEventListener(type, listener));
  }

  // Intro screen once per visit, then the hero animates in.
  function boot(onReady) {
    const preloader = document.querySelector(".preloader");
    if (!root.classList.contains("is-booting")) {
      preloader?.remove();
      onReady();
      return;
    }
    window.setTimeout(() => preloader?.classList.add("is-leaving"), 1700);
    window.setTimeout(() => {
      root.classList.remove("is-booting");
      try { sessionStorage.setItem("va-booted", "1"); } catch (error) { /* storage unavailable */ }
      preloader?.remove();
      onReady();
    }, 2300);
  }

  // Typed roles, like the main portfolio's hero title.
  function typedRoles(hero) {
    const typed = hero.querySelector(".typed-text");
    const value = typed?.querySelector(".typed-value");
    if (!typed || !value) return;
    const roles = (typed.dataset.roles || "").split("|").filter(Boolean);
    if (reducedMotion || roles.length < 2) return;
    let word = 0;
    let char = 0;
    let deleting = false;
    let timer = 0;
    let inView = true;
    value.textContent = "";
    const tick = () => {
      timer = 0;
      if (!inView) return;
      const current = roles[word];
      char += deleting ? -1 : 1;
      value.textContent = current.slice(0, char);
      let delay = deleting ? 55 : 95;
      if (!deleting && char === current.length) {
        deleting = true;
        delay = 1600;
      } else if (deleting && char === 0) {
        deleting = false;
        word = (word + 1) % roles.length;
        delay = 420;
      }
      timer = window.setTimeout(tick, delay);
    };
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !timer) timer = window.setTimeout(tick, 260);
    }, { threshold: 0.05 }).observe(hero);
  }

  // Floating pill menu: appears after the hero and slides its highlight to the section on screen.
  function navigation() {
    const nav = document.querySelector(".site-nav");
    const pill = nav?.querySelector(".nav-pill");
    const indicator = nav?.querySelector(".nav-indicator");
    if (!nav || !pill || !indicator) return;
    const links = [...pill.querySelectorAll(".nav-link")];
    let active = "home";
    let visible = false;
    let frame = 0;

    const measure = () => {
      const link = links.find((item) => item.dataset.nav === active);
      if (!link) return;
      indicator.style.width = `${link.offsetWidth}px`;
      indicator.style.height = `${link.offsetHeight}px`;
      indicator.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
      indicator.classList.add("is-ready");
    };
    const setActive = (id) => {
      if (!id || id === active) return;
      active = id;
      links.forEach((link) => {
        const current = link.dataset.nav === id;
        link.classList.toggle("active", current);
        if (current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      measure();
    };
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const height = window.innerHeight;
      const next = visible ? y > height * 0.25 : y > height * 0.4;
      if (next !== visible) {
        visible = next;
        nav.classList.toggle("is-visible", visible);
        if (visible) window.requestAnimationFrame(measure);
      }
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    links[0]?.classList.add("active");
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { onScroll(); measure(); });

    const sections = [...document.querySelectorAll("[data-section]")];
    const inBand = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => (entry.isIntersecting ? inBand.add(entry.target.id) : inBand.delete(entry.target.id)));
      const current = sections.filter((section) => inBand.has(section.id)).pop();
      if (current) setActive(current.dataset.navTarget || current.id);
    }, { rootMargin: "-30% 0px -60% 0px", threshold: 0 });
    sections.forEach((section) => observer.observe(section));
    if (document.fonts?.ready) document.fonts.ready.then(measure);
  }

  // Reveal on scroll, and pause decorative loops in sections that are off screen.
  function observeSections() {
    const scopes = [...document.querySelectorAll("[data-section], [data-loop-scope]")];
    const screenObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle("is-onscreen", entry.isIntersecting));
    }, { rootMargin: "10% 0px 10% 0px" });
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    scopes.forEach((scope) => screenObserver.observe(scope));
    document.querySelectorAll(".reveal, .reveal-card").forEach((element) => revealObserver.observe(element));
  }

  // Experience timeline: the line fills in as you scroll, lighting each role it reaches.
  function timeline() {
    const element = document.querySelector(".timeline");
    const progress = element?.querySelector(".timeline-line");
    if (!element || !progress) return;
    const items = [...element.querySelectorAll(".timeline-item")];
    let frame = 0;
    let visible = false;
    let offsets = [];
    const measure = () => { offsets = items.map((item) => item.offsetTop + 70); };
    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const line = window.innerHeight * 0.62 - rect.top;
      const ratio = reducedMotion ? 1 : Math.min(1, Math.max(0, line / rect.height));
      const reached = ratio * rect.height;
      progress.style.setProperty("--fill", ratio.toFixed(4));
      items.forEach((item, index) => item.classList.toggle("is-reached", offsets[index] <= reached));
    };
    const onScroll = () => { if (visible && !frame) frame = window.requestAnimationFrame(update); };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) onScroll();
    }, { rootMargin: "20% 0px 20% 0px" }).observe(element);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { measure(); onScroll(); });
    measure();
    update();
  }

  // Filter buttons for the project cards and the tool grid.
  function filters(groupSelector, itemSelector, countSelector, noun) {
    const group = document.querySelector(groupSelector);
    if (!group) return;
    const section = group.closest("section");
    const items = [...section.querySelectorAll(itemSelector)];
    const count = section.querySelector(countSelector);
    const buttons = [...group.querySelectorAll(".filter-btn")];
    let timer = 0;
    const matches = (item, value) => value === "all" || item.dataset.category === value;
    const show = (value) => {
      let index = 0;
      items.forEach((item) => {
        const visible = matches(item, value);
        item.hidden = !visible;
        item.classList.remove("is-hiding");
        if (visible) {
          item.style.setProperty("--i", String(Math.min(index, 14)));
          index += 1;
          if (!reducedMotion) {
            item.style.animation = "none";
            void item.offsetWidth;
            item.style.animation = "";
          }
        }
      });
      if (count) count.textContent = `Showing ${index} ${noun}`;
    };
    buttons.forEach((button) => button.addEventListener("click", () => {
      if (button.classList.contains("active")) return;
      buttons.forEach((item) => {
        const current = item === button;
        item.classList.toggle("active", current);
        item.setAttribute("aria-pressed", String(current));
      });
      const value = button.dataset.filter;
      window.clearTimeout(timer);
      if (reducedMotion) return show(value);
      items.forEach((item) => { if (!item.hidden && !matches(item, value)) item.classList.add("is-hiding"); });
      timer = window.setTimeout(() => show(value), 220);
    }));
  }

  // Project cards follow the pointer with a soft glow, as on the main portfolio.
  function cardGlow() {
    const grid = document.querySelector(".project-grid");
    if (!grid) return;
    let frame = 0;
    grid.addEventListener("pointermove", (event) => {
      const card = event.target.closest?.(".project-card");
      if (!card || frame) return;
      const { clientX, clientY } = event;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${clientX - rect.left}px`);
        card.style.setProperty("--my", `${clientY - rect.top}px`);
      });
    });
  }

  // "What do you need help with?" dropdown, a port of the main portfolio's custom select.
  function purposeSelect() {
    const wrapper = document.querySelector(".custom-select");
    if (!wrapper) return null;
    const trigger = wrapper.querySelector(".custom-select-trigger");
    const text = wrapper.querySelector(".custom-select-text");
    const list = wrapper.querySelector(".custom-select-options");
    const options = [...list.querySelectorAll(".custom-select-option")];
    const placeholder = text.textContent;
    let open = false;
    let activeIndex = -1;
    let value = "";

    const paint = () => {
      wrapper.classList.toggle("open", open);
      wrapper.classList.toggle("has-value", Boolean(value));
      list.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
      if (open && activeIndex >= 0) trigger.setAttribute("aria-activedescendant", options[activeIndex].id);
      else trigger.removeAttribute("aria-activedescendant");
      options.forEach((option, index) => {
        option.classList.toggle("is-active", index === activeIndex);
        option.setAttribute("aria-selected", String(option.textContent.trim() === value));
      });
      text.textContent = value || placeholder;
      text.classList.toggle("placeholder", !value);
    };
    const openList = () => {
      activeIndex = Math.max(0, options.findIndex((option) => option.textContent.trim() === value));
      open = true;
      paint();
    };
    const close = () => { open = false; paint(); };
    const select = (index) => {
      value = options[index].textContent.trim();
      trigger.removeAttribute("aria-invalid");
      close();
    };
    trigger.addEventListener("click", () => (open ? close() : openList()));
    trigger.addEventListener("keydown", (event) => {
      const last = options.length - 1;
      if (!open) {
        if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
          event.preventDefault();
          openList();
        }
        return;
      }
      const keys = { ArrowDown: () => Math.min(last, activeIndex + 1), ArrowUp: () => Math.max(0, activeIndex - 1), Home: () => 0, End: () => last };
      if (keys[event.key]) {
        event.preventDefault();
        activeIndex = keys[event.key]();
        paint();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (activeIndex >= 0) select(activeIndex);
      } else if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "Tab") {
        close();
      }
    });
    options.forEach((option, index) => {
      option.addEventListener("pointerdown", (event) => event.preventDefault());
      option.addEventListener("click", () => select(index));
      option.addEventListener("pointerenter", () => { activeIndex = index; paint(); });
    });
    document.addEventListener("pointerdown", (event) => { if (open && !wrapper.contains(event.target)) close(); });
    return {
      get value() { return value; },
      invalid(state) { if (state) trigger.setAttribute("aria-invalid", "true"); else trigger.removeAttribute("aria-invalid"); },
      reset() { value = ""; activeIndex = -1; close(); },
    };
  }

  // Contact form: FormSubmit, labelled as a VA portfolio inquiry.
  function contactForm() {
    const form = document.querySelector(".contact-form");
    if (!form) return;
    const purpose = purposeSelect();
    const status = form.querySelector(".form-status");
    const button = form.querySelector(".btn-submit");
    const label = button.querySelector("span");
    const field = (name) => form.elements[name];
    const setStatus = (type, message, withEmail = false) => {
      status.className = `form-status${type ? ` is-${type}` : ""}`;
      status.textContent = message;
      if (withEmail) {
        const link = document.createElement("a");
        link.href = `mailto:${EMAIL}`;
        link.textContent = "Open email";
        status.append(" ", link);
      }
    };
    const mark = (name, bad) => {
      const input = field(name);
      input.closest(".form-group").classList.toggle("has-error", bad);
      if (bad) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    };
    let sending = false;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (sending) return;
      const values = { name: field("name").value.trim(), email: field("email").value.trim(), message: field("message").value.trim() };
      const errors = {
        name: !values.name,
        email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email),
        message: values.message.length < 10,
        purpose: !purpose?.value,
      };
      ["name", "email", "message"].forEach((name) => mark(name, errors[name]));
      form.querySelector(".form-group-select").classList.toggle("has-error", errors.purpose);
      purpose?.invalid(errors.purpose);
      const problems = Object.keys(errors).filter((key) => errors[key]);
      if (problems.length) {
        setStatus("error", problems.length === 1 && errors.message ? "Please write a message of at least 10 characters." : "Please complete every field with a valid email address.");
        return;
      }
      if (!config.formEndpoint) {
        setStatus("error", `Unable to send right now. You can email me directly at ${EMAIL}.`, true);
        return;
      }
      const data = new FormData();
      data.append("name", values.name);
      data.append("email", values.email);
      data.append("purpose", purpose.value);
      data.append("message", values.message);
      data.append("source", "VA portfolio");
      data.append("_subject", `VA Portfolio Inquiry: ${purpose.value}`);
      data.append("_captcha", "false");
      data.append("_template", "table");
      data.append("_honey", field("_honey").value || "");
      sending = true;
      button.disabled = true;
      form.setAttribute("aria-busy", "true");
      label.textContent = "Sending…";
      setStatus("info", "Sending your message… this can take up to a minute.");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 60000);
      try {
        const response = await fetch(config.formEndpoint, { method: "POST", headers: { Accept: "application/json" }, body: data, signal: controller.signal });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || String(result.success) === "false") throw new Error(result.message || "Form submission failed.");
        setStatus("success", "Message sent successfully! I’ll get back to you soon.");
        form.reset();
        purpose.reset();
      } catch (error) {
        if (error.name === "AbortError") setStatus("error", `This is taking longer than usual, so your message may still arrive. If you don’t hear back soon, email me at ${EMAIL}.`, true);
        else setStatus("error", `Unable to send right now. You can email me directly at ${EMAIL}.`, true);
      } finally {
        window.clearTimeout(timeout);
        sending = false;
        button.disabled = false;
        form.removeAttribute("aria-busy");
        label.textContent = "Send Message";
      }
    });
  }

  function start() {
    protectCopy();
    const year = document.querySelector("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());
    const hero = document.querySelector(".hero");
    boot(() => {
      hero?.classList.add("is-ready");
      if (hero) typedRoles(hero);
    });
    navigation();
    observeSections();
    timeline();
    filters(".project-filters", ".project-card", "[data-project-count]", "projects");
    filters(".tool-filters", ".skill-card", "[data-tool-count]", "tools");
    cardGlow();
    contactForm();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
