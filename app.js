/* ==========================================================================
   六周年回忆手册 · Interactive Booklet Controller (app.js)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "six_year_anniversary_book_edits_v2";

  let currentSpread = 0;
  let currentView = "book"; // "book" | "scroll" | "gallery"
  let isEditing = false;
  let currentLightboxIdx = 0;

  const spreads = Array.from(document.querySelectorAll(".book-spread"));
  const totalSpreads = spreads.length;

  const btnPrev = document.getElementById("btn-prev-spread");
  const btnNext = document.getElementById("btn-next-spread");
  const chapterDots = Array.from(document.querySelectorAll(".chapter-dot-btn"));
  const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));
  const btnToggleEdit = document.getElementById("btn-toggle-edit");
  const btnResetEdits = document.getElementById("btn-reset-edits");
  const btnPrint = document.getElementById("btn-print-book");

  // Build ordered 14-photo catalog directly from DOM markers
  const photoTriggers = Array.from(document.querySelectorAll("[data-photo-index]"));
  const photoCatalog = [];
  photoTriggers.forEach((el) => {
    const idx = parseInt(el.getAttribute("data-photo-index"), 10);
    const img = el.querySelector("img");
    if (img && !photoCatalog[idx]) {
      photoCatalog[idx] = {
        index: idx,
        src: img.getAttribute("src"),
        alt: img.getAttribute("alt") || "",
        chapter: el.getAttribute("data-photo-chapter") || "",
        captionId: el.getAttribute("data-caption-ref") || ""
      };
    }
  });

  const SPREAD_SHORT_LABELS = [
    "封面 · 六载",
    "壹 · 烟火与玫瑰",
    "贰 · 晚风与霓虹",
    "叁 · 河畔与眼眸",
    "肆 · 山川与古巷",
    "伍 · 依靠与并肩",
    "陆 · 奔赴山海",
    "终章 · 书信回音"
  ];

  const btnMobilePrev = document.getElementById("btn-mobile-prev");
  const btnMobileNext = document.getElementById("btn-mobile-next");
  const mobilePageIndicator = document.getElementById("mobile-page-indicator");
  const btnMobileMore = document.getElementById("btn-mobile-more");
  const headerActionsGroup = document.getElementById("header-actions-group");

  if (btnMobileMore && headerActionsGroup) {
    btnMobileMore.addEventListener("click", () => {
      const open = headerActionsGroup.classList.toggle("mobile-open");
      btnMobileMore.setAttribute("aria-expanded", open ? "true" : "false");
      btnMobileMore.textContent = open ? "收起 ▴" : "更多 ▾";
    });
  }

  /* ------------------------------------------------------------------------
     Spread Navigation (Book Flip View)
     ------------------------------------------------------------------------ */
  function goToSpread(index, userTriggered = false) {
    if (index < 0 || index >= totalSpreads) return;
    currentSpread = index;

    spreads.forEach((spread, idx) => {
      spread.classList.toggle("active", idx === currentSpread);
    });

    chapterDots.forEach((dot, idx) => {
      const active = idx === currentSpread;
      dot.classList.toggle("active", active);
      dot.setAttribute("aria-current", active ? "true" : "false");
      if (active && userTriggered && dot.scrollIntoView) {
        dot.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });

    const atStart = currentSpread === 0;
    const atEnd = currentSpread === totalSpreads - 1;
    if (btnPrev) btnPrev.disabled = atStart;
    if (btnNext) btnNext.disabled = atEnd;
    if (btnMobilePrev) btnMobilePrev.disabled = atStart;
    if (btnMobileNext) btnMobileNext.disabled = atEnd;
    if (mobilePageIndicator) {
      mobilePageIndicator.textContent = `${currentSpread + 1} / ${totalSpreads} · ${SPREAD_SHORT_LABELS[currentSpread] || ""}`;
    }

    if (userTriggered && window.innerWidth <= 920) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (btnPrev) {
    btnPrev.addEventListener("click", () => goToSpread(currentSpread - 1, true));
  }
  if (btnNext) {
    btnNext.addEventListener("click", () => goToSpread(currentSpread + 1, true));
  }
  if (btnMobilePrev) {
    btnMobilePrev.addEventListener("click", () => goToSpread(currentSpread - 1, true));
  }
  if (btnMobileNext) {
    btnMobileNext.addEventListener("click", () => goToSpread(currentSpread + 1, true));
  }

  chapterDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const target = parseInt(dot.getAttribute("data-spread-target"), 10);
      if (!Number.isNaN(target)) {
        goToSpread(target, true);
      }
    });
  });

  /* ------------------------------------------------------------------------
     Reading Mode Switcher (Book / Scroll / Gallery)
     ------------------------------------------------------------------------ */
  function setViewMode(mode) {
    currentView = mode;
    document.body.setAttribute("data-view", mode);
    modeTabs.forEach((tab) => {
      const active = tab.getAttribute("data-mode") === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (mode === "gallery") {
      renderGalleryWall();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const mode = tab.getAttribute("data-mode");
      if (mode) setViewMode(mode);
    });
  });

  /* ------------------------------------------------------------------------
     Gallery Contact Sheet Renderer (All 14 Photos)
     ------------------------------------------------------------------------ */
  function getCaptionForPhoto(item) {
    if (item.captionId) {
      const capEl = document.querySelector(`[data-edit-id="${item.captionId}"]`);
      if (capEl) return capEl.textContent.trim();
    }
    return item.alt;
  }

  function renderGalleryWall() {
    const container = document.getElementById("gallery-masonry-grid");
    if (!container) return;
    container.innerHTML = "";

    photoCatalog.forEach((item, idx) => {
      if (!item) return;
      const card = document.createElement("article");
      card.className = "gallery-item";
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `查看第 ${idx + 1} 张照片大图`);

      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.alt;
      img.loading = "lazy";

      const meta = document.createElement("div");
      meta.className = "gallery-item-meta";

      const chap = document.createElement("span");
      chap.className = "gallery-item-chapter";
      chap.textContent = item.chapter;

      const num = document.createElement("span");
      num.className = "photo-index-tag";
      num.textContent = `No. ${String(idx + 1).padStart(2, "0")} / ${String(photoCatalog.length).padStart(2, "0")}`;

      meta.appendChild(chap);
      meta.appendChild(num);

      const cap = document.createElement("p");
      cap.className = "gallery-item-caption";
      cap.textContent = getCaptionForPhoto(item);

      card.appendChild(img);
      card.appendChild(meta);
      card.appendChild(cap);

      card.addEventListener("click", () => openLightbox(idx));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(idx);
        }
      });

      container.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     Full-Resolution Darkroom Lightbox
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById("photo-lightbox");
  const lbImg = document.getElementById("lightbox-image");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbChapter = document.getElementById("lightbox-chapter");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbClose = document.getElementById("btn-lightbox-close");
  const lbPrev = document.getElementById("btn-lightbox-prev");
  const lbNext = document.getElementById("btn-lightbox-next");

  function updateLightboxSlide() {
    const item = photoCatalog[currentLightboxIdx];
    if (!item || !lbImg) return;
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    if (lbCounter) {
      lbCounter.textContent = `${String(currentLightboxIdx + 1).padStart(2, "0")} / ${photoCatalog.length}`;
    }
    if (lbChapter) {
      lbChapter.textContent = item.chapter;
    }
    if (lbCaption) {
      lbCaption.textContent = getCaptionForPhoto(item);
    }
  }

  function openLightbox(idx) {
    if (isEditing) return; // Allow clicking captions in edit mode without opening modal
    currentLightboxIdx = idx;
    updateLightboxSlide();
    if (lightbox) {
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    }
  }

  function closeLightbox() {
    if (lightbox) {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
    }
  }

  function stepLightbox(delta) {
    const len = photoCatalog.length;
    currentLightboxIdx = (currentLightboxIdx + delta + len) % len;
    updateLightboxSlide();
  }

  photoTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      if (isEditing && e.target.closest("[data-editable]")) return;
      const idx = parseInt(trigger.getAttribute("data-photo-index"), 10);
      if (!Number.isNaN(idx)) {
        openLightbox(idx);
      }
    });
  });

  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener("click", () => stepLightbox(1));

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  /* ------------------------------------------------------------------------
     Keyboard & Touch Swipe Support
     ------------------------------------------------------------------------ */
  document.addEventListener("keydown", (e) => {
    if (isEditing && document.activeElement && document.activeElement.hasAttribute("data-editable")) {
      return;
    }

    if (lightbox && lightbox.classList.contains("open")) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
      return;
    }

    if (currentView === "book") {
      if (e.key === "ArrowLeft") goToSpread(currentSpread - 1);
      if (e.key === "ArrowRight") goToSpread(currentSpread + 1);
    }
  });

  let touchStartX = null;
  let touchStartY = null;
  const bookViewport = document.querySelector(".book-viewport");
  if (bookViewport) {
    bookViewport.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );

    bookViewport.addEventListener(
      "touchend",
      (e) => {
        if (touchStartX === null || currentView !== "book" || isEditing) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) goToSpread(currentSpread + 1);
          else goToSpread(currentSpread - 1);
        }
        touchStartX = null;
        touchStartY = null;
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     Editable Captions & Reply Tone Switcher (Persisted to localStorage)
     ------------------------------------------------------------------------ */
  const editableEls = Array.from(document.querySelectorAll("[data-editable]"));
  const defaultTexts = {};
  editableEls.forEach((el) => {
    const id = el.getAttribute("data-edit-id");
    if (id) defaultTexts[id] = el.textContent;
  });

  function loadSavedEdits() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const map = JSON.parse(raw);
      editableEls.forEach((el) => {
        const id = el.getAttribute("data-edit-id");
        if (id && typeof map[id] === "string") {
          el.textContent = map[id];
        }
      });
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
  }

  function saveSingleEdit(id, text) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[id] = text;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  editableEls.forEach((el) => {
    el.addEventListener("input", () => {
      const id = el.getAttribute("data-edit-id");
      if (id) saveSingleEdit(id, el.textContent);
    });
  });

  function setEditingMode(enabled) {
    isEditing = enabled;
    document.body.classList.toggle("is-editing", isEditing);
    editableEls.forEach((el) => {
      el.setAttribute("contenteditable", isEditing ? "true" : "false");
      el.setAttribute("spellcheck", "false");
    });
    if (btnToggleEdit) {
      btnToggleEdit.classList.toggle("active-edit", isEditing);
      btnToggleEdit.textContent = isEditing ? "✓ 完成编辑" : "✎ 编辑文字";
    }
  }

  if (btnToggleEdit) {
    btnToggleEdit.addEventListener("click", () => setEditingMode(!isEditing));
  }

  if (btnResetEdits) {
    btnResetEdits.addEventListener("click", () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      editableEls.forEach((el) => {
        const id = el.getAttribute("data-edit-id");
        if (id && defaultTexts[id] !== undefined) {
          el.textContent = defaultTexts[id];
        }
      });
    });
  }

  if (btnPrint) {
    btnPrint.addEventListener("click", () => {
      if (isEditing) setEditingMode(false);
      window.print();
    });
  }

  // Offline single-file mode adaptation
  if (window.__OFFLINE_SINGLE_FILE__) {
    document.querySelectorAll("[data-server-only]").forEach((el) => {
      el.style.display = "none";
    });
  }

  loadSavedEdits();
  goToSpread(0);
})();
