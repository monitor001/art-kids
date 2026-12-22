(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const GAMES_STORE = "art-kids-games-v1";

  const GAMES = [
    {
      id: "to-mau",
      file: "to-mau.html",
      category: "draw",
      categoryLabel: "Vẽ & Tô màu",
      icon: "🎨",
      name: "Tô màu",
      desc: "20 tranh dễ thương (4 chủ đề) & 16 màu sắc",
      color: "#FFB7CE"
    },
    {
      id: "ve-tu-do",
      file: "ve-tu-do.html",
      category: "draw",
      categoryLabel: "Vẽ & Tô màu",
      icon: "🖌️",
      name: "Vẽ tự do",
      desc: "12 giấy nền, 16 nét mẫu, 16 màu & 24 con dấu",
      color: "#BDE7FF"
    },
    {
      id: "ve-theo-net",
      file: "ve-theo-net.html",
      category: "draw",
      categoryLabel: "Vẽ & Tô màu",
      icon: "✏️",
      name: "Vẽ theo nét",
      desc: "24 mẫu nét chấm (4 chủ đề) & bút cầu vồng",
      color: "#FFD2A6"
    },
    {
      id: "dan-sticker",
      file: "dan-sticker.html",
      category: "draw",
      categoryLabel: "Vẽ & Tô màu",
      icon: "🌟",
      name: "Dán sticker",
      desc: "14 cảnh nền rực rỡ & 96 sticker (8 chủ đề)",
      color: "#FFCFD9"
    },
    {
      id: "ghep-tranh",
      file: "ghep-tranh.html",
      category: "puzzle",
      categoryLabel: "Ghép & Xếp",
      icon: "🧩",
      name: "Ghép tranh",
      desc: "20 tranh minh họa (4 chủ đề) & 3 độ khó",
      color: "#FFE08A"
    },
    {
      id: "xep-hinh",
      file: "xep-hinh.html",
      category: "puzzle",
      categoryLabel: "Ghép & Xếp",
      icon: "🔷",
      name: "Xếp hình",
      desc: "12 bộ chủ đề với 72 hình SVG xếp vào bóng",
      color: "#AEE9F7"
    },
    {
      id: "noi-cap",
      file: "noi-cap.html",
      category: "brain",
      categoryLabel: "Trí nhớ & Màu",
      icon: "🔗",
      name: "Nối cặp",
      desc: "12 chủ đề (144 hình) + Hỗn hợp & 3 mức cặp",
      color: "#CDECC2"
    },
    {
      id: "lat-the",
      file: "lat-the.html",
      category: "brain",
      categoryLabel: "Trí nhớ & Màu",
      icon: "🃏",
      name: "Lật thẻ",
      desc: "12 bộ thẻ (144 hình) + Hỗn hợp & 3 độ khó",
      color: "#D9CCFF"
    },
    {
      id: "chon-mau",
      file: "chon-mau.html",
      category: "brain",
      categoryLabel: "Trí nhớ & Màu",
      icon: "🌈",
      name: "Chọn màu đúng",
      desc: "12 màu, 95 đồ vật, 12 hình SVG & Pha màu",
      color: "#FFF0A6"
    }
  ];

  let currentFilter = "all";
  let confettiTimer = null;

  function readStore(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return {};
      const v = JSON.parse(raw);
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch {
      return {};
    }
  }

  function removeStore(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  const loadGames = () => readStore(GAMES_STORE);

  const countGamesDone = (gamesMap) => {
    const m = gamesMap || loadGames();
    return GAMES.filter((g) => !!m[g.id]).length;
  };

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {
      return false;
    }
  }

  function scrollTopSmooth() {
    try {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } catch {
      try { window.scrollTo(0, 0); } catch {}
    }
  }

  function clearConfetti() {
    if (confettiTimer !== null) {
      clearTimeout(confettiTimer);
      confettiTimer = null;
    }
    const box = $("#confetti");
    if (box) box.innerHTML = "";
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function getGameProgressMessage(done, total) {
    if (done <= 0) return "Chơi một trò để hoàn thành trò đầu tiên nhé!";
    if (done < total) return `Con giỏi quá! Đã chơi xong ${done}/${total} trò rồi!`;
    return `Tuyệt vời! Con đã chinh phục đủ ${total} trò chơi! 🎉`;
  }

  function updateCounts() {
    const counts = {
      all: GAMES.length,
      draw: GAMES.filter((g) => g.category === "draw").length,
      puzzle: GAMES.filter((g) => g.category === "puzzle").length,
      brain: GAMES.filter((g) => g.category === "brain").length
    };
    Object.keys(counts).forEach((k) => {
      const el = $(`[data-count="${k}"]`);
      if (el) el.textContent = String(counts[k]);
    });
  }

  function updateProgressUI(gamesMap) {
    const done = countGamesDone(gamesMap);
    const total = GAMES.length;
    const gd = $("#gameDoneCount"); if (gd) gd.textContent = String(done);
    const gt = $("#gameTotalCount"); if (gt) gt.textContent = String(total);
    const td = $("#topDoneCount"); if (td) td.textContent = String(done);
    const tt = $("#topTotalCount"); if (tt) tt.textContent = String(total);
    const msg = $("#gameProgressMsg"); if (msg) msg.textContent = getGameProgressMessage(done, total);
  }

  function gameCard(g, gamesMap) {
    const done = !!(gamesMap && gamesMap[g.id]);
    return `
      <a class="lesson-card game-card" href="./games/${esc(g.file)}" style="border-color:${esc(g.color)}99">
        ${done ? '<span class="done-badge">✅ Đã chơi</span>' : ""}
        <div class="card-icon" style="background:${esc(g.color)}66" aria-hidden="true">${g.icon}</div>
        <h3 class="card-title">${esc(g.name)}</h3>
        <p class="card-tag">${esc(g.desc)}</p>
        <div class="card-bottom">
          <span class="age-pill">${esc(g.categoryLabel)}</span>
          <span class="go-pill">Chơi!</span>
        </div>
      </a>`;
  }

  function renderGames(gamesMap) {
    const games = gamesMap || loadGames();
    const list = currentFilter === "all"
      ? GAMES
      : GAMES.filter((g) => g.category === currentFilter);
    const grid = $("#gameGrid");
    if (grid) {
      grid.innerHTML = list.map((g) => gameCard(g, games)).join("");
    }
    updateProgressUI(games);
  }

  function setFilter(filter) {
    currentFilter = filter || "all";
    $$(".filter-btn[data-pick]").forEach((b) => {
      const isActive = b.dataset.pick === currentFilter;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
    renderGames();
  }

  function refreshAll() {
    const games = loadGames();
    updateCounts();
    renderGames(games);
  }

  function bind() {
    document.addEventListener("click", (e) => {
      const filter = e.target.closest("[data-pick]");
      if (filter) {
        setFilter(filter.dataset.pick);
        return;
      }
    });

    const brand = $("#brandHome");
    if (brand) {
      brand.addEventListener("click", () => {
        setFilter("all");
        scrollTopSmooth();
      });
    }

    const progressPill = $("#progressPill");
    if (progressPill) {
      progressPill.addEventListener("click", () => {
        const grid = $("#gameGrid");
        if (grid && typeof grid.scrollIntoView === "function") {
          try {
            grid.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start"
            });
          } catch {
            scrollTopSmooth();
          }
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const target = e.target.closest("[role='button']");
      if (!target) return;
      e.preventDefault();
      target.click();
    });

    function openResetConfirmModal(onConfirm) {
      let overlay = $("#resetConfirmOverlay");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "resetConfirmOverlay";
        overlay.className = "confirm-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "resetConfirmTitle");
        overlay.innerHTML =
          '<div class="confirm-modal">' +
            '<div class="confirm-icon" aria-hidden="true">🎨</div>' +
            '<h2 class="confirm-title" id="resetConfirmTitle">Chơi lại từ đầu nhé?</h2>' +
            '<p class="confirm-msg">Con muốn xóa dấu đã chơi để chơi lại các trò chơi từ đầu hả?</p>' +
            '<div class="confirm-actions">' +
              '<button type="button" class="confirm-btn confirm-btn--cancel" id="resetConfirmCancel">Để sau</button>' +
              '<button type="button" class="confirm-btn confirm-btn--ok" id="resetConfirmOk">Chơi lại</button>' +
            '</div>' +
          '</div>';
        document.body.appendChild(overlay);
      }

      const cancelBtn = $("#resetConfirmCancel");
      const okBtn = $("#resetConfirmOk");

      function closeModal() {
        overlay.classList.remove("show");
        document.removeEventListener("keydown", onKeyDown);
        overlay.onclick = null;
        if (cancelBtn) cancelBtn.onclick = null;
        if (okBtn) okBtn.onclick = null;
      }

      function onKeyDown(e) {
        if (e.key === "Escape") {
          closeModal();
        }
      }

      overlay.onclick = (e) => {
        if (e.target === overlay) closeModal();
      };
      if (cancelBtn) cancelBtn.onclick = closeModal;
      if (okBtn) {
        okBtn.onclick = () => {
          closeModal();
          onConfirm();
        };
      }
      document.addEventListener("keydown", onKeyDown);
      overlay.classList.add("show");
      if (cancelBtn) cancelBtn.focus();
    }

    const resetGamesBtn = $("#btnResetGames");
    if (resetGamesBtn) {
      resetGamesBtn.addEventListener("click", () => {
        openResetConfirmModal(() => {
          removeStore(GAMES_STORE);
          refreshAll();
        });
      });
    }

    window.addEventListener("pageshow", refreshAll);

    window.addEventListener("storage", (e) => {
      if (!e || !e.key || e.key === GAMES_STORE) {
        refreshAll();
      }
    });

    window.addEventListener("pagehide", clearConfetti);
  }

  function init() {
    bind();
    refreshAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
