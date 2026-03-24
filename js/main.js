(() => {
  "use strict";

  const STORAGE_KEYS = {
    events: "eventra_events_v4",
    tasks: "eventra_tasks_v4",
    notes: "eventra_notes_v4",
    dismissAlarm: "eventra_dismiss_alarm_v4",
    focusSessions: "eventra_focus_sessions_v4",
    focusPlants: "eventra_focus_plants_v4",
    account: "eventra_account_v1",
    authUser: "eventra_auth_user_v1"
  };

  const FOCUS_CATEGORIES = [
    { key: "study", label: "Study" },
    { key: "meditate", label: "Meditation" },
    { key: "breathe", label: "Breathe" },
    { key: "focus", label: "Focus" },
    { key: "exercise", label: "Exercise" }
  ];

  const LEGACY_CATEGORY_MAP = {
    work: "focus",
    study: "study",
    wellness: "meditate",
    planning: "exercise"
  };

  const body = document.body;
  const page = body?.dataset?.page || "";
  const navbar = document.querySelector("[data-navbar]");
  const THEME_KEY = "eventra_theme";

  const getTheme = () => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") return current;
    return "light";
  };

  const applyTheme = (theme) => {
    const next = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors in private mode.
    }

    const label = next === "light" ? "Dark" : "Light";
    const icon = next === "light" ? "🌙" : "☀";

    document.querySelectorAll("[data-theme-label]").forEach((el) => {
      el.textContent = label;
    });

    document.querySelectorAll("[data-theme-icon]").forEach((el) => {
      el.textContent = icon;
    });

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", `Switch to ${label.toLowerCase()} mode`);
      btn.setAttribute("title", `Switch to ${label.toLowerCase()} mode`);
    });
  };

  const setupTheme = () => {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {
      saved = null;
    }
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    } else {
      applyTheme("light");
    }

    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const current = getTheme();
        applyTheme(current === "dark" ? "light" : "dark");
      });
    });
  };

  const safeParse = (raw, fallback) => {
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  };

  const loadCollection = (key, fallback = []) => {
    const data = safeParse(localStorage.getItem(key), fallback);
    if (fallback === null) return data;
    if (Array.isArray(fallback)) return Array.isArray(data) ? data : fallback;
    if (typeof fallback === "object" && fallback !== null) {
      return data && typeof data === "object" && !Array.isArray(data) ? data : fallback;
    }
    return fallback;
  };

  const saveCollection = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  const uid = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const toDateKey = (date) => {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const todayKey = () => toDateKey(new Date());

  const toHumanDate = (dateKey) => {
    const date = new Date(`${dateKey}T00:00:00`);
    if (Number.isNaN(date.getTime())) return dateKey;
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    }).format(date);
  };

  const toHumanTime = (timeValue) => {
    if (!timeValue) return "No time";
    const date = new Date(`2026-01-01T${timeValue}`);
    if (Number.isNaN(date.getTime())) return timeValue;
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit"
    }).format(date);
  };

  const normalizeEmail = (value) => value?.toString().trim().toLowerCase() || "";

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email);

  const getPasswordValidationError = (password) => {
    const value = String(password || "");
    if (value.length < 8) return "Password must be at least 8 characters.";
    if (!/[a-z]/.test(value) || !/[A-Z]/.test(value)) return "Password must include uppercase and lowercase letters.";
    if (!/\d/.test(value)) return "Password must include at least one number.";
    return "";
  };

  const getSignupValidationError = ({ name, email, password }) => {
    const safeName = String(name || "").trim();
    if (safeName.length < 2 || safeName.length > 60) return "Name must be between 2 and 60 characters.";
    if (!isValidEmail(email)) return "Enter a valid email address.";
    return getPasswordValidationError(password);
  };

  const getLoginValidationError = ({ email, password }) => {
    if (!isValidEmail(email)) return "Enter a valid email address.";
    if (!password) return "Enter your password.";
    return "";
  };

  const formatClock = (seconds) => {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60).toString().padStart(2, "0");
    const secs = Math.floor(safe % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const getElapsedDays = (timestamp, now = Date.now()) => {
    if (!timestamp) return 0;
    const diff = now - Number(timestamp);
    if (diff <= 0) return 0;
    return Math.floor(diff / 86400000);
  };

  const stageByGrowth = (points) => {
    const p = Number(points) || 0;
    if (p >= 36) return { idx: 5, label: "Blooming" };
    if (p >= 24) return { idx: 4, label: "Mature" };
    if (p >= 15) return { idx: 3, label: "Growing" };
    if (p >= 8) return { idx: 2, label: "Young" };
    if (p >= 3) return { idx: 1, label: "Sprout" };
    return { idx: 0, label: "Seed" };
  };

  const getTotalFocusPoints = () => {
    const storedPlants = normalizeFocusPlants(loadCollection(STORAGE_KEYS.focusPlants, {}));
    return FOCUS_CATEGORIES.reduce((sum, category) => {
      const plant = sanitizePlant(storedPlants[category.key], category.key);
      return sum + (Number(plant.totalPoints) || 0);
    }, 0);
  };

  const navPointsRaf = new WeakMap();

  const parseDisplayedPoints = (el, fallback = 0) => {
    const fromDataset = Number(el.getAttribute("data-points-value"));
    if (Number.isFinite(fromDataset)) return fromDataset;

    const text = (el.textContent || "").trim();
    const numeric = Number(text.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(numeric) ? numeric : fallback;
  };

  const animateNavPoints = (el, target) => {
    const start = parseDisplayedPoints(el, target);
    if (start === target) {
      el.textContent = `${target} pts`;
      el.setAttribute("data-points-value", String(target));
      return;
    }

    const existingRaf = navPointsRaf.get(el);
    if (existingRaf) cancelAnimationFrame(existingRaf);

    if (target > start) {
      el.classList.remove("bump");
      // Force reflow so repeated gains still replay the pulse animation.
      void el.offsetWidth;
      el.classList.add("bump");
    }

    const startedAt = performance.now();
    const delta = target - start;
    const duration = Math.min(1200, 260 + Math.abs(delta) * 48);

    const step = (ts) => {
      const progress = Math.min(1, (ts - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + delta * eased);
      el.textContent = `${current} pts`;
      el.setAttribute("data-points-value", String(current));

      if (progress < 1) {
        const id = requestAnimationFrame(step);
        navPointsRaf.set(el, id);
      } else {
        el.textContent = `${target} pts`;
        el.setAttribute("data-points-value", String(target));
        navPointsRaf.delete(el);
      }
    };

    const id = requestAnimationFrame(step);
    navPointsRaf.set(el, id);
  };

  const renderNavPoints = () => {
    const points = getTotalFocusPoints();
    document.querySelectorAll("[data-nav-points]").forEach((el) => {
      animateNavPoints(el, points);
      el.setAttribute("title", `Total focus points: ${points}`);
    });
  };

  const setYear = () => {
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = year;
    });
  };

  const setActiveNav = () => {
    document.querySelectorAll("[data-page-link]").forEach((link) => {
      if (!(link instanceof HTMLElement)) return;
      const isActive = link.dataset.pageLink === page;
      link.classList.toggle("active", isActive);
    });
  };

  const setupNav = () => {
    if (!navbar) return;

    const navToggle = navbar.querySelector(".navbar-toggler, [data-nav-toggle]");
    const navList = navbar.querySelector(".navbar-nav, [data-nav-links]");

    if (navToggle && navList) {
      navToggle.addEventListener("click", () => {
        navList.classList.toggle("open");
      });

      document.addEventListener("click", (event) => {
        if (!(event.target instanceof HTMLElement)) return;
        if (navbar.contains(event.target)) return;
        navList.classList.remove("open");
      });
    }

    const megaItems = navbar.querySelectorAll("[data-nav-mega], .nav-mega");
    const megaToggles = navbar.querySelectorAll("[data-nav-mega-toggle], .nav-mega-toggle");
    megaToggles.forEach((toggle) => {
      toggle.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const parent = toggle.closest("[data-nav-mega], .nav-mega");
        if (!parent) return;
        const next = !parent.classList.contains("open");
        megaItems.forEach((item) => item.classList.remove("open"));
        parent.classList.toggle("open", next);
      });
    });

    document.addEventListener("click", (event) => {
      if (!(event.target instanceof HTMLElement)) return;
      if (event.target.closest("[data-nav-mega], .nav-mega")) return;
      megaItems.forEach((item) => item.classList.remove("open"));
    });

    navbar.querySelectorAll("[data-nav-shortcut]").forEach((link) => {
      link.addEventListener("click", (event) => {
        const action = link.getAttribute("data-nav-shortcut") || "";
        if (!action) return;

        if (page === "tracker") {
          event.preventDefault();
          window.dispatchEvent(new CustomEvent("eventra-tracker-shortcut", { detail: { action } }));
        } else {
          sessionStorage.setItem("eventra_tracker_shortcut", action);
        }
      });
    });
  };

  const setupScrollNav = () => {
    if (!navbar) return;
    const onScroll = () => {
      navbar.classList.toggle("scrolled", window.scrollY > 18);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  };

  const setupReveal = () => {
    const revealEls = document.querySelectorAll("[data-animate]");
    if (!revealEls.length) return;

    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    document.documentElement.classList.add("js-motion");

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.16 });

    revealEls.forEach((el) => observer.observe(el));
  };

  const setupCustomCursor = () => {
    const supportsFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!supportsFinePointer || reduceMotion) return;

    const outer = document.createElement("div");
    outer.className = "cursor-ball";
    const dot = document.createElement("div");
    dot.className = "cursor-ball-dot";

    document.body.appendChild(outer);
    document.body.appendChild(dot);
    document.documentElement.classList.add("cursor-ball-enabled");

    const pos = {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2
    };
    const target = { ...pos };
    const FOLLOW_EASE = 0.45;

    let rafId = 0;
    const interactiveSelector = "a, button, .btn, [role='button'], .nav-link, .nav-mega-link, summary";

    const animate = () => {
      pos.x += (target.x - pos.x) * FOLLOW_EASE;
      pos.y += (target.y - pos.y) * FOLLOW_EASE;

      outer.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      dot.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) translate(-50%, -50%)`;
      rafId = requestAnimationFrame(animate);
    };

    document.addEventListener("mousemove", (event) => {
      target.x = event.clientX;
      target.y = event.clientY;
      outer.classList.add("is-visible");
      dot.classList.add("is-visible");
    }, { passive: true });

    document.addEventListener("mouseover", (event) => {
      const targetEl = event.target;
      if (!(targetEl instanceof Element)) return;
      outer.classList.toggle("is-active", Boolean(targetEl.closest(interactiveSelector)));
    });

    document.addEventListener("mousedown", () => {
      outer.classList.add("is-pressed");
    });

    document.addEventListener("mouseup", () => {
      outer.classList.remove("is-pressed");
    });

    document.addEventListener("mouseleave", () => {
      outer.classList.remove("is-visible", "is-active", "is-pressed");
      dot.classList.remove("is-visible");
    });

    animate();

    window.addEventListener("beforeunload", () => {
      cancelAnimationFrame(rafId);
    }, { once: true });
  };

  const setupCounters = () => {
    const counters = document.querySelectorAll("[data-count-to]");
    if (!counters.length) return;

    const animateCounter = (el) => {
      const max = Number(el.getAttribute("data-count-to") || 0);
      const suffix = el.getAttribute("data-count-suffix") || "";
      const duration = 900;
      const start = performance.now();

      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${Math.round(max * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.45 });

    counters.forEach((el) => observer.observe(el));
  };

  const setupTabs = () => {
    const wire = (btnSel, panelAttr, btnAttr) => {
      const buttons = document.querySelectorAll(btnSel);
      if (!buttons.length) return;
      buttons.forEach((button) => {
        button.addEventListener("click", () => {
          const target = button.getAttribute(btnAttr) || "";
          buttons.forEach((b) => b.classList.remove("active"));
          document.querySelectorAll(`[${panelAttr}]`).forEach((panel) => panel.classList.remove("active"));
          button.classList.add("active");
          const targetPanel = document.querySelector(`[${panelAttr}="${target}"]`);
          if (targetPanel) targetPanel.classList.add("active");
        });
      });
    };

    wire("[data-solution-target]", "data-solution-panel", "data-solution-target");
    wire("[data-stack-target]", "data-stack-panel", "data-stack-target");

    const flowButtons = document.querySelectorAll("[data-flow-target]");
    const flowProgress = document.querySelector("[data-flow-progress]");
    if (flowButtons.length) {
      flowButtons.forEach((button, index) => {
        button.addEventListener("click", () => {
          const target = button.getAttribute("data-flow-target") || "";
          flowButtons.forEach((b) => b.classList.remove("active"));
          document.querySelectorAll("[data-flow-panel]").forEach((panel) => panel.classList.remove("active"));
          button.classList.add("active");
          const panel = document.querySelector(`[data-flow-panel="${target}"]`);
          if (panel) panel.classList.add("active");
          if (flowProgress) flowProgress.style.width = `${((index + 1) / flowButtons.length) * 100}%`;
        });
      });
      if (flowProgress) flowProgress.style.width = `${(1 / flowButtons.length) * 100}%`;
    }
  };

  const setupContactForm = () => {
    const form = document.querySelector("[data-contact-form]");
    const feedback = document.querySelector("[data-form-feedback]");
    if (!form || !feedback) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(form);
      const name = fd.get("name")?.toString().trim() || "there";
      feedback.classList.remove("d-none");
      feedback.style.padding = "0.7rem";
      feedback.style.border = "1px solid rgba(121, 240, 201, 0.35)";
      feedback.style.borderRadius = "12px";
      feedback.style.background = "rgba(121, 240, 201, 0.1)";
      feedback.style.color = "#b8ffea";
      feedback.textContent = `Thanks ${name}. Request received. We'll reach out within one business day.`;
      form.reset();
    });
  };

  const initProfile = () => {
    if (page !== "profile") return;

    const pointsEl = document.querySelector("[data-profile-total-points]");
    const sessionsEl = document.querySelector("[data-profile-total-sessions]");
    const minsEl = document.querySelector("[data-profile-focus-minutes]");
    const completionEl = document.querySelector("[data-profile-completion-rate]");
    const heatmapEl = document.querySelector("[data-profile-heatmap]");
    const eventsEl = document.querySelector("[data-profile-events]");
    const tasksEl = document.querySelector("[data-profile-tasks]");
    const notesEl = document.querySelector("[data-profile-notes]");
    const nameEl = document.querySelector("[data-profile-name]");
    const emailEl = document.querySelector("[data-profile-email]");
    const authStateEl = document.querySelector("[data-profile-auth-state]");

    const events = loadCollection(STORAGE_KEYS.events, []);
    const tasks = loadCollection(STORAGE_KEYS.tasks, []);
    const notes = loadCollection(STORAGE_KEYS.notes, []);
    const sessions = loadCollection(STORAGE_KEYS.focusSessions, []).filter((s) => s && s.status === "completed");
    const account = loadCollection(STORAGE_KEYS.account, null);
    const authUser = loadCollection(STORAGE_KEYS.authUser, null);

    const totalPoints = getTotalFocusPoints();
    const totalSessions = sessions.length;
    const totalMinutes = sessions.reduce((sum, session) => sum + (Number(session.durationMin) || 0), 0);
    const completedItems = events.filter((e) => e.status === "completed").length + tasks.filter((t) => t.status === "completed").length;
    const totalTrackItems = Math.max(1, events.length + tasks.length);
    const completionRate = Math.round((completedItems / totalTrackItems) * 100);

    if (pointsEl) pointsEl.textContent = String(totalPoints);
    if (sessionsEl) sessionsEl.textContent = String(totalSessions);
    if (minsEl) minsEl.textContent = String(totalMinutes);
    if (completionEl) completionEl.textContent = `${completionRate}%`;
    if (eventsEl) eventsEl.textContent = String(events.length);
    if (tasksEl) tasksEl.textContent = String(tasks.length);
    if (notesEl) notesEl.textContent = String(notes.length);

    const activeName = authUser?.name || account?.name || "Guest User";
    const activeEmail = authUser?.email || account?.email || "Not signed in";
    if (nameEl) nameEl.textContent = activeName;
    if (emailEl) emailEl.textContent = activeEmail;
    if (authStateEl) authStateEl.textContent = authUser ? "Logged in" : "Logged out";

    if (heatmapEl) {
      const daily = {};
      sessions.forEach((session) => {
        const key = toDateKey(new Date(session.completedAt));
        if (!key) return;
        daily[key] = (daily[key] || 0) + 1;
      });

      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const firstDay = new Date(year, month, 1);
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const lead = firstDay.getDay();

      const cells = [];
      for (let i = 0; i < lead; i += 1) {
        cells.push('<span class="profile-heat-day muted" aria-hidden="true"></span>');
      }

      for (let day = 1; day <= daysInMonth; day += 1) {
        const d = new Date(year, month, day);
        const key = toDateKey(d);
        const count = daily[key] || 0;
        const level = count >= 4 ? 4 : count;
        const isToday = key === todayKey();
        const sessionText = `${count} session${count === 1 ? "" : "s"}`;

        cells.push(`
          <span class="profile-heat-day level-${level} ${isToday ? "today" : ""}" title="${toHumanDate(key)} • ${sessionText}">
            <strong>${day}</strong>
            <small>${count > 0 ? count : ""}</small>
          </span>
        `);
      }

      const totalSlots = Math.ceil(cells.length / 7) * 7;
      while (cells.length < totalSlots) {
        cells.push('<span class="profile-heat-day muted" aria-hidden="true"></span>');
      }

      heatmapEl.innerHTML = `
        <div class="profile-heat-month">${monthNames[month]} ${year}</div>
        <div class="profile-heat-weekdays">${weekdayLabels.map((label) => `<span>${label}</span>`).join("")}</div>
        <div class="profile-heat-calendar">${cells.join("")}</div>
      `;
    }
  };

  const initHomeAuth = () => {
    if (page !== "home") return;

    const authFeedback = document.querySelector("[data-home-auth-feedback]");
    const authFormsWrap = document.querySelector("[data-home-auth-forms]");
    const signedWrap = document.querySelector("[data-home-auth-signed]");
    const signedNameEl = document.querySelector("[data-home-auth-name]");
    const signedEmailEl = document.querySelector("[data-home-auth-email]");
    const signedMsgEl = document.querySelector("[data-home-auth-session-msg]");
    const logoutBtn = document.querySelector("[data-home-logout]");
    const loginForm = document.querySelector("[data-home-login-form]");
    const signupForm = document.querySelector("[data-home-signup-form]");
    const authButtons = document.querySelectorAll("[data-home-auth-target]");

    if (!loginForm || !signupForm || !authButtons.length || !authFormsWrap || !signedWrap) return;

    const showFeedback = (message, good = true) => {
      if (!authFeedback) return;
      authFeedback.classList.remove("d-none");
      authFeedback.style.padding = "0.7rem";
      authFeedback.style.borderRadius = "12px";
      authFeedback.style.border = good ? "1px solid rgba(121, 240, 201, 0.35)" : "1px solid rgba(255, 115, 156, 0.45)";
      authFeedback.style.background = good ? "rgba(121, 240, 201, 0.11)" : "rgba(255, 115, 156, 0.12)";
      authFeedback.style.color = good ? "#b8ffea" : "#ffd0dc";
      authFeedback.textContent = message;
    };

    const hideFeedback = () => {
      if (!authFeedback) return;
      authFeedback.classList.add("d-none");
      authFeedback.textContent = "";
    };

    const setSignedMessage = (message) => {
      if (!signedMsgEl) return;
      signedMsgEl.textContent = message || "You are logged in.";
    };

    const syncHomeAuthState = (message = "") => {
      const authUser = loadCollection(STORAGE_KEYS.authUser, null);
      const hasActiveUser = Boolean(authUser && normalizeEmail(authUser.email));

      if (hasActiveUser) {
        if (signedNameEl) signedNameEl.textContent = authUser.name || "User";
        if (signedEmailEl) signedEmailEl.textContent = authUser.email;
        setSignedMessage(message || `You are logged in as ${authUser.email}.`);
        authFormsWrap.classList.add("d-none");
        signedWrap.classList.remove("d-none");
        hideFeedback();
        return;
      }

      authFormsWrap.classList.remove("d-none");
      signedWrap.classList.add("d-none");
      setSignedMessage("");
    };

    const setAuthPanel = (target) => {
      authButtons.forEach((btn) => btn.classList.toggle("active", btn.getAttribute("data-home-auth-target") === target));
      document.querySelectorAll("[data-home-auth-panel]").forEach((panel) => {
        panel.classList.toggle("d-none", panel.getAttribute("data-home-auth-panel") !== target);
      });
    };

    authButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const target = button.getAttribute("data-home-auth-target") || "login";
        setAuthPanel(target);
      });
    });

    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(loginForm);
      const email = normalizeEmail(fd.get("email"));
      const password = fd.get("password")?.toString() || "";
      const validationError = getLoginValidationError({ email, password });
      if (validationError) {
        showFeedback(validationError, false);
        return;
      }

      const savedAccount = loadCollection(STORAGE_KEYS.account, null);
      if (!savedAccount || normalizeEmail(savedAccount.email) !== email || savedAccount.password !== password) {
        showFeedback("Invalid login. Sign up first or check your credentials.", false);
        return;
      }

      saveCollection(STORAGE_KEYS.authUser, { name: savedAccount.name, email: savedAccount.email, loggedInAt: Date.now() });
      loginForm.reset();
      syncHomeAuthState(`Welcome back, ${savedAccount.name}.`);
    });

    signupForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(signupForm);
      const name = fd.get("name")?.toString().trim().replace(/\s+/g, " ") || "";
      const email = normalizeEmail(fd.get("email"));
      const password = fd.get("password")?.toString() || "";
      const validationError = getSignupValidationError({ name, email, password });
      if (validationError) {
        showFeedback(validationError, false);
        return;
      }

      const existingAccount = loadCollection(STORAGE_KEYS.account, null);
      if (existingAccount && normalizeEmail(existingAccount.email) === email) {
        showFeedback("Account already exists for this email. Use Login.", false);
        setAuthPanel("login");
        return;
      }

      const payload = { name, email, password, createdAt: Date.now() };
      saveCollection(STORAGE_KEYS.account, payload);
      saveCollection(STORAGE_KEYS.authUser, { name, email, loggedInAt: Date.now() });
      signupForm.reset();
      syncHomeAuthState(`Account created. You are now logged in as ${name}.`);
    });

    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        saveCollection(STORAGE_KEYS.authUser, null);
        setAuthPanel("login");
        loginForm.reset();
        signupForm.reset();
        syncHomeAuthState();
        showFeedback("Logged out. Login again to continue.", true);
      });
    }

    syncHomeAuthState();
  };

  const parseDateTime = (date, time) => {
    if (!date || !time) return null;
    const stamp = new Date(`${date}T${time}`);
    return Number.isNaN(stamp.getTime()) ? null : stamp;
  };

  const getUpcomingAlert = (events) => {
    const now = new Date();
    const candidates = events
      .filter((event) => event && event.status !== "completed" && event.date && event.startTime)
      .map((event) => {
        const eventTime = parseDateTime(event.date, event.startTime);
        if (!eventTime) return null;
        const reminderMinutes = Math.max(0, Number(event.reminderMinutes || 0));
        const reminderTime = new Date(eventTime.getTime() - reminderMinutes * 60000);
        return { event, eventTime, reminderTime };
      })
      .filter(Boolean)
      .sort((a, b) => a.eventTime - b.eventTime);

    if (!candidates.length) return null;

    const active = candidates.find((item) => item.reminderTime <= now && item.eventTime >= now);
    if (active) {
      const mins = Math.max(0, Math.ceil((active.eventTime - now) / 60000));
      return {
        event: active.event,
        severity: mins <= 15 ? "urgent" : "warn",
        text: `${active.event.title} starts in ${mins} min (${toHumanTime(active.event.startTime)}).`
      };
    }

    const next = candidates.find((item) => item.eventTime > now);
    if (!next) return null;

    const hours = Math.max(1, Math.round((next.eventTime - now) / 3600000));
    return {
      event: next.event,
      severity: "info",
      text: `Upcoming: ${next.event.title} on ${toHumanDate(next.event.date)} at ${toHumanTime(next.event.startTime)} (${hours}h left).`
    };
  };

  const renderGlobalAlert = (events) => {
    const slot = document.querySelector("[data-global-alert-slot]");
    const existing = document.querySelector("[data-global-alert-wrap]");

    if (existing && !slot) existing.remove();

    const alertData = getUpcomingAlert(events);
    if (!alertData) {
      if (slot) slot.innerHTML = "";
      return;
    }

    const dismissed = sessionStorage.getItem(STORAGE_KEYS.dismissAlarm);
    if (dismissed && dismissed === alertData.event.id) {
      if (slot) slot.innerHTML = "";
      return;
    }

    const host = slot || document.createElement("div");
    if (!slot) {
      host.className = "container global-alert-wrap";
      host.setAttribute("data-global-alert-wrap", "1");
      if (navbar?.parentElement) navbar.insertAdjacentElement("afterend", host);
    }

    const action = page === "tracker"
      ? `<button type="button" class="btn btn-sm btn-outline-soft" data-alert-jump="${alertData.event.date}">Open agenda</button>`
      : `<a href="tracker.html" class="btn btn-sm btn-outline-soft">Open tracker</a>`;

    host.innerHTML = `
      <div class="global-alert ${alertData.severity}">
        <div class="global-alert-text"><strong>Alert:</strong> ${alertData.text}</div>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;">
          ${action}
          <button type="button" class="btn btn-sm btn-outline-soft" data-alert-dismiss="${alertData.event.id}">Dismiss</button>
        </div>
      </div>
    `;

    const dismissBtn = host.querySelector("[data-alert-dismiss]");
    dismissBtn?.addEventListener("click", () => {
      sessionStorage.setItem(STORAGE_KEYS.dismissAlarm, alertData.event.id);
      host.innerHTML = "";
    });

    const jumpBtn = host.querySelector("[data-alert-jump]");
    jumpBtn?.addEventListener("click", () => {
      const date = jumpBtn.getAttribute("data-alert-jump") || "";
      sessionStorage.setItem("eventra_jump_date", date);
      location.hash = "agenda";
    });
  };

  const initTracker = () => {
    if (page !== "tracker") return;
    if (body?.dataset?.trackerInit === "1") return;

    const eventForm = document.querySelector("[data-event-form]");
    const taskForm = document.querySelector("[data-task-form]");
    const noteForm = document.querySelector("[data-note-form]");
    const calendarGrid = document.querySelector("[data-calendar-grid]");
    const calendarLabel = document.querySelector("[data-cal-label]");
    const selectedDateLabel = document.querySelector("[data-selected-date-label]");
    const agendaList = document.querySelector("[data-agenda-list]");
    const notesList = document.querySelector("[data-notes-list]");
    const prevBtn = document.querySelector("[data-cal-prev]");
    const nextBtn = document.querySelector("[data-cal-next]");
    const filterBtns = document.querySelectorAll("[data-filter]");
    const shiftFilter = document.querySelector("[data-shift-filter]");
    const quickActionBtns = document.querySelectorAll("[data-quick-action]");

    if (!eventForm || !taskForm || !noteForm || !calendarGrid || !calendarLabel || !selectedDateLabel || !agendaList || !notesList) {
      return;
    }
    if (body) body.dataset.trackerInit = "1";

    const state = {
      events: loadCollection(STORAGE_KEYS.events, []),
      tasks: loadCollection(STORAGE_KEYS.tasks, []),
      notes: loadCollection(STORAGE_KEYS.notes, []),
      selectedDate: todayKey(),
      monthCursor: new Date(),
      filter: "all",
      shiftFilter: "all"
    };

    const eventDateInput = eventForm.querySelector("[name='date']");
    const noteDateInput = noteForm.querySelector("[name='date']");

    if (eventDateInput && !eventDateInput.value) eventDateInput.value = state.selectedDate;
    if (noteDateInput && !noteDateInput.value) noteDateInput.value = state.selectedDate;

    const jumpDate = sessionStorage.getItem("eventra_jump_date");
    if (jumpDate) {
      state.selectedDate = jumpDate;
      state.monthCursor = new Date(`${jumpDate}T00:00:00`);
      if (eventDateInput) eventDateInput.value = jumpDate;
      if (noteDateInput) noteDateInput.value = jumpDate;
      sessionStorage.removeItem("eventra_jump_date");
    }

    const persist = () => {
      saveCollection(STORAGE_KEYS.events, state.events);
      saveCollection(STORAGE_KEYS.tasks, state.tasks);
      saveCollection(STORAGE_KEYS.notes, state.notes);
      renderGlobalAlert(state.events);
    };

    const setActiveFilter = (value) => {
      filterBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-filter") === value);
      });
    };

    const applyShortcut = (action) => {
      if (action === "today") {
        const today = todayKey();
        state.selectedDate = today;
        state.monthCursor = new Date(`${today}T00:00:00`);
        if (eventDateInput) eventDateInput.value = today;
        if (noteDateInput) noteDateInput.value = today;
      }

      if (action === "upcoming") {
        state.filter = "upcoming";
        setActiveFilter("upcoming");
      }

      if (action === "event") {
        const title = eventForm.querySelector("[name='title']");
        title?.focus();
      }

      if (action === "note") {
        const content = noteForm.querySelector("[name='content']");
        content?.focus();
      }

      renderCalendar();
      renderAgenda();
      renderNotes();
    };

    const pendingShortcut = sessionStorage.getItem("eventra_tracker_shortcut");
    if (pendingShortcut) {
      sessionStorage.removeItem("eventra_tracker_shortcut");
      applyShortcut(pendingShortcut);
    }

    window.addEventListener("eventra-tracker-shortcut", (event) => {
      const action = event?.detail?.action || "";
      if (!action) return;
      applyShortcut(action);
    });

    const matchesFilter = (item) => {
      const today = todayKey();
      if (state.filter === "today" && item.date !== today) return false;
      if (state.filter === "upcoming") {
        if (item.status === "completed") return false;
        if (item.date < today) return false;
      }
      if (state.filter === "completed" && item.status !== "completed") return false;
      if (state.shiftFilter !== "all" && item.type === "event" && item.shift !== state.shiftFilter) return false;
      return true;
    };

    const renderCalendar = () => {
      const year = state.monthCursor.getFullYear();
      const month = state.monthCursor.getMonth();
      const first = new Date(year, month, 1);
      const start = first.getDay();

      calendarLabel.textContent = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(first);
      calendarGrid.innerHTML = "";

      for (let i = 0; i < 42; i += 1) {
        const offset = i - start + 1;
        const date = new Date(year, month, offset);
        const key = toDateKey(date);
        const inMonth = date.getMonth() === month;
        const isToday = key === todayKey();
        const isSelected = key === state.selectedDate;

        const hasEvent = state.events.some((item) => item.date === key);
        const hasTask = state.tasks.some((item) => item.date === key);
        const hasNote = state.notes.some((item) => item.date === key);

        const button = document.createElement("button");
        button.type = "button";
        button.className = `calendar-day ${inMonth ? "" : "muted"} ${isToday ? "today" : ""} ${isSelected ? "selected" : ""}`.trim();
        button.innerHTML = `
          <div>${date.getDate()}</div>
          <div class="calendar-markers">
            ${hasEvent ? '<span class="calendar-marker event"></span>' : ""}
            ${hasTask ? '<span class="calendar-marker task"></span>' : ""}
            ${hasNote ? '<span class="calendar-marker note"></span>' : ""}
          </div>
        `;

        button.addEventListener("click", () => {
          state.selectedDate = key;
          if (eventDateInput) eventDateInput.value = key;
          if (noteDateInput) noteDateInput.value = key;
          renderCalendar();
          renderAgenda();
          renderNotes();
        });

        calendarGrid.appendChild(button);
      }
    };

    const renderAgenda = () => {
      selectedDateLabel.textContent = toHumanDate(state.selectedDate);
      const events = state.events.filter((item) => item.date === state.selectedDate).map((item) => ({ ...item, type: "event" }));
      const tasks = state.tasks.filter((item) => item.date === state.selectedDate).map((item) => ({ ...item, type: "task" }));

      const items = [...events, ...tasks]
        .filter(matchesFilter)
        .sort((a, b) => {
          const at = a.type === "event" ? (a.startTime || "23:59") : "23:59";
          const bt = b.type === "event" ? (b.startTime || "23:59") : "23:59";
          return at.localeCompare(bt);
        });

      if (!items.length) {
        agendaList.innerHTML = '<div class="empty-state">No tasks or events for this date and filter.</div>';
        return;
      }

      agendaList.innerHTML = items.map((item) => {
        if (item.type === "event") {
          return `
            <article class="agenda-item ${item.status === "completed" ? "completed" : ""}">
              <div class="agenda-head">
                <p class="agenda-title">${item.title}</p>
                <span class="task-tag tag-event">${item.shift}</span>
              </div>
              <div class="agenda-meta">${toHumanTime(item.startTime)} - ${toHumanTime(item.endTime)} · Reminder ${item.reminderMinutes}m</div>
              <div class="agenda-meta">${item.description || "No description"}</div>
              <div style="display:flex;gap:.45rem;flex-wrap:wrap;margin-top:.55rem;">
                <button type="button" class="btn btn-sm btn-outline-soft" data-action="toggle" data-kind="event" data-id="${item.id}">${item.status === "completed" ? "Mark pending" : "Mark done"}</button>
                <button type="button" class="btn btn-sm btn-outline-soft" data-action="delete" data-kind="event" data-id="${item.id}">Delete</button>
              </div>
            </article>
          `;
        }

        return `
          <article class="agenda-item ${item.status === "completed" ? "completed" : ""}">
            <div class="agenda-head">
              <p class="agenda-title">${item.title}</p>
              <span class="task-tag tag-work">${item.priority || "Normal"}</span>
            </div>
            <div class="agenda-meta">Task for ${toHumanDate(item.date)}</div>
            <div style="display:flex;gap:.45rem;flex-wrap:wrap;margin-top:.55rem;">
              <button type="button" class="btn btn-sm btn-outline-soft" data-action="toggle" data-kind="task" data-id="${item.id}">${item.status === "completed" ? "Mark pending" : "Mark done"}</button>
              <button type="button" class="btn btn-sm btn-outline-soft" data-action="delete" data-kind="task" data-id="${item.id}">Delete</button>
            </div>
          </article>
        `;
      }).join("");
    };

    const renderNotes = () => {
      const notes = state.notes
        .filter((item) => item.date === state.selectedDate)
        .sort((a, b) => Number(b.pinned) - Number(a.pinned));

      if (!notes.length) {
        notesList.innerHTML = '<div class="empty-state">No notes for this date yet.</div>';
        return;
      }

      notesList.innerHTML = notes.map((item) => `
        <article class="note-item">
          <div class="note-head">
            <p class="note-title">${item.pinned ? "Pinned note" : "Note"}</p>
            ${item.pinned ? '<span class="task-tag tag-personal">Pinned</span>' : ""}
          </div>
          <div class="note-meta">${item.content}</div>
          <div style="display:flex;gap:.45rem;flex-wrap:wrap;margin-top:.55rem;">
            <button type="button" class="btn btn-sm btn-outline-soft" data-note-action="pin" data-id="${item.id}">${item.pinned ? "Unpin" : "Pin"}</button>
            <button type="button" class="btn btn-sm btn-outline-soft" data-note-action="delete" data-id="${item.id}">Delete</button>
          </div>
        </article>
      `).join("");
    };

    const rerender = () => {
      renderCalendar();
      renderAgenda();
      renderNotes();
      persist();
    };

    eventForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(eventForm);
      const title = fd.get("title")?.toString().trim();
      const description = fd.get("description")?.toString().trim() || "";
      const shift = fd.get("shift")?.toString() || "Morning";
      const date = fd.get("date")?.toString() || "";
      const startTime = fd.get("startTime")?.toString() || "";
      const endTime = fd.get("endTime")?.toString() || "";
      const reminderMinutes = Math.max(1, Number(fd.get("reminderMinutes") || 30));

      if (!title || !date || !startTime || !endTime) return;
      if (endTime <= startTime) return;

      state.events.push({
        id: uid("evt"),
        title,
        description,
        shift,
        date,
        startTime,
        endTime,
        reminderMinutes,
        status: "pending",
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      state.selectedDate = date;
      state.monthCursor = new Date(`${date}T00:00:00`);
      eventForm.reset();
      if (eventDateInput) eventDateInput.value = state.selectedDate;
      rerender();
    });

    taskForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(taskForm);
      const title = fd.get("title")?.toString().trim();
      const priority = fd.get("priority")?.toString() || "Normal";
      if (!title) return;

      state.tasks.push({
        id: uid("tsk"),
        title,
        priority,
        date: state.selectedDate,
        status: "pending",
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      taskForm.reset();
      rerender();
    });

    noteForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(noteForm);
      const date = fd.get("date")?.toString() || state.selectedDate;
      const content = fd.get("content")?.toString().trim() || "";
      const pinned = fd.get("pinned") === "on";
      if (!content) return;

      state.notes.push({
        id: uid("nte"),
        date,
        content,
        pinned,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      state.selectedDate = date;
      state.monthCursor = new Date(`${date}T00:00:00`);
      noteForm.reset();
      if (noteDateInput) noteDateInput.value = state.selectedDate;
      rerender();
    });

    agendaList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const action = target.getAttribute("data-action");
      const kind = target.getAttribute("data-kind");
      const id = target.getAttribute("data-id");
      if (!action || !kind || !id) return;

      if (kind === "event") {
        if (action === "delete") {
          state.events = state.events.filter((item) => item.id !== id);
        } else {
          state.events = state.events.map((item) => item.id === id
            ? { ...item, status: item.status === "completed" ? "pending" : "completed", updatedAt: Date.now() }
            : item);
        }
      }

      if (kind === "task") {
        if (action === "delete") {
          state.tasks = state.tasks.filter((item) => item.id !== id);
        } else {
          state.tasks = state.tasks.map((item) => item.id === id
            ? { ...item, status: item.status === "completed" ? "pending" : "completed", updatedAt: Date.now() }
            : item);
        }
      }

      rerender();
    });

    notesList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const action = target.getAttribute("data-note-action");
      const id = target.getAttribute("data-id");
      if (!action || !id) return;

      if (action === "delete") {
        state.notes = state.notes.filter((item) => item.id !== id);
      }

      if (action === "pin") {
        state.notes = state.notes.map((item) => item.id === id
          ? { ...item, pinned: !item.pinned, updatedAt: Date.now() }
          : item);
      }

      rerender();
    });

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.getAttribute("data-filter") || "all";
        setActiveFilter(state.filter);
        renderAgenda();
      });
    });

    shiftFilter?.addEventListener("change", () => {
      state.shiftFilter = shiftFilter.value || "all";
      renderAgenda();
    });

    quickActionBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-quick-action") || "";
        if (!action) return;

        if (action === "clear") {
          state.filter = "all";
          state.shiftFilter = "all";
          if (shiftFilter) shiftFilter.value = "all";
          setActiveFilter("all");
          renderAgenda();
          renderNotes();
          return;
        }

        applyShortcut(action);
      });
    });

    prevBtn?.addEventListener("click", () => {
      state.monthCursor = new Date(state.monthCursor.getFullYear(), state.monthCursor.getMonth() - 1, 1);
      renderCalendar();
    });

    nextBtn?.addEventListener("click", () => {
      state.monthCursor = new Date(state.monthCursor.getFullYear(), state.monthCursor.getMonth() + 1, 1);
      renderCalendar();
    });

    rerender();
  };

  const sanitizePlant = (plant, key) => {
    const now = Date.now();
    return {
      category: key,
      createdAt: Number(plant?.createdAt) || now,
      lastCompletedAt: plant?.lastCompletedAt ? Number(plant.lastCompletedAt) : null,
      growthPoints: Math.max(0, Number(plant?.growthPoints) || 0),
      health: Math.min(100, Math.max(0, Number(plant?.health) || 100)),
      isDead: Boolean(plant?.isDead),
      diedAt: plant?.diedAt ? Number(plant.diedAt) : null,
      totalPoints: Math.max(0, Number(plant?.totalPoints) || 0),
      totalSessions: Math.max(0, Number(plant?.totalSessions) || 0)
    };
  };

  const buildFreshPlant = (key) => ({
    category: key,
    createdAt: Date.now(),
    lastCompletedAt: null,
    growthPoints: 0,
    health: 100,
    isDead: false,
    diedAt: null,
    totalPoints: 0,
    totalSessions: 0
  });

  const normalizeFocusPlants = (rawPlants) => {
    const normalized = {};

    FOCUS_CATEGORIES.forEach((category) => {
      normalized[category.key] = sanitizePlant(rawPlants?.[category.key], category.key);
    });

    Object.entries(rawPlants || {}).forEach(([legacyKey, value]) => {
      const mappedKey = LEGACY_CATEGORY_MAP[legacyKey] || legacyKey;
      if (!FOCUS_CATEGORIES.some((category) => category.key === mappedKey)) return;

      const current = normalized[mappedKey];
      const candidate = sanitizePlant(value, mappedKey);
      if ((candidate.totalSessions || 0) > (current.totalSessions || 0) || (candidate.totalPoints || 0) > (current.totalPoints || 0)) {
        normalized[mappedKey] = candidate;
      }
    });

    return normalized;
  };

  const initFocusGarden = () => {
    const root = document.querySelector("[data-focus-garden]");
    if (!root) return;

    const categorySelect = root.querySelector("[data-focus-category]");
    const presetButtons = root.querySelectorAll("[data-focus-preset]");
    const customInput = root.querySelector("[data-focus-custom]");
    const customApply = root.querySelector("[data-focus-apply-custom]");
    const timerDisplay = root.querySelector("[data-focus-timer-display]");
    const statusEl = root.querySelector("[data-focus-status]");
    const actionButtons = root.querySelectorAll("[data-focus-action]");
    const heatmap = root.querySelector("[data-focus-heatmap]");
    const cards = root.querySelectorAll("[data-plant-card]");
    const canvas = root.querySelector("[data-focus-canvas]");
    const canvasStage = root.querySelector("[data-focus-canvas-stage]");
    const stageLabelEl = root.querySelector("[data-focus-stage-label]");
    const stageCategoryEl = root.querySelector("[data-focus-stage-category]");
    const stageMessageEl = root.querySelector("[data-focus-canvas-message]");
    const stageHealthEl = root.querySelector("[data-focus-stage-health]");
    const stageDaysEl = root.querySelector("[data-focus-stage-days]");
    const stagePointsEl = root.querySelector("[data-focus-stage-points]");
    const stageSessionsEl = root.querySelector("[data-focus-stage-sessions]");
    const categoryStrip = root.querySelector("[data-focus-category-strip]");

    if (!categorySelect || !timerDisplay || !statusEl || !actionButtons.length) return;

    const hasLegacyCards = cards.length > 0;
    const hasCanvas = canvas instanceof HTMLCanvasElement;
    if (!hasLegacyCards && !hasCanvas) return;

    const plants = normalizeFocusPlants(loadCollection(STORAGE_KEYS.focusPlants, {}));

    const sessions = loadCollection(STORAGE_KEYS.focusSessions, []).filter((session) => session && session.status === "completed");

    const MIN_COMPLETION_SECONDS = 60;
    const POINT_STEP_SECONDS = 5 * 60;

    const timer = {
      totalSec: 25 * 60,
      remainingSec: 25 * 60,
      running: false,
      interval: null,
      startedAtMs: null,
      accumulatedSec: 0,
      category: categorySelect.value || "study"
    };

    const canvasState = {
      animFrom: 0,
      animTo: 0,
      animStart: 0,
      animEnd: 0,
      pulseUntil: 0,
      raf: 0
    };

    const createSessionMusicEngine = () => {
      let audioContext = null;
      let teardown = [];

      const stop = () => {
        teardown.forEach((fn) => {
          try { fn(); } catch {
            // Ignore cleanup issues.
          }
        });
        teardown = [];
      };

      const ensureContext = () => {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!audioContext) audioContext = new Ctx();
        if (audioContext.state === "suspended") {
          audioContext.resume().catch(() => {
            // Resume may require explicit user gesture.
          });
        }
        return audioContext;
      };

      const makeNoiseSource = (ctx, seconds = 2) => {
        const len = Math.floor(ctx.sampleRate * seconds);
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * 0.85;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        return src;
      };

      const playBinaural = (leftFreq, rightFreq, gainAmount = 0.02) => {
        const ctx = ensureContext();
        if (!ctx) return;
        const leftOsc = ctx.createOscillator();
        const rightOsc = ctx.createOscillator();
        const leftGain = ctx.createGain();
        const rightGain = ctx.createGain();
        const merger = ctx.createChannelMerger(2);
        const master = ctx.createGain();

        leftOsc.type = "sine";
        rightOsc.type = "sine";
        leftOsc.frequency.value = leftFreq;
        rightOsc.frequency.value = rightFreq;
        leftGain.gain.value = gainAmount;
        rightGain.gain.value = gainAmount;
        master.gain.value = 0.45;

        leftOsc.connect(leftGain);
        rightOsc.connect(rightGain);
        leftGain.connect(merger, 0, 0);
        rightGain.connect(merger, 0, 1);
        merger.connect(master);
        master.connect(ctx.destination);

        leftOsc.start();
        rightOsc.start();
        teardown.push(() => {
          leftOsc.stop();
          rightOsc.stop();
          leftOsc.disconnect();
          rightOsc.disconnect();
          leftGain.disconnect();
          rightGain.disconnect();
          merger.disconnect();
          master.disconnect();
        });
      };

      const startForCategory = (category) => {
        stop();
        const ctx = ensureContext();
        if (!ctx) return;

        if (category === "study") {
          playBinaural(200, 208, 0.02);
          return;
        }

        if (category === "focus") {
          playBinaural(220, 228, 0.022);
          return;
        }

        if (category === "breathe") {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();

          osc.type = "sine";
          osc.frequency.value = 432;
          gain.gain.value = 0.02;
          lfo.type = "sine";
          lfo.frequency.value = 0.08;
          lfoGain.gain.value = 0.015;

          lfo.connect(lfoGain);
          lfoGain.connect(gain.gain);
          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start();
          lfo.start();
          teardown.push(() => {
            osc.stop();
            lfo.stop();
            osc.disconnect();
            lfo.disconnect();
            lfoGain.disconnect();
            gain.disconnect();
          });
          return;
        }

        if (category === "meditate") {
          const freqs = [174.61, 220, 261.63, 329.63];
          const master = ctx.createGain();
          master.gain.value = 0.028;
          master.connect(ctx.destination);
          teardown.push(() => master.disconnect());

          freqs.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const pan = ctx.createStereoPanner();
            osc.type = "sine";
            osc.frequency.value = freq;
            gain.gain.value = 0.2;
            pan.pan.value = -0.55 + (idx * 0.35);
            osc.connect(gain);
            gain.connect(pan);
            pan.connect(master);
            osc.start();
            teardown.push(() => {
              osc.stop();
              osc.disconnect();
              gain.disconnect();
              pan.disconnect();
            });
          });

          const noise = makeNoiseSource(ctx, 3);
          const noiseFilter = ctx.createBiquadFilter();
          const noiseGain = ctx.createGain();
          noiseFilter.type = "lowpass";
          noiseFilter.frequency.value = 900;
          noiseGain.gain.value = 0.005;
          noise.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          noiseGain.connect(ctx.destination);
          noise.start();
          teardown.push(() => {
            noise.stop();
            noise.disconnect();
            noiseFilter.disconnect();
            noiseGain.disconnect();
          });
          return;
        }

        if (category === "exercise") {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          const pulseLfo = ctx.createOscillator();
          const pulseDepth = ctx.createGain();

          osc.type = "sawtooth";
          osc.frequency.value = 92;
          filter.type = "lowpass";
          filter.frequency.value = 900;
          gain.gain.value = 0.001;

          pulseLfo.type = "square";
          pulseLfo.frequency.value = 2;
          pulseDepth.gain.value = 0.03;

          pulseLfo.connect(pulseDepth);
          pulseDepth.connect(gain.gain);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          osc.start();
          pulseLfo.start();
          teardown.push(() => {
            osc.stop();
            pulseLfo.stop();
            osc.disconnect();
            pulseLfo.disconnect();
            pulseDepth.disconnect();
            filter.disconnect();
            gain.disconnect();
          });
        }
      };

      return { startForCategory, stop };
    };

    const musicEngine = createSessionMusicEngine();

    const stopTimer = () => {
      if (timer.interval) {
        clearInterval(timer.interval);
        timer.interval = null;
      }
    };

    const getElapsedSeconds = (now = Date.now()) => {
      let elapsed = timer.accumulatedSec;
      if (timer.running && timer.startedAtMs) {
        elapsed += (now - timer.startedAtMs) / 1000;
      }
      return Math.max(0, elapsed);
    };

    const syncTimerDisplay = (now = Date.now()) => {
      const elapsedSec = getElapsedSeconds(now);
      const remainingSec = Math.max(0, timer.totalSec - Math.floor(elapsedSec));
      timer.remainingSec = remainingSec;
      timerDisplay.textContent = formatClock(remainingSec);
      return { elapsedSec, remainingSec };
    };

    const resetTimerProgress = () => {
      timer.startedAtMs = null;
      timer.accumulatedSec = 0;
      timer.remainingSec = timer.totalSec;
      timerDisplay.textContent = formatClock(timer.remainingSec);
    };

    const startTimerTicker = () => {
      stopTimer();
      timer.interval = setInterval(() => {
        const { remainingSec } = syncTimerDisplay();
        if (remainingSec <= 0) {
          timer.remainingSec = 0;
          completeSession(true);
        }
      }, 1000);
    };

    const syncDecay = () => {
      const now = Date.now();
      FOCUS_CATEGORIES.forEach((category) => {
        const plant = plants[category.key];
        if (!plant || plant.isDead) return;

        const anchor = plant.lastCompletedAt || plant.createdAt;
        const daysMissed = getElapsedDays(anchor, now);

        if (daysMissed >= 7) {
          plant.isDead = true;
          plant.health = 0;
          plant.diedAt = now;
          return;
        }

        if (daysMissed === 0) {
          plant.health = Math.max(plant.health, 78);
          return;
        }

        plant.health = Math.max(8, 100 - daysMissed * 14);
      });
    };

    const saveFocus = () => {
      saveCollection(STORAGE_KEYS.focusPlants, plants);
      saveCollection(STORAGE_KEYS.focusSessions, sessions);
      renderFocusOverview();
      renderNavPoints();
    };

    const snapshotFor = (key) => {
      const plant = plants[key] || buildFreshPlant(key);
      const anchor = plant.lastCompletedAt || plant.createdAt;
      const daysMissed = getElapsedDays(anchor);
      const daysLeft = plant.isDead ? 0 : Math.max(0, 7 - daysMissed);
      const stage = stageByGrowth(plant.growthPoints);
      return { plant, stage, daysMissed, daysLeft };
    };

    const paintHeatmap = () => {
      if (!heatmap) return;
      const daily = {};
      sessions.forEach((session) => {
        const key = toDateKey(new Date(session.completedAt));
        daily[key] = (daily[key] || 0) + 1;
      });

      const cells = [];
      for (let i = 13; i >= 0; i -= 1) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = toDateKey(d);
        const count = daily[key] || 0;
        const level = count >= 4 ? 4 : count;
        cells.push(`<span class="focus-heat-cell level-${level}" title="${key}: ${count} session(s)"></span>`);
      }

      heatmap.innerHTML = cells.join("");
    };

    const renderLegacyCards = () => {
      if (!hasLegacyCards) return;

      cards.forEach((card) => {
        const key = card.getAttribute("data-plant-card") || "";
        const { plant, stage, daysMissed, daysLeft } = snapshotFor(key);

        card.classList.remove(
          "plant-stage-0", "plant-stage-1", "plant-stage-2", "plant-stage-3", "plant-stage-4", "plant-stage-5",
          "plant-dry-1", "plant-dry-2", "plant-dry-3", "plant-dry-4", "plant-dry-5", "plant-dry-6",
          "plant-dead", "plant-celebrate"
        );

        card.classList.add(`plant-stage-${stage.idx}`);
        if (plant.isDead) {
          card.classList.add("plant-dead");
        } else if (daysMissed > 0) {
          card.classList.add(`plant-dry-${Math.min(6, daysMissed)}`);
        }

        const stageEl = card.querySelector("[data-plant-stage]");
        const healthEl = card.querySelector("[data-plant-health]");
        const metaEl = card.querySelector("[data-plant-meta]");
        const daysLeftEl = card.querySelector("[data-plant-days-left]");
        const pointsEl = card.querySelector("[data-plant-points]");

        if (stageEl) stageEl.textContent = plant.isDead ? "Dead" : stage.label;
        if (healthEl) healthEl.style.width = `${Math.max(0, Math.min(100, plant.health))}%`;
        if (pointsEl) pointsEl.textContent = String(plant.totalPoints || 0);

        if (metaEl) {
          if (plant.isDead) metaEl.textContent = "Plant died after 7 missed days. Complete a session to grow a new one.";
          else if (!plant.lastCompletedAt) metaEl.textContent = `Health ${Math.round(plant.health)}% • No sessions yet`;
          else if (daysMissed > 0) metaEl.textContent = `Health ${Math.round(plant.health)}% • Dry for ${daysMissed} day(s)`;
          else metaEl.textContent = `Health ${Math.round(plant.health)}% • Active today`;
        }

        if (daysLeftEl) {
          daysLeftEl.classList.remove("healthy", "warn", "danger", "dead");
          if (plant.isDead) {
            daysLeftEl.textContent = "Plant dead";
            daysLeftEl.classList.add("dead");
          } else if (daysLeft <= 2) {
            daysLeftEl.textContent = `${daysLeft} day${daysLeft === 1 ? "" : "s"} to death`;
            daysLeftEl.classList.add("danger");
          } else if (daysLeft <= 4) {
            daysLeftEl.textContent = `${daysLeft} days to death`;
            daysLeftEl.classList.add("warn");
          } else {
            daysLeftEl.textContent = `${daysLeft} days to death`;
            daysLeftEl.classList.add("healthy");
          }
        }
      });
    };

    const renderCategoryStrip = () => {
      if (!categoryStrip) return;
      categoryStrip.innerHTML = FOCUS_CATEGORIES.map((item) => {
        const snap = snapshotFor(item.key);
        const stateText = snap.plant.isDead ? "Dead" : `${snap.stage.label} • ${snap.daysLeft}d`;
        return `
          <button type="button" class="focus-cat-chip ${item.key === timer.category ? "active" : ""}" data-focus-jump="${item.key}">
            <strong>${item.label}</strong>
            <small>${stateText}</small>
          </button>
        `;
      }).join("");
    };

    const updateCanvasMeta = () => {
      if (!hasCanvas) return;
      const { plant, stage, daysMissed, daysLeft } = snapshotFor(timer.category);
      const categoryLabel = FOCUS_CATEGORIES.find((item) => item.key === timer.category)?.label || "Plant";
      const message = plant.isDead
        ? "Dead plant. Complete a session to regrow."
        : daysMissed > 0
          ? `Dry for ${daysMissed} day(s). Complete now to recover.`
          : timer.running
            ? "Session running. Keep going."
            : plant.totalSessions === 0
              ? "Complete a session to start growth."
              : "Healthy and growing.";

      if (stageLabelEl) stageLabelEl.textContent = plant.isDead ? "Dead" : stage.label;
      if (stageCategoryEl) stageCategoryEl.textContent = categoryLabel;
      if (stageMessageEl) stageMessageEl.textContent = message;
      if (stageHealthEl) stageHealthEl.textContent = `${Math.round(plant.health)}%`;
      if (stageDaysEl) stageDaysEl.textContent = String(daysLeft);
      if (stagePointsEl) stagePointsEl.textContent = String(plant.totalPoints || 0);
      if (stageSessionsEl) stageSessionsEl.textContent = String(plant.totalSessions || 0);
      if (canvasStage) canvasStage.classList.toggle("running", timer.running);
    };

    const seeded = (seed) => {
      const value = Math.sin(seed * 127.1 + timer.category.length * 61.7) * 43758.5453123;
      return value - Math.floor(value);
    };

    const drawCanvasScene = (ts) => {
      if (!hasCanvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(320, Math.floor(rect.width * dpr));
      const h = Math.max(220, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const width = w / dpr;
      const height = h / dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.scale(dpr, dpr);

      const now = Date.now();
      const snap = snapshotFor(timer.category);
      let stageFloat = snap.stage.idx;
      if (canvasState.animEnd > now) {
        const progress = Math.max(0, Math.min(1, (now - canvasState.animStart) / Math.max(1, canvasState.animEnd - canvasState.animStart)));
        const eased = 1 - Math.pow(1 - progress, 3);
        stageFloat = canvasState.animFrom + ((canvasState.animTo - canvasState.animFrom) * eased);
      }

      const growth = Math.max(0.06, stageFloat / 5);
      const dry = snap.plant.isDead ? 7 : snap.daysMissed;

      const isLightTheme = getTheme() === "light";
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      if (isLightTheme) {
        sky.addColorStop(0, "rgba(152, 211, 255, 0.96)");
        sky.addColorStop(0.52, "rgba(102, 184, 248, 0.97)");
        sky.addColorStop(1, "rgba(58, 145, 213, 0.99)");
      } else {
        sky.addColorStop(0, "rgba(14, 23, 74, 0.96)");
        sky.addColorStop(0.5, "rgba(8, 19, 58, 0.97)");
        sky.addColorStop(1, "rgba(2, 9, 28, 0.99)");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      const bodyX = width * 0.83;
      const bodyY = height * 0.2;
      if (isLightTheme) {
        const sunGlow = ctx.createRadialGradient(bodyX, bodyY, 8, bodyX, bodyY, 90);
        sunGlow.addColorStop(0, "rgba(255, 244, 189, 0.95)");
        sunGlow.addColorStop(0.3, "rgba(255, 205, 137, 0.58)");
        sunGlow.addColorStop(1, "rgba(255, 176, 98, 0)");
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(bodyX, bodyY, 90, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 238, 178, 0.92)";
        ctx.beginPath();
        ctx.arc(bodyX, bodyY, 20, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 3; i += 1) {
          const cx = width * (0.2 + i * 0.26);
          const cy = height * (0.2 + (i % 2) * 0.06);
          ctx.fillStyle = "rgba(240, 250, 255, 0.55)";
          ctx.beginPath();
          ctx.ellipse(cx, cy, 42, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const moonGlow = ctx.createRadialGradient(bodyX, bodyY, 8, bodyX, bodyY, 80);
        moonGlow.addColorStop(0, "rgba(214, 231, 255, 0.92)");
        moonGlow.addColorStop(0.35, "rgba(153, 190, 255, 0.35)");
        moonGlow.addColorStop(1, "rgba(135, 170, 245, 0)");
        ctx.fillStyle = moonGlow;
        ctx.beginPath();
        ctx.arc(bodyX, bodyY, 80, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(208, 225, 255, 0.86)";
        ctx.beginPath();
        ctx.arc(bodyX, bodyY, 17, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 42; i += 1) {
          const x = seeded(i + 1) * width;
          const y = seeded((i + 1) * 7) * (height * 0.62);
          const alpha = 0.14 + (seeded((i + 1) * 13) * 0.32);
          const r = 0.8 + seeded((i + 1) * 19) * 1.8;
          ctx.fillStyle = `rgba(215, 237, 255, ${alpha})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const ridgeY = height * 0.66;
      const ridgeGrad = ctx.createLinearGradient(0, ridgeY - 45, 0, ridgeY + 20);
      if (isLightTheme) {
        ridgeGrad.addColorStop(0, "rgba(74, 130, 145, 0.36)");
        ridgeGrad.addColorStop(1, "rgba(45, 92, 124, 0.12)");
      } else {
        ridgeGrad.addColorStop(0, "rgba(38, 73, 95, 0.45)");
        ridgeGrad.addColorStop(1, "rgba(8, 22, 38, 0.08)");
      }
      ctx.fillStyle = ridgeGrad;
      ctx.beginPath();
      ctx.moveTo(0, ridgeY + 25);
      for (let i = 0; i <= 7; i += 1) {
        const x = (width / 7) * i;
        const y = ridgeY - 24 - (Math.sin((i * 0.9) + (ts / 5400)) * 14);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, ridgeY + 25);
      ctx.closePath();
      ctx.fill();

      const groundY = height * 0.8;
      const soil = ctx.createLinearGradient(0, groundY - 14, 0, height);
      if (isLightTheme) {
        soil.addColorStop(0, "rgba(151, 113, 72, 0.96)");
        soil.addColorStop(1, "rgba(88, 61, 38, 0.98)");
      } else {
        soil.addColorStop(0, "rgba(109, 81, 54, 0.96)");
        soil.addColorStop(1, "rgba(47, 34, 22, 0.98)");
      }
      ctx.fillStyle = soil;
      ctx.beginPath();
      ctx.ellipse(width * 0.5, groundY + 18, width * 0.45, 56, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 56; i += 1) {
        const x = (width * 0.12) + (seeded(i * 13 + 90) * width * 0.76);
        const y = groundY + 4 + (seeded(i * 17 + 11) * 20);
        const hLen = 6 + (seeded(i * 19 + 3) * 14);
        ctx.strokeStyle = "rgba(126, 199, 135, 0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.sin((ts / 1000) + i) * 2, y - hLen);
        ctx.stroke();
      }

      let trunkColor = "#6fe7ad";
      let branchColor = "#4ebf88";
      let leafColor = "#9efcd2";
      if (snap.plant.isDead) {
        trunkColor = "#756d86";
        branchColor = "#676077";
        leafColor = "#7e738f";
      } else if (dry >= 4) {
        trunkColor = "#8d6848";
        branchColor = "#7a583b";
        leafColor = "#b59663";
      } else if (dry >= 1) {
        trunkColor = "#7a7349";
        branchColor = "#6d6842";
        leafColor = "#9eb67b";
      }

      const sway = Math.sin(ts / 920) * (timer.running ? 9 : 5) * (snap.plant.isDead ? 0.35 : 1);
      const trunkHeight = 46 + (growth * (height * 0.44));
      const trunkTopX = (width * 0.5) + (sway * 0.26);
      const trunkTopY = groundY - trunkHeight;

      const trunkGrad = ctx.createLinearGradient(trunkTopX, trunkTopY, width * 0.5, groundY);
      trunkGrad.addColorStop(0, trunkColor);
      trunkGrad.addColorStop(1, snap.plant.isDead ? "#5a5366" : dry >= 3 ? "#6b523f" : "#4a7a53");
      ctx.strokeStyle = trunkGrad;
      ctx.lineWidth = Math.max(7, 15 - (growth * 5));
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(width * 0.5, groundY);
      ctx.bezierCurveTo(
        (width * 0.5) - (sway * 0.45), groundY - (trunkHeight * 0.34),
        (width * 0.5) + (sway * 0.56), groundY - (trunkHeight * 0.72),
        trunkTopX, trunkTopY
      );
      ctx.stroke();

      ctx.strokeStyle = "rgba(46, 30, 20, 0.26)";
      ctx.lineWidth = Math.max(1, 3 - (growth * 0.8));
      ctx.beginPath();
      ctx.moveTo((width * 0.5) - 2, groundY - 2);
      ctx.bezierCurveTo(
        (width * 0.5) - (sway * 0.28), groundY - (trunkHeight * 0.35),
        (width * 0.5) + (sway * 0.42), groundY - (trunkHeight * 0.68),
        trunkTopX - 1.5, trunkTopY + 2
      );
      ctx.stroke();

      const branchProgress = Math.max(0, Math.min(1, (growth - 0.22) / 0.78));
      if (branchProgress > 0) {
        ctx.strokeStyle = branchColor;
        ctx.lineWidth = Math.max(4, 8 - (growth * 2));
        ctx.lineCap = "round";

        const lenA = 36 + (branchProgress * 72);
        const lenB = 28 + (branchProgress * 64);
        const bY1 = trunkTopY + (trunkHeight * 0.2);
        const bY2 = trunkTopY + (trunkHeight * 0.38);

        ctx.beginPath();
        ctx.moveTo(trunkTopX, bY1);
        ctx.lineTo(trunkTopX - lenA, bY1 - (lenA * 0.28));
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(trunkTopX, bY2);
        ctx.lineTo(trunkTopX + lenB, bY2 - (lenB * 0.22));
        ctx.stroke();
      }

      const crownRadius = 22 + (growth * 82);
      const leafCount = Math.round(8 + (growth * 42));
      const droop = snap.plant.isDead ? 16 : dry >= 4 ? 8 : dry >= 1 ? 3 : 0;
      for (let i = 0; i < leafCount; i += 1) {
        const a = (seeded(i + 11) * Math.PI * 2) + (Math.sin((ts / 1300) + i) * 0.06);
        const rr = 0.34 + (seeded((i + 17) * 7) * 0.74);
        const x = trunkTopX + (Math.cos(a) * crownRadius * rr);
        const y = trunkTopY + 26 + (Math.sin(a) * crownRadius * rr * 0.72) + droop;
        const size = 6 + (seeded((i + 21) * 13) * 13);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.scale(1, snap.plant.isDead ? 0.42 : dry >= 4 ? 0.68 : 1);
        const leafGrad = ctx.createLinearGradient(-size, -size, size, size);
        leafGrad.addColorStop(0, leafColor);
        leafGrad.addColorStop(1, snap.plant.isDead ? "#6f6682" : dry >= 3 ? "#9c8a63" : "#5ac995");
        ctx.fillStyle = leafGrad;
        ctx.globalAlpha = snap.plant.isDead ? 0.58 : 0.88;
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      if (stageFloat >= 5 && !snap.plant.isDead && dry === 0) {
        for (let i = 0; i < 7; i += 1) {
          const a = (Math.PI * 2 * i) / 7 + (ts / 2200);
          const x = trunkTopX + (Math.cos(a) * 24);
          const y = trunkTopY + 20 + (Math.sin(a) * 18);
          ctx.fillStyle = "rgba(255, 138, 194, 0.9)";
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const pulse = timer.running ? 1 : Math.max(0, (canvasState.pulseUntil - now) / 1900);
      if (pulse > 0) {
        const sparks = Math.round(10 + (pulse * 16));
        for (let i = 0; i < sparks; i += 1) {
          const a = ((i / sparks) * Math.PI * 2) + (ts / 600);
          const rr = 28 + (seeded(i * 31 + 9) * 46) + (pulse * 26);
          const x = trunkTopX + (Math.cos(a) * rr);
          const y = trunkTopY + 18 + (Math.sin(a) * rr * 0.7);
          const r = 1 + (seeded(i * 17 + 4) * 2.5);
          ctx.fillStyle = `rgba(121, 240, 201, ${0.28 + (pulse * 0.5)})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (snap.plant.isDead) {
        for (let i = 0; i < 14; i += 1) {
          const fall = ((ts * 0.028) + (i * 23)) % 180;
          const x = (width * 0.5) - 110 + ((i * 18) % 220);
          const y = trunkTopY - 60 + fall;
          if (y > groundY + 30) continue;
          ctx.fillStyle = "rgba(151, 131, 108, 0.75)";
          ctx.beginPath();
          ctx.ellipse(x, y, 4.5, 2.4, seeded(i * 9) * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const renderCanvasLoop = (ts) => {
      drawCanvasScene(ts || performance.now());
      canvasState.raf = requestAnimationFrame(renderCanvasLoop);
    };

    const refreshFocusUI = (persistState = false) => {
      syncDecay();
      renderLegacyCards();
      renderCategoryStrip();
      updateCanvasMeta();
      paintHeatmap();
      renderNavPoints();
      if (persistState) saveFocus();
    };

    const setDuration = (minutes) => {
      const safe = Math.max(1, Math.min(180, Number(minutes) || 25));
      timer.totalSec = safe * 60;
      resetTimerProgress();
    };

    const completeSession = (autoCompleted = false) => {
      const now = Date.now();
      const elapsedSec = autoCompleted
        ? timer.totalSec
        : Math.min(timer.totalSec, Math.floor(getElapsedSeconds(now)));
      if (elapsedSec < MIN_COMPLETION_SECONDS) {
        statusEl.textContent = "Session too short. Stay at least 1 minute to complete.";
        return;
      }

      const category = timer.category;
      let plant = plants[category];
      if (!plant) {
        plant = buildFreshPlant(category);
        plants[category] = plant;
      }

      const beforeStage = stageByGrowth(plant.growthPoints).idx;
      const durationMin = Math.max(1, Math.round(elapsedSec / 60));
      const points = Math.floor(elapsedSec / POINT_STEP_SECONDS);
      const pointsLabel = points > 0
        ? `+${points} point${points === 1 ? "" : "s"}`
        : "No points earned";

      if (plant.isDead) {
        plant = buildFreshPlant(category);
        plants[category] = plant;
        statusEl.textContent = `New ${FOCUS_CATEGORIES.find((item) => item.key === category)?.label || "plant"} born. ${pointsLabel}.`;
      } else if (plant.totalSessions === 0) {
        statusEl.textContent = `First session complete. ${FOCUS_CATEGORIES.find((item) => item.key === category)?.label || "Plant"} is born. ${pointsLabel}.`;
      } else {
        statusEl.textContent = points > 0
          ? `Session complete. ${pointsLabel}.`
          : `Session logged (${durationMin}m). Reach 5m for points.`;
      }

      plant.lastCompletedAt = now;
      plant.growthPoints += points;
      plant.totalPoints += points;
      plant.totalSessions += 1;
      plant.health = Math.min(100, Math.max(plant.health, 74) + 22);
      plant.isDead = false;
      plant.diedAt = null;

      const afterStage = stageByGrowth(plant.growthPoints).idx;
      canvasState.animFrom = beforeStage;
      canvasState.animTo = afterStage;
      canvasState.animStart = now;
      canvasState.animEnd = now + 1700;
      canvasState.pulseUntil = now + 2200;

      sessions.push({
        id: uid("focus"),
        category,
        durationMin,
        points,
        startedAt: now - elapsedSec * 1000,
        completedAt: now,
        status: "completed"
      });

      const card = root.querySelector(`[data-plant-card="${category}"]`);
      if (card) {
        card.classList.add("plant-celebrate");
        setTimeout(() => card.classList.remove("plant-celebrate"), 900);
      }

      stopTimer();
      timer.running = false;
      timer.startedAtMs = null;
      timer.accumulatedSec = 0;
      musicEngine.stop();
      timer.remainingSec = timer.totalSec;
      timerDisplay.textContent = formatClock(timer.remainingSec);

      refreshFocusUI(true);
    };

    presetButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (timer.running) return;
        const value = Number(button.getAttribute("data-focus-preset") || 25);
        presetButtons.forEach((btn) => btn.classList.remove("active"));
        button.classList.add("active");
        setDuration(value);
      });
    });

    customApply?.addEventListener("click", () => {
      if (timer.running) return;
      setDuration(customInput?.value || 25);
      statusEl.textContent = `Timer set to ${Math.round(timer.totalSec / 60)} min.`;
    });

    categorySelect.addEventListener("change", () => {
      timer.category = categorySelect.value || "study";
      if (timer.running) musicEngine.startForCategory(timer.category);
      refreshFocusUI(false);
    });

    categoryStrip?.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const button = target.closest("[data-focus-jump]");
      if (!(button instanceof HTMLElement)) return;
      const key = button.getAttribute("data-focus-jump") || "study";
      timer.category = key;
      categorySelect.value = key;
      if (timer.running) musicEngine.startForCategory(timer.category);
      refreshFocusUI(false);
    });

    actionButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.getAttribute("data-focus-action") || "";

        if (action === "start") {
          if (timer.running || timer.remainingSec <= 0) return;
          const now = Date.now();
          timer.running = true;
          if (timer.remainingSec === timer.totalSec) {
            timer.accumulatedSec = 0;
          }
          timer.startedAtMs = now;
          statusEl.textContent = "Session running...";
          musicEngine.startForCategory(timer.category);
          canvasState.pulseUntil = now + 1200;
          startTimerTicker();
          refreshFocusUI(false);
          return;
        }

        if (action === "pause") {
          if (!timer.running) return;
          timer.accumulatedSec = getElapsedSeconds();
          timer.startedAtMs = null;
          stopTimer();
          timer.running = false;
          syncTimerDisplay();
          musicEngine.stop();
          statusEl.textContent = "Session paused.";
          refreshFocusUI(false);
          return;
        }

        if (action === "resume") {
          if (timer.running || timer.remainingSec <= 0) return;
          timer.startedAtMs = Date.now();
          timer.running = true;
          statusEl.textContent = "Session resumed.";
          musicEngine.startForCategory(timer.category);
          startTimerTicker();
          refreshFocusUI(false);
          return;
        }

        if (action === "reset") {
          stopTimer();
          timer.running = false;
          resetTimerProgress();
          musicEngine.stop();
          statusEl.textContent = "Session reset.";
          refreshFocusUI(false);
          return;
        }

        if (action === "complete") {
          if (!timer.running && timer.remainingSec === timer.totalSec) {
            statusEl.textContent = "Start a session first.";
            return;
          }
          completeSession();
        }
      });
    });

    setDuration(25);
    categorySelect.value = timer.category;
    refreshFocusUI(true);
    if (hasCanvas) canvasState.raf = requestAnimationFrame(renderCanvasLoop);
    setInterval(() => refreshFocusUI(true), 60000);

    window.addEventListener("beforeunload", () => {
      musicEngine.stop();
    });
  };

  const renderFocusOverview = () => {
    const slots = document.querySelectorAll("[data-focus-overview]");
    if (!slots.length) return;

    const plants = normalizeFocusPlants(loadCollection(STORAGE_KEYS.focusPlants, {}));

    slots.forEach((slot) => {
      const markup = FOCUS_CATEGORIES.map((category) => {
        const plant = plants[category.key];
        const stage = stageByGrowth(plant.growthPoints);
        const anchor = plant.lastCompletedAt || plant.createdAt;
        const daysMissed = getElapsedDays(anchor);
        const daysLeft = Math.max(0, 7 - daysMissed);

        let status = `Healthy • ${daysLeft}d left`;
        if (plant.isDead || daysMissed >= 7) {
          status = "Dead";
        } else if (daysMissed >= 1) {
          status = `Dry ${daysMissed}d • ${daysLeft}d left`;
        }

        return `<div class="focus-overview-item"><strong>${category.label}</strong><small>${stage.label} • ${status}</small></div>`;
      }).join("");

      slot.innerHTML = `<div class="focus-overview-grid">${markup}</div>`;
    });
  };

  const boot = (fn, label = fn?.name || "task") => {
    try {
      fn();
    } catch (error) {
      console.error(`[Eventra] ${label} failed`, error);
    }
  };

  boot(setupTheme, "setupTheme");
  boot(renderNavPoints, "renderNavPoints");
  boot(setYear, "setYear");
  boot(setActiveNav, "setActiveNav");
  boot(setupNav, "setupNav");
  boot(setupScrollNav, "setupScrollNav");
  boot(setupReveal, "setupReveal");
  boot(setupCounters, "setupCounters");
  boot(setupTabs, "setupTabs");
  boot(setupContactForm, "setupContactForm");
  boot(initTracker, "initTracker");
  boot(initFocusGarden, "initFocusGarden");
  boot(initProfile, "initProfile");
  boot(initHomeAuth, "initHomeAuth");
  boot(renderFocusOverview, "renderFocusOverview");
  boot(() => renderGlobalAlert(loadCollection(STORAGE_KEYS.events, [])), "renderGlobalAlert");
  boot(setupCustomCursor, "setupCustomCursor");

  window.addEventListener("load", () => {
    if (page === "tracker" && body?.dataset?.trackerInit !== "1") {
      boot(initTracker, "initTracker(load)");
    }
  }, { once: true });

  setInterval(() => {
    renderGlobalAlert(loadCollection(STORAGE_KEYS.events, []));
    renderFocusOverview();
    renderNavPoints();
  }, 60000);
})();
