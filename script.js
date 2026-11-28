/* ==========================================================================
   Rishabh Yadav — Portfolio Interactions (Modular Vanilla JS)
   ========================================================================== */

(() => {
  "use strict";

  // 1. Dynamic Copyright Year
  const yearEl = document.querySelector("#currentYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 1b. Color Scheme Toggle (System Default + Explicit Override)
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeToggle = document.querySelector("#themeToggle");
  const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");

  const getStoredScheme = () => {
    try {
      const value = localStorage.getItem("color-scheme");
      return value === "light" || value === "dark" ? value : null;
    } catch {
      return null;
    }
  };

  const applyColorScheme = (scheme) => {
    if (!colorSchemeMeta) return;
    colorSchemeMeta.content = scheme ?? "light dark";
  };

  if (colorSchemeMeta && themeToggle) {
    applyColorScheme(getStoredScheme());

    themeToggle.addEventListener("click", () => {
      const osScheme = darkMedia.matches ? "dark" : "light";
      const currentRendered = getStoredScheme() ?? osScheme;
      const target = currentRendered === "dark" ? "light" : "dark";

      if (target === osScheme) {
        try {
          localStorage.removeItem("color-scheme");
        } catch {
          // Ignore storage errors
        }
        applyColorScheme(null);
      } else {
        try {
          localStorage.setItem("color-scheme", target);
        } catch {
          // Still apply for current session if storage blocked
        }
        applyColorScheme(target);
      }
    });

    window.addEventListener("storage", (event) => {
      if (event.key === "color-scheme") {
        applyColorScheme(getStoredScheme());
      }
    });

    // Listen to OS preference changes without overwriting or removing an explicit user override
    darkMedia.addEventListener("change", () => {
      if (!getStoredScheme()) {
        applyColorScheme(null);
      }
    });
  }

  // 2. Responsive Navbar + Popover State Synchronization
  const header = document.querySelector("#siteHeader");
  const headerInner = header?.querySelector(".header-inner");
  const menuButton = document.querySelector("#menuButton");
  const siteMenu = document.querySelector("#site-menu");

  if (header && headerInner && menuButton && siteMenu) {
    if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
      import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
    }

    let lastWidth = 0;

    const syncNavigationLayout = () => {
      const currentWidth = header.clientWidth;
      const isCurrentlyWide = header.classList.contains("is-wide");

      if (!isCurrentlyWide && currentWidth < lastWidth && lastWidth !== 0) {
        return;
      }
      lastWidth = currentWidth;

      const wasOpen =
        siteMenu.matches(":popover-open") || siteMenu.classList.contains(":popover-open");

      header.classList.add("is-measuring");
      header.classList.add("is-wide");
      siteMenu.removeAttribute("popover");

      const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

      if (!fitsInline) {
        header.classList.remove("is-wide");
        siteMenu.setAttribute("popover", "auto");
        if (wasOpen && typeof siteMenu.showPopover === "function") {
          try {
            siteMenu.showPopover();
          } catch {
            // Ignore if already open
          }
        }
      } else {
        menuButton.setAttribute("aria-expanded", "false");
      }

      requestAnimationFrame(() => {
        header.classList.remove("is-measuring");
      });
    };

    siteMenu.addEventListener("toggle", (event) => {
      menuButton.setAttribute("aria-expanded", String(event.newState === "open"));
    });

    siteMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (!header.classList.contains("is-wide") && typeof siteMenu.hidePopover === "function") {
          try {
            siteMenu.hidePopover();
          } catch {
            // Ignore if closed
          }
        }
      });
    });

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(syncNavigationLayout);
      observer.observe(header);
      observer.observe(siteMenu);
    } else {
      window.addEventListener("resize", syncNavigationLayout);
    }

    syncNavigationLayout();
    document.fonts?.ready?.then(() => syncNavigationLayout());
  }

  // 3. Scrollspy Active Navigation Indicator
  const navLinks = [...document.querySelectorAll('#site-menu a[href^="#"]')];
  const sections = [...document.querySelectorAll("main section[id]")];

  if (navLinks.length && sections.length) {
    if (CSS.supports("scroll-target-group: auto")) {
      const syncAriaCurrent = () => {
        const currentLink = document.querySelector("#site-menu a:target-current");
        navLinks.forEach((link) => {
          link.setAttribute("aria-current", link === currentLink ? "true" : "false");
        });
      };

      syncAriaCurrent();
      document.addEventListener("scrollend", syncAriaCurrent);
      window.addEventListener("hashchange", syncAriaCurrent);
    } else {
      const setActiveLink = (id) => {
        navLinks.forEach((link) => {
          const isActive = link.getAttribute("href") === `#${id}`;
          link.classList.toggle("target-current", isActive);
          link.setAttribute("aria-current", isActive ? "true" : "false");
        });
      };

      const sectionObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

          if (visible[0]) {
            setActiveLink(visible[0].target.id);
          }
        },
        { rootMargin: "-35% 0px -45% 0px", threshold: [0, 0.25, 0.6] }
      );

      sections.forEach((section) => sectionObserver.observe(section));
    }
  }

  // 4. Scroll Reveal Fallback (when CSS view() timeline is unsupported)
  const revealElements = [...document.querySelectorAll(".reveal")];
  if (
    revealElements.length &&
    !CSS.supports("(animation-timeline: view()) and (animation-range: entry)") &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches
  ) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("reveal-pending");
            entry.target.classList.add("reveal-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealElements.forEach((el) => {
      el.classList.add("reveal-pending");
      revealObserver.observe(el);
    });
  }

  // 5. Project Category Filter
  const filterButtons = [...document.querySelectorAll(".filter-btn")];
  const projectCards = [...document.querySelectorAll("#projectsGrid .project-card")];

  if (filterButtons.length && projectCards.length) {
    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const selected = btn.dataset.filter || "all";

        filterButtons.forEach((other) => {
          const isMatch = other === btn;
          other.classList.toggle("is-active", isMatch);
          other.setAttribute("aria-pressed", String(isMatch));
        });

        projectCards.forEach((card) => {
          const categories = (card.dataset.category || "").split(/\s+/);
          card.hidden = !(selected === "all" || categories.includes(selected));
        });
      });
    });
  }

  // 6. Native <dialog> Project Overview Modal
  const projectDialog = document.querySelector("#projectDialog");
  const dialogTitle = document.querySelector("#dialogTitle");
  const dialogTag = document.querySelector("#dialogTag");
  const dialogDesc = document.querySelector("#dialogDesc");
  const dialogStack = document.querySelector("#dialogStack");
  const dialogRepoLink = document.querySelector("#dialogRepoLink");
  const dialogCloseBtn = document.querySelector("#dialogCloseBtn");

  if (projectDialog && dialogTitle && dialogTag && dialogDesc && dialogStack && dialogRepoLink) {
    document.querySelectorAll(".project-modal-trigger").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        dialogTitle.textContent = trigger.dataset.projectTitle || "";
        dialogTag.textContent = trigger.dataset.projectTag || "";
        dialogDesc.textContent = trigger.dataset.projectDesc || "";
        dialogStack.textContent = `Tech Stack: ${trigger.dataset.projectStack || ""}`;

        const repo = trigger.dataset.projectRepo;
        if (repo) {
          dialogRepoLink.href = repo;
          dialogRepoLink.textContent = "View Repository";
        } else {
          dialogRepoLink.href = "https://github.com/Rishabhyadav2702";
          dialogRepoLink.textContent = "GitHub Profile";
        }

        projectDialog.showModal();
      });
    });

    dialogCloseBtn?.addEventListener("click", () => projectDialog.close());
  }

  // 7. Copy Email Button
  const copyEmailBtn = document.querySelector("#copyEmailBtn");
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const value = copyEmailBtn.dataset.copy || "";
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        copyEmailBtn.textContent = "Copied!";
        setTimeout(() => {
          copyEmailBtn.textContent = "Copy";
        }, 2000);
      } catch {
        copyEmailBtn.textContent = "Select Email";
        setTimeout(() => {
          copyEmailBtn.textContent = "Copy";
        }, 2000);
      }
    });
  }

  // 8. Accessible Contact Form Validation + Mailto Draft
  const contactForm = document.querySelector("#contactForm");
  const formStatus = document.querySelector("#formStatus");

  if (contactForm && formStatus) {
    const controls = [...contactForm.querySelectorAll("input, textarea")];

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    const dirtyState = new WeakMap();

    const syncFieldAria = (el) => {
      if (!el.matches("input, textarea") || el.type === "checkbox") return;
      const isInvalid = supportsUserInvalid
        ? el.matches(":user-invalid")
        : Boolean(dirtyState.get(el)?.hasBlurred && !el.validity.valid);

      if (!supportsUserInvalid && dirtyState.get(el)?.hasBlurred) {
        el.classList.toggle("user-invalid-fallback", isInvalid);
        el.classList.toggle("user-valid-fallback", !isInvalid);
      }

      el.setAttribute("aria-invalid", isInvalid ? "true" : "false");
      linkError(el, isInvalid);
    };

    controls.forEach((el) => {
      if (el.type !== "checkbox") {
        el.setAttribute("aria-invalid", "false");
      }
    });

    contactForm.addEventListener(
      "blur",
      (e) => {
        const el = e.target;
        if (!el.matches("input, textarea")) return;
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(el, state);
        syncFieldAria(el);
      },
      true
    );

    contactForm.addEventListener("input", (e) => {
      const el = e.target;
      if (!el.matches("input, textarea")) return;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(el, state);
      if (el.getAttribute("aria-invalid") === "true" || supportsUserInvalid) {
        syncFieldAria(el);
      }
    });

    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      formStatus.hidden = true;
      formStatus.classList.remove("is-error");

      let firstInvalid = null;

      controls.forEach((el) => {
        if (el.type === "checkbox") return;
        dirtyState.set(el, { hasInteracted: true, hasBlurred: true });

        if (!el.checkValidity()) {
          if (!firstInvalid) firstInvalid = el;
          el.classList.add("user-invalid-fallback");
          el.classList.remove("user-valid-fallback");
          el.setAttribute("aria-invalid", "true");
          linkError(el, true);
        } else {
          el.classList.remove("user-invalid-fallback");
          el.classList.add("user-valid-fallback");
          el.setAttribute("aria-invalid", "false");
          linkError(el, false);
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        formStatus.textContent = "Please review the highlighted fields before sending.";
        formStatus.classList.add("is-error");
        formStatus.hidden = false;
        return;
      }

      const data = new FormData(contactForm);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const message = String(data.get("message") || "").trim();
      const collab = data.get("collab") ? "Yes — project/hackathon collaboration" : "General inquiry";

      const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
      const body = encodeURIComponent(
        `Name: ${name}\nReply-to: ${email}\nType: ${collab}\n\n${message}`
      );
      const mailtoUrl = `mailto:rishabhyadav0227@gmail.com?subject=${subject}&body=${body}`;

      formStatus.innerHTML = "";
      const textNode = document.createTextNode(
        `Thanks, ${name}! Your message is ready — `
      );
      const link = document.createElement("a");
      link.href = mailtoUrl;
      link.textContent = "open in your email app";
      link.style.textDecoration = "underline";
      link.style.fontWeight = "600";
      const endNode = document.createTextNode(" or email rishabhyadav0227@gmail.com directly.");
      formStatus.append(textNode, link, endNode);
      formStatus.hidden = false;

      contactForm.reset();
      controls.forEach((el) => {
        dirtyState.delete(el);
        el.classList.remove("user-invalid-fallback", "user-valid-fallback");
        if (el.type !== "checkbox") {
          el.setAttribute("aria-invalid", "false");
          linkError(el, false);
        }
      });
    });
  }
})();
