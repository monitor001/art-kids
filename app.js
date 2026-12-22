(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const STORE = "art-kids-stars-v1";
  const GAMES_STORE = "art-kids-games-v1";
  const VALID_PAGES = ["home", "choose", "games", "stars"];

  const GAMES = [
    { id: "to-mau", file: "to-mau.html", icon: "🎨", name: "Tô màu", desc: "Chạm để tô màu", color: "#FFB7CE" },
    { id: "ve-tu-do", file: "ve-tu-do.html", icon: "🖌️", name: "Vẽ tự do", desc: "Vẽ gì con thích", color: "#BDE7FF" },
    { id: "ghep-tranh", file: "ghep-tranh.html", icon: "🧩", name: "Ghép tranh", desc: "Ghép mảnh cho đúng", color: "#FFE08A" },
    { id: "noi-cap", file: "noi-cap.html", icon: "🔗", name: "Nối cặp", desc: "Tìm cặp giống nhau", color: "#CDECC2" },
    { id: "lat-the", file: "lat-the.html", icon: "🃏", name: "Lật thẻ", desc: "Lật tìm hình giống", color: "#D9CCFF" },
    { id: "xep-hinh", file: "xep-hinh.html", icon: "🔷", name: "Xếp hình", desc: "Đặt hình vào bóng", color: "#AEE9F7" },
    { id: "ve-theo-net", file: "ve-theo-net.html", icon: "✏️", name: "Vẽ theo nét", desc: "Vẽ theo nét chấm", color: "#FFD2A6" },
    { id: "dan-sticker", file: "dan-sticker.html", icon: "🌟", name: "Dán sticker", desc: "Trang trí bức tranh", color: "#FFCFD9" },
    { id: "chon-mau", file: "chon-mau.html", icon: "🌈", name: "Chọn màu đúng", desc: "Con tìm màu nào?", color: "#FFF0A6" }
  ];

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

  function writeStore(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }

  function removeStore(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  const load = () => readStore(STORE);
  const save = (m) => writeStore(STORE, m);
  const loadGames = () => readStore(GAMES_STORE);

  const countStars = (starsMap) => {
    const m = starsMap || load();
    return LESSONS.filter(l => !!m[l.id]).length;
  };

  const countGamesDone = (gamesMap) => {
    const m = gamesMap || loadGames();
    return GAMES.filter(g => !!m[g.id]).length;
  };

  const giveStar = (id) => {
    const m = load();
    m[id] = true;
    save(m);
    syncStars(m, null);
    return m;
  };

  const clearStars = () => {
    removeStore(STORE);
    syncStars({}, null);
  };

  const clearGames = () => {
    removeStore(GAMES_STORE);
    syncStars(null, {});
  };

  let currentId = LESSONS[0].id;
  let currentFilter = "all";
  let currentPage = "home";
  let prevPage = "choose";
  let confettiTimer = null;
  let isSpeaking = false;
  let speakToken = 0;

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

  function canSpeak() {
    try {
      return typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof window.speechSynthesis === "object" &&
        window.speechSynthesis !== null &&
        typeof SpeechSynthesisUtterance === "function";
    } catch {
      return false;
    }
  }

  function setSpeakButtonState(speaking) {
    isSpeaking = speaking;
    const btn = $("#btnSpeak");
    if (!btn) return;
    btn.classList.toggle("speaking", speaking);
    btn.setAttribute("aria-pressed", String(speaking));
    btn.textContent = speaking ? "⏹️ Dừng đọc" : "🔊 Đọc bài cho con nghe";
  }

  function stopSpeak() {
    speakToken += 1;
    if (canSpeak()) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setSpeakButtonState(false);
  }

  function cleanForSpeech(text) {
    return String(text || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function buildLessonSpeechText(l) {
    const parts = [
      `Bài học: ${l.title}.`,
      l.tagline,
      l.intro
    ];
    if (Array.isArray(l.materials) && l.materials.length) {
      const mats = l.materials.map(cleanForSpeech).filter(Boolean).join(", ");
      if (mats) parts.push(`Con cần chuẩn bị: ${mats}.`);
    }
    if (Array.isArray(l.steps) && l.steps.length) {
      l.steps.forEach((s, idx) => {
        parts.push(`Bước ${idx + 1}: ${s.name}. ${s.text}`);
      });
    }
    if (Array.isArray(l.tryMore) && l.tryMore.length) {
      parts.push(`Thử thêm vui hơn: ${l.tryMore.join(" ")}`);
    }
    return parts.join(" ");
  }

  function toggleSpeakLesson() {
    if (!canSpeak()) return;
    if (isSpeaking) {
      stopSpeak();
      return;
    }
    const l = LESSONS.find(x => x.id === currentId) || LESSONS[0];
    stopSpeak();
    const myToken = speakToken;
    try {
      const text = buildLessonSpeechText(l);
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "vi-VN";
      utter.rate = 0.95;
      try {
        const voices = window.speechSynthesis.getVoices() || [];
        const viVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith("vi"));
        if (viVoice) utter.voice = viVoice;
      } catch {}
      utter.onend = () => {
        if (myToken === speakToken) setSpeakButtonState(false);
      };
      utter.onerror = () => {
        if (myToken === speakToken) setSpeakButtonState(false);
      };
      setSpeakButtonState(true);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeakButtonState(false);
    }
  }

  function getGameProgressMessage(done, total) {
    if (done <= 0) return "Chơi một trò để hoàn thành trò đầu tiên nhé!";
    if (done < total) return `Con giỏi quá! Đã chơi xong ${done}/${total} trò rồi!`;
    return `Tuyệt vời! Con đã chinh phục đủ ${total} trò chơi! 🎉`;
  }

  function updateGameProgressUI(gamesMap) {
    const done = countGamesDone(gamesMap);
    const total = GAMES.length;
    const gd = $("#gameDoneCount"); if (gd) gd.textContent = String(done);
    const gt = $("#gameTotalCount"); if (gt) gt.textContent = String(total);
    const hgd = $("#homeGameDone"); if (hgd) hgd.textContent = String(done);
    const hgt = $("#homeGameTotal"); if (hgt) hgt.textContent = String(total);
    const msg = $("#gameProgressMsg"); if (msg) msg.textContent = getGameProgressMessage(done, total);
  }

  function syncStars(starsMap, gamesMap) {
    const n = countStars(starsMap);
    const top = $("#starCount"); if (top) top.textContent = String(n);
    const big = $("#starsBig"); if (big) big.textContent = String(n);
    const st = $("#starsTotal"); if (st) st.textContent = String(LESSONS.length);
    updateGameProgressUI(gamesMap);
  }

  function updateNav(activeTab) {
    $$(".nav-btn[data-go]").forEach(b => {
      const isActive = b.dataset.go === activeTab;
      b.classList.toggle("active", isActive);
      if (isActive && currentPage !== "lesson") {
        b.setAttribute("aria-current", "page");
      } else {
        b.removeAttribute("aria-current");
      }
    });
  }

  function parseHashPage() {
    const h = (location.hash || "").replace(/^#/, "").trim().toLowerCase();
    return VALID_PAGES.includes(h) ? h : "";
  }

  function replaceHash(name) {
    const targetHash = "#" + name;
    if (location.hash === targetHash) return;
    try {
      history.replaceState(null, "", targetHash);
    } catch {}
  }

  function getInitialPage() {
    const hashPage = parseHashPage();
    if (hashPage) return hashPage;
    try {
      if (document.referrer && document.referrer.includes("/games/")) {
        return "games";
      }
    } catch {}
    return "home";
  }

  function showPage(name) {
    stopSpeak();
    clearConfetti();
    currentPage = name;
    $$(".page").forEach(p => p.classList.toggle("active", p.id === "page-" + name));
    updateNav(name);
    scrollTopSmooth();
  }

  function setFilter(f, { render = true } = {}) {
    currentFilter = f || "all";
    $$(".filter-btn[data-pick]").forEach(b => {
      const isActive = b.dataset.pick === currentFilter;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
    if (render) renderChoose();
  }

  function go(name, { updateHash = true } = {}) {
    const target = VALID_PAGES.includes(name) ? name : "home";
    showPage(target);
    if (updateHash) replaceHash(target);
    const stars = load();
    const games = loadGames();
    syncStars(stars, games);
    if (target === "choose") renderChoose(stars);
    else if (target === "games") renderGames(games);
    else if (target === "stars") renderStars(stars);
    else renderHome(stars);
  }

  function lessonMatchesFilter(l, filter) {
    if (filter === "all") return true;
    return Array.isArray(l.categories) && l.categories.includes(filter);
  }

  function lessonCard(l, starsMap) {
    const done = !!(starsMap && starsMap[l.id]);
    return `
      <article class="lesson-card" data-open="${esc(l.id)}" role="button" tabindex="0" style="border-color:${esc(l.color)}55">
        ${done ? '<span class="done-badge">⭐ Đã xong</span>' : ''}
        <div class="card-icon" style="background:${esc(l.color)}22" aria-hidden="true">${l.icon}</div>
        <h3 class="card-title">${esc(l.title)}</h3>
        <p class="card-tag">${esc(l.tagline)}</p>
        <div class="card-bottom">
          <span class="age-pill">${esc(l.age)}</span>
          <span class="go-pill">Làm thôi!</span>
        </div>
      </article>`;
  }

  function gameCard(g, gamesMap) {
    const done = !!(gamesMap && gamesMap[g.id]);
    return `
      <a class="lesson-card game-card" href="./games/${esc(g.file)}" style="border-color:${esc(g.color)}88">
        ${done ? '<span class="done-badge">✅ Đã chơi</span>' : ''}
        <div class="card-icon" style="background:${esc(g.color)}66" aria-hidden="true">${g.icon}</div>
        <h3 class="card-title">${esc(g.name)}</h3>
        <p class="card-tag">${esc(g.desc)}</p>
        <div class="card-bottom">
          <span class="age-pill">Trò chơi</span>
          <span class="go-pill">Chơi!</span>
        </div>
      </a>`;
  }

  function renderHome(starsMap) {
    const stars = starsMap || load();
    const grid = $("#homeGrid");
    if (grid) grid.innerHTML = LESSONS.map(l => lessonCard(l, stars)).join("");
  }

  function renderChoose(starsMap) {
    const stars = starsMap || load();
    const list = LESSONS.filter(l => lessonMatchesFilter(l, currentFilter));
    const grid = $("#chooseGrid");
    if (grid) {
      grid.innerHTML = list.map(l => lessonCard(l, stars)).join("") ||
        `<p class="page-sub">Chưa có bài ở đây. Con chọn chỗ khác nhé!</p>`;
    }
  }

  function renderGames(gamesMap) {
    const games = gamesMap || loadGames();
    const grid = $("#gameGrid");
    if (grid) grid.innerHTML = GAMES.map(g => gameCard(g, games)).join("");
    updateGameProgressUI(games);
  }

  function openLesson(id) {
    if (currentPage === "home" || currentPage === "choose") {
      prevPage = currentPage;
    }
    stopSpeak();
    clearConfetti();
    const l = LESSONS.find(x => x.id === id) || LESSONS[0];
    currentId = l.id;
    const iconEl = $("#lIcon");
    if (iconEl) {
      iconEl.textContent = l.icon;
      iconEl.style.background = l.color + "22";
      iconEl.style.borderColor = l.color + "44";
    }
    $("#lAge").textContent = l.age + " • " + l.duration;
    $("#lTitle").textContent = l.title;
    $("#lTag").textContent = l.tagline;
    $("#lIntro").textContent = l.intro;
    $("#lMaterials").innerHTML = l.materials.map(m => `<span class="mat-chip">${esc(m)}</span>`).join("");
    $("#lSteps").innerHTML = l.steps.map((s, i) => `
      <div class="step-card">
        <div class="step-num">${i + 1}</div>
        <div class="step-body">
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.text)}</p>
        </div>
      </div>`).join("");
    $("#lTry").innerHTML = l.tryMore.map(t => `<li>${esc(t)}</li>`).join("");

    const stars = load();
    const done = !!stars[l.id];
    $("#doneArea").classList.toggle("hidden", done);
    $("#rewardArea").classList.toggle("hidden", !done);
    if (done) showReward(l, false);

    const speakBtn = $("#btnSpeak");
    if (speakBtn) {
      speakBtn.classList.toggle("hidden", !canSpeak());
      setSpeakButtonState(false);
    }

    currentPage = "lesson";
    $$(".page").forEach(p => p.classList.toggle("active", p.id === "page-lesson"));
    updateNav(prevPage === "home" ? "home" : "choose");
    scrollTopSmooth();
  }

  function showReward(l, celebrate) {
    $("#rewardCheer").textContent = l.cheer;
    $("#rewardSticker").textContent = l.icon;
    $("#doneArea").classList.add("hidden");
    $("#rewardArea").classList.remove("hidden");
    if (celebrate) burstConfetti();
  }

  function burstConfetti() {
    clearConfetti();
    if (prefersReducedMotion()) return;
    const box = $("#confetti");
    if (!box) return;
    const colors = ["#FF7AA8", "#FFD166", "#5BC8F5", "#7ED957", "#FFB067", "#BA68C8", "#FFFFFF"];
    for (let i = 0; i < 80; i++) {
      const p = document.createElement("i");
      const size = 8 + Math.random() * 12;
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[i % colors.length];
      p.style.width = size + "px";
      p.style.height = (size * 1.2) + "px";
      p.style.animationDelay = (Math.random() * 0.6) + "s";
      p.style.animationDuration = (1.2 + Math.random() * 1.2) + "s";
      box.appendChild(p);
    }
    confettiTimer = setTimeout(() => {
      confettiTimer = null;
      if (box) box.innerHTML = "";
    }, 2600);
  }

  function renderStars(starsMap) {
    const stars = starsMap || load();
    const n = countStars(stars);
    const big = $("#starsBig"); if (big) big.textContent = String(n);
    const st = $("#starsTotal"); if (st) st.textContent = String(LESSONS.length);
    const msg = $("#starsMsg");
    if (msg) {
      msg.textContent = n === 0
        ? "Làm một bài để nhận sao đầu tiên nha!"
        : (n < LESSONS.length
          ? `Con có ${n} sao rồi! Còn ${LESSONS.length - n} bài nữa thôi!`
          : `Tuyệt vời! Con có đủ ${LESSONS.length} sao rồi! 🎉`);
    }
    const grid = $("#starsGrid");
    if (grid) {
      grid.innerHTML = LESSONS.map(l => {
        const done = !!stars[l.id];
        return `
          <div class="star-card ${done ? "done" : ""}">
            <div class="star-card-icon" aria-hidden="true">${l.icon}</div>
            <h3>${esc(l.title)}</h3>
            <div class="star-badge ${done ? "got" : "notyet"}">${done ? "⭐ Con đã nhận sao!" : "Chưa có sao"}</div>
          </div>`;
      }).join("");
    }
  }

  function refreshAll() {
    const stars = load();
    const games = loadGames();
    syncStars(stars, games);
    renderHome(stars);
    renderChoose(stars);
    renderGames(games);
    renderStars(stars);
    if (currentPage === "lesson") {
      const l = LESSONS.find(x => x.id === currentId) || LESSONS[0];
      const done = !!stars[l.id];
      $("#doneArea").classList.toggle("hidden", done);
      $("#rewardArea").classList.toggle("hidden", !done);
      if (done) showReward(l, false);
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function bind() {
    document.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-go]");
      if (nav) { go(nav.dataset.go); return; }
      const open = e.target.closest("[data-open]");
      if (open) { openLesson(open.dataset.open); return; }
      const filter = e.target.closest("[data-pick]");
      if (filter) { setFilter(filter.dataset.pick); return; }
      const cat = e.target.closest("[data-filter]");
      if (cat) { setFilter(cat.dataset.filter, { render: false }); go("choose"); return; }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest("[data-open][role='button']");
      const nav = e.target.closest("[data-go][role='button']");
      const target = card || nav;
      if (!target) return;
      e.preventDefault();
      target.click();
    });

    $("#btnStart").addEventListener("click", () => go("choose"));
    const bg = $("#btnGames"); if (bg) bg.addEventListener("click", () => go("games"));
    $("#backToChoose").addEventListener("click", () => go(prevPage === "home" ? "home" : "choose"));

    const speakBtn = $("#btnSpeak");
    if (speakBtn) {
      speakBtn.addEventListener("click", toggleSpeakLesson);
    }

    $("#btnDone").addEventListener("click", () => {
      const l = LESSONS.find(x => x.id === currentId) || LESSONS[0];
      const stars = giveStar(l.id);
      showReward(l, true);
      renderHome(stars);
      renderChoose(stars);
      renderStars(stars);
      const rewardArea = $("#rewardArea");
      if (rewardArea && typeof rewardArea.scrollIntoView === "function") {
        try {
          rewardArea.scrollIntoView({
            behavior: prefersReducedMotion() ? "auto" : "smooth",
            block: "center"
          });
        } catch {}
      }
    });

    $("#btnNext").addEventListener("click", () => {
      const idx = LESSONS.findIndex(x => x.id === currentId);
      const next = LESSONS[(idx + 1) % LESSONS.length];
      openLesson(next.id);
    });

    $("#btnChoose").addEventListener("click", () => go("choose"));

    $("#btnReset").addEventListener("click", () => {
      if (confirm("Con muốn xóa hết sao bài học để làm lại từ đầu hả?")) {
        clearStars();
        refreshAll();
      }
    });

    const resetGamesBtn = $("#btnResetGames");
    if (resetGamesBtn) {
      resetGamesBtn.addEventListener("click", () => {
        if (confirm("Con muốn xóa dấu đã chơi để chơi lại các trò chơi từ đầu hả?")) {
          clearGames();
          refreshAll();
        }
      });
    }

    window.addEventListener("hashchange", () => {
      const page = parseHashPage();
      if (page && page !== currentPage) {
        go(page, { updateHash: false });
      }
    });

    window.addEventListener("pageshow", () => {
      refreshAll();
    });

    window.addEventListener("storage", (e) => {
      if (!e || !e.key || e.key === STORE || e.key === GAMES_STORE) {
        refreshAll();
      }
    });

    window.addEventListener("pagehide", () => {
      stopSpeak();
      clearConfetti();
    });
  }

  function init() {
    bind();
    const initial = getInitialPage();
    refreshAll();
    go(initial, { updateHash: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
