(function () {
  'use strict';

  const CATEGORIES = window.TABI_CATEGORIES || [];
  const PHRASES = window.TABI_PHRASES || [];
  const MENU_CATS = window.TABI_MENU_CATS || [];
  const MENU = window.TABI_MENU || [];

  const STORAGE_KEYS = {
    FAV: 'tabinote_favs_v1',
    THEME: 'tabinote_theme_v1',
    RATE: 'tabinote_rate_v1'
  };

  // ==================== 안전한 스토리지 헬퍼 ====================
  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Safari 스토리지 차단·사생활 보호 모드에서는 메모리 상태 유지
    }
  }

  function loadInitialFavs() {
    const raw = safeGetStorage(STORAGE_KEYS.FAV);
    if (!raw) return new Set();
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
    } catch (_) {
      return new Set();
    }
  }

  function loadInitialRate() {
    const val = Number(safeGetStorage(STORAGE_KEYS.RATE));
    return Number.isFinite(val) && val >= 500 && val <= 2000 ? val : 930;
  }

  // ==================== 상태 ====================
  const state = {
    tab: 'phrases',
    cat: 'all',
    type: 'all', // all | phrase | word
    mustOnly: false,
    phraseQuery: '',
    menuCat: 'all',
    menuQuery: '',
    favs: loadInitialFavs(),
    ratePer100: loadInitialRate(),
    // 퀴즈 상태
    quizMode: 'flash', // flash | choice
    quizPool: [],
    flashIdx: 0,
    knownIds: new Set(),
    choiceIdx: 0,
    choiceScore: 0,
    choiceAnswered: false,
    choiceQuestions: [],
    // 보여주기 모달 현재 아이템
    modalItem: null,
    deferredInstallPrompt: null
  };

  // ==================== 유틸 & 토스트 ====================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2000);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function saveFavs() {
    safeSetStorage(STORAGE_KEYS.FAV, JSON.stringify([...state.favs]));
  }

  function toggleFav(id) {
    if (state.favs.has(id)) {
      state.favs.delete(id);
      showToast('즐겨찾기에서 해제했어요');
    } else {
      state.favs.add(id);
      showToast('⭐ 즐겨찾기에 저장했어요');
    }
    saveFavs();
    renderPhrases();
    renderMenu();
    renderFavorites();
    if ($('#quizCatSelect') && $('#quizCatSelect').value === 'fav') {
      buildQuizPool(true);
    }
  }

  // ==================== 일본어 TTS 음성 재생 ====================
  let jpVoice = null;
  let activeUtterance = null;
  let speakTimer = null;

  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    jpVoice =
      voices.find((v) => v.lang === 'ja-JP' && /Kyoko|O-Ren|Google|Haruka|Nanami/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ja')) ||
      null;
  }

  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function sanitizeForSpeech(text) {
    return String(text || '')
      .replace(/\(.*?\)/g, '')
      .replace(/（.*?）/g, '')
      .replace(/\s*\/\s*/g, '、')
      .replace(/\s*・\s*/g, '、')
      .trim();
  }

  function getSpeakText(item) {
    if (!item) return '';
    return item.speakText || item.jp || item.kana || '';
  }

  function speakJP(text, rate = 1.0) {
    if (!('speechSynthesis' in window)) {
      showToast('이 브라우저에서는 음성 재생을 지원하지 않아요');
      return;
    }
    try {
      const clean = sanitizeForSpeech(text);
      if (!clean) return;
      clearTimeout(speakTimer);
      const synth = window.speechSynthesis;
      if (synth.paused) synth.resume();

      const doSpeak = () => {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = 'ja-JP';
        utter.rate = rate;
        if (jpVoice) utter.voice = jpVoice;
        activeUtterance = utter;
        utter.onend = () => {
          if (activeUtterance === utter) activeUtterance = null;
        };
        utter.onerror = () => {
          if (activeUtterance === utter) activeUtterance = null;
        };
        synth.speak(utter);
        showToast(rate < 0.8 ? '🐢 천천히 재생 중...' : '🔊 일본어 재생 중...');
      };

      if (synth.speaking || synth.pending) {
        synth.cancel();
        speakTimer = setTimeout(doSpeak, 45);
      } else {
        doSpeak();
      }
    } catch (_) {
      showToast('음성 재생에 실패했어요');
    }
  }

  // ==================== 다크모드 & 오프라인 ====================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    $('#themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
    const meta = $('#themeColorMeta');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#111419' : '#1E3A5F');
    safeSetStorage(STORAGE_KEYS.THEME, theme);
  }

  function initTheme() {
    const saved = safeGetStorage(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  function updateOnlineStatus() {
    const badge = $('#offlineBadge');
    if (navigator.onLine) {
      badge.classList.add('hidden');
    } else {
      badge.classList.remove('hidden');
    }
  }

  // ==================== 공통 카드 HTML ====================
  function buildCardHTML(item, badgeLabel) {
    const isFav = state.favs.has(item.id);
    const tipText = item.tip || item.desc || '';
    return `
      <article class="phrase-card" data-id="${escapeHtml(item.id)}">
        <div class="card-top">
          <div class="card-badges">
            <span class="badge">${escapeHtml(badgeLabel)}</span>
            ${item.must ? '<span class="badge must">필수</span>' : ''}
            ${item.type === 'word' ? '<span class="badge word">단어</span>' : ''}
          </div>
          <button class="fav-btn ${isFav ? 'active' : ''}" data-action="fav" data-id="${escapeHtml(item.id)}" type="button" aria-label="${isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}">
            ${isFav ? '★' : '☆'}
          </button>
        </div>
        <p class="card-ko">${escapeHtml(item.ko)}</p>
        <div class="card-read-box">${escapeHtml(item.koRead)}</div>
        <p class="card-jp">${escapeHtml(item.jp)}</p>
        <p class="card-kana">${escapeHtml(item.kana)}</p>
        ${tipText ? `<p class="card-tip">💡 ${escapeHtml(tipText)}</p>` : ''}
        <div class="card-actions">
          <button class="pill-btn primary" data-action="speak" data-id="${escapeHtml(item.id)}" type="button">🔊 듣기</button>
          <button class="pill-btn" data-action="slow" data-id="${escapeHtml(item.id)}" type="button">🐢 천천히</button>
          <button class="pill-btn show-btn" data-action="show" data-id="${escapeHtml(item.id)}" type="button">📱 보여주기</button>
        </div>
      </article>
    `;
  }

  function findItemById(id) {
    return PHRASES.find((x) => x.id === id) || MENU.find((x) => x.id === id) || null;
  }

  function bindCardEvents(container) {
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const item = findItemById(id);
      if (!item) return;

      if (action === 'fav') {
        toggleFav(id);
      } else if (action === 'speak') {
        speakJP(getSpeakText(item), 1.0);
      } else if (action === 'slow') {
        speakJP(getSpeakText(item), 0.68);
      } else if (action === 'show') {
        openShowModal(item);
      }
    });
  }

  // ==================== 1. 상황회화 탭 ====================
  function renderCategoryGrid() {
    const grid = $('#categoryGrid');
    grid.innerHTML = CATEGORIES.map((c) => {
      const cnt = PHRASES.filter((p) => p.cat === c.id).length;
      const active = state.cat === c.id;
      return `
        <button class="cat-card ${active ? 'active' : ''}" data-cat="${c.id}" type="button" aria-pressed="${active}">
          <span class="cat-emoji">${c.icon}</span>
          <span class="cat-name">${escapeHtml(c.shortName)}</span>
          <span class="cat-cnt">${cnt}개</span>
        </button>
      `;
    }).join('');
  }

  function getCatName(catId) {
    const found = CATEGORIES.find((c) => c.id === catId);
    return found ? `${found.icon} ${found.shortName}` : '여행';
  }

  function renderPhrases() {
    const q = state.phraseQuery.trim().toLowerCase();
    const filtered = PHRASES.filter((item) => {
      if (state.cat !== 'all' && item.cat !== state.cat) return false;
      if (state.type !== 'all' && item.type !== state.type) return false;
      if (state.mustOnly && !item.must) return false;
      if (q) {
        const hay = `${item.ko} ${item.koRead} ${item.jp} ${item.kana} ${item.tip || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const title = state.cat === 'all' ? '전체 상황 표현' : getCatName(state.cat);
    $('#phraseListTitle').textContent = q ? `"${state.phraseQuery}" 검색 결과` : title;
    $('#phraseCount').textContent = `${filtered.length}개`;

    const listEl = $('#phraseList');
    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">🔍</div>
          <p>조건에 맞는 표현이 없어요.<br/>다른 키워드나 필터로 찾아보세요.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map((item) => buildCardHTML(item, getCatName(item.cat))).join('');
  }

  // ==================== 2. 메뉴판 사전 탭 ====================
  function getMenuCatName(catId) {
    const found = MENU_CATS.find((c) => c.id === catId);
    return found ? `${found.icon} ${found.name}` : '메뉴';
  }

  function renderMenuCatBar() {
    const bar = $('#menuCatBar');
    let html = `<button class="cat-chip ${state.menuCat === 'all' ? 'active' : ''}" data-mcat="all" type="button" aria-pressed="${state.menuCat === 'all'}">전체 (${MENU.length})</button>`;
    MENU_CATS.forEach((c) => {
      const cnt = MENU.filter((m) => m.cat === c.id).length;
      const active = state.menuCat === c.id;
      html += `<button class="cat-chip ${active ? 'active' : ''}" data-mcat="${c.id}" type="button" aria-pressed="${active}">${c.icon} ${escapeHtml(c.name)} (${cnt})</button>`;
    });
    bar.innerHTML = html;
  }

  function renderMenu() {
    const q = state.menuQuery.trim().toLowerCase();
    const filtered = MENU.filter((item) => {
      if (state.menuCat !== 'all' && item.cat !== state.menuCat) return false;
      if (q) {
        const hay = `${item.ko} ${item.koRead} ${item.jp} ${item.kana} ${item.desc || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    $('#menuListTitle').textContent = q
      ? `"${state.menuQuery}" 메뉴 검색`
      : state.menuCat === 'all'
      ? '전체 메뉴판 단어'
      : getMenuCatName(state.menuCat);
    $('#menuCount').textContent = `${filtered.length}개`;

    const listEl = $('#menuList');
    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">🍢</div>
          <p>찾는 메뉴 단어가 없어요.</p>
        </div>
      `;
      return;
    }
    listEl.innerHTML = filtered.map((item) => buildCardHTML(item, getMenuCatName(item.cat))).join('');
  }

  // ==================== 3. 플래시카드 & 4지선다 퀴즈 ====================
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildQuizPool(silent = false) {
    const scope = $('#quizCatSelect').value;
    let pool = [];
    if (scope === 'all') {
      pool = [...PHRASES, ...MENU];
    } else if (scope === 'must') {
      pool = PHRASES.filter((p) => p.must);
    } else if (scope === 'fav') {
      pool = [...PHRASES, ...MENU].filter((x) => state.favs.has(x.id));
    } else if (scope === 'menu') {
      pool = [...MENU];
    } else {
      pool = PHRASES.filter((p) => p.cat === scope);
    }

    if (pool.length === 0) {
      if (!silent) showToast('선택한 범위에 항목이 없어 필수 표현으로 불러왔어요');
      pool = PHRASES.filter((p) => p.must);
    }

    state.quizPool = shuffle(pool);
    state.flashIdx = 0;
    state.knownIds = new Set();
    renderFlashCard(true);
    initChoiceQuiz();
  }

  function renderFlashCard(instantReset = false) {
    const pool = state.quizPool;
    if (!pool.length) return;
    const item = pool[state.flashIdx % pool.length];
    const card = $('#flashCard');
    const inner = card.querySelector('.flash-card-inner');

    if (instantReset && card.classList.contains('flipped') && inner) {
      // 다음 카드 정답이 되돌아가며 0.2초 노출되는 현상 방지
      inner.style.transition = 'none';
      card.classList.remove('flipped');
      void inner.offsetHeight;
      inner.style.transition = '';
    } else {
      card.classList.remove('flipped');
    }

    const label = PHRASES.some((p) => p.id === item.id) ? getCatName(item.cat) : getMenuCatName(item.cat);
    $('#flashCatTag').textContent = label;
    $('#flashFrontText').textContent = item.ko;
    $('#flashBackRead').textContent = item.koRead;
    $('#flashBackJp').textContent = item.jp;
    $('#flashBackKana').textContent = item.kana;

    const total = pool.length;
    const cur = (state.flashIdx % total) + 1;
    $('#flashProgressText').textContent = `${cur} / ${total}`;
    $('#flashKnownText').textContent = `외웠어요: ${state.knownIds.size}`;
    $('#flashProgressFill').style.width = `${Math.round((cur / total) * 100)}%`;
  }

  function initChoiceQuiz() {
    const allItems = [...PHRASES, ...MENU];
    const pool = state.quizPool.length >= 1 ? state.quizPool : shuffle(allItems);
    const totalQ = Math.min(10, pool.length);
    state.choiceQuestions = pool.slice(0, totalQ).map((correct) => {
      const usedJp = new Set([correct.jp]);
      const usedRead = new Set([correct.koRead]);
      const distractors = [];
      for (const cand of shuffle(allItems)) {
        if (cand.id === correct.id) continue;
        if (usedJp.has(cand.jp) || usedRead.has(cand.koRead)) continue;
        usedJp.add(cand.jp);
        usedRead.add(cand.koRead);
        distractors.push(cand);
        if (distractors.length === 3) break;
      }
      return {
        correct,
        options: shuffle([correct, ...distractors])
      };
    });
    state.choiceIdx = 0;
    state.choiceScore = 0;
    state.choiceAnswered = false;
    $('#choiceCard').classList.remove('hidden');
    $('#choiceResult').classList.add('hidden');
    renderChoiceQuestion();
  }

  function renderChoiceQuestion() {
    const q = state.choiceQuestions[state.choiceIdx];
    if (!q) return;
    state.choiceAnswered = false;
    const total = state.choiceQuestions.length;
    $('#choiceProgressText').textContent = `문제 ${state.choiceIdx + 1} / ${total}`;
    $('#choiceScoreText').textContent = `정답: ${state.choiceScore}`;
    $('#choiceProgressFill').style.width = `${Math.round(((state.choiceIdx + 1) / total) * 100)}%`;

    const label = PHRASES.some((p) => p.id === q.correct.id) ? getCatName(q.correct.cat) : getMenuCatName(q.correct.cat);
    $('#choiceCatTag').textContent = label;
    $('#choiceQuestion').textContent = q.correct.ko;

    const optsEl = $('#choiceOptions');
    optsEl.innerHTML = q.options
      .map(
        (opt, i) => `
        <button class="choice-opt" data-opt-idx="${i}" type="button">
          <span class="opt-read">${escapeHtml(opt.koRead)}</span>
          <span class="opt-jp">${escapeHtml(opt.jp)}</span>
        </button>
      `
      )
      .join('');

    $('#choiceFeedback').classList.add('hidden');
    $('#choiceNextBtn').classList.add('hidden');
  }

  function handleChoiceAnswer(optIdx) {
    if (state.choiceAnswered) return;
    state.choiceAnswered = true;
    const q = state.choiceQuestions[state.choiceIdx];
    const chosen = q.options[optIdx];
    const isRight = chosen.id === q.correct.id;

    if (isRight) state.choiceScore += 1;

    $$('#choiceOptions .choice-opt').forEach((btn, idx) => {
      const opt = q.options[idx];
      if (opt.id === q.correct.id) btn.classList.add('correct');
      else if (idx === optIdx) btn.classList.add('wrong');
    });

    const fb = $('#choiceFeedback');
    fb.innerHTML = isRight
      ? `⭕ 정답입니다! <strong>${escapeHtml(q.correct.koRead)}</strong>`
      : `❌ 아쉬워요! 정답은 <strong>${escapeHtml(q.correct.koRead)}</strong> (${escapeHtml(q.correct.jp)})`;
    fb.classList.remove('hidden');

    speakJP(getSpeakText(q.correct), 1.0);
    $('#choiceScoreText').textContent = `정답: ${state.choiceScore}`;
    const nextBtn = $('#choiceNextBtn');
    nextBtn.textContent = state.choiceIdx + 1 < state.choiceQuestions.length ? '다음 문제 →' : '결과 보기 🎉';
    nextBtn.classList.remove('hidden');
  }

  function showChoiceResult() {
    $('#choiceCard').classList.add('hidden');
    $('#choiceResult').classList.remove('hidden');
    const total = state.choiceQuestions.length;
    const pct = Math.round((state.choiceScore / total) * 100);
    $('#choiceResultEmoji').textContent = pct >= 80 ? '🏆' : pct >= 50 ? '👏' : '🔥';
    $('#choiceResultTitle').textContent = pct >= 80 ? '일본 여행 준비 완료!' : pct >= 50 ? '꽤 잘 아시네요!' : '조금만 더 익혀볼까요?';
    $('#choiceResultScore').textContent = `${total}문제 중 ${state.choiceScore}개 정답 (${pct}점)`;
  }

  // ==================== 4. 환율 계산기 & 일본어 숫자 읽기 ====================
  function numberToJapanese(num) {
    const n = Math.max(0, Math.round(Number(num) || 0));
    if (n === 0) return { kana: 'ぜろえん', ko: '제로 엔', jp: '0円' };
    if (n > 99999999) return { kana: 'いちおくえんいじょう', ko: '1억 엔 이상', jp: `${n.toLocaleString()}円` };

    const onesKana = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
    const onesKo = ['', '이치', '니', '산', '욘', '고', '로쿠', '나나', '하치', '큐'];

    function under10000(val, isManBlock = false, beforeYen = false) {
      let kana = '';
      const ko = [];
      const thou = Math.floor(val / 1000);
      const hund = Math.floor((val % 1000) / 100);
      const ten = Math.floor((val % 100) / 10);
      const one = val % 10;

      if (thou > 0) {
        if (thou === 1) {
          if (isManBlock) { kana += 'いっせん'; ko.push('잇센'); }
          else { kana += 'せん'; ko.push('센'); }
        } else if (thou === 3) { kana += 'さんぜん'; ko.push('산젠'); }
        else if (thou === 8) { kana += 'はっせん'; ko.push('핫센'); }
        else { kana += onesKana[thou] + 'せん'; ko.push(onesKo[thou] + '센'); }
      }
      if (hund > 0) {
        if (hund === 1) { kana += 'ひゃく'; ko.push('햐쿠'); }
        else if (hund === 3) { kana += 'さんびゃく'; ko.push('산뱌쿠'); }
        else if (hund === 6) { kana += 'ろっぴゃく'; ko.push('롯퍄쿠'); }
        else if (hund === 8) { kana += 'はっぴゃく'; ko.push('핫퍄쿠'); }
        else { kana += onesKana[hund] + 'ひゃく'; ko.push(onesKo[hund] + '햐쿠'); }
      }
      if (ten > 0) {
        if (ten === 1) { kana += 'じゅう'; ko.push('주'); }
        else { kana += onesKana[ten] + 'じゅう'; ko.push(onesKo[ten] + '주'); }
      }
      if (one > 0) {
        if (beforeYen && one === 4) {
          kana += 'よ';
          ko.push('요');
        } else {
          kana += onesKana[one];
          ko.push(onesKo[one]);
        }
      }
      return { kana, ko: ko.join(' ') };
    }

    const man = Math.floor(n / 10000);
    const rest = n % 10000;
    let totalKana = '';
    const totalKo = [];

    if (man > 0) {
      const m = under10000(man, true, false);
      totalKana += m.kana + 'まん';
      totalKo.push(m.ko + '만');
    }
    if (rest > 0) {
      const r = under10000(rest, false, true);
      totalKana += r.kana;
      totalKo.push(r.ko);
    }

    return {
      kana: totalKana + 'えん',
      ko: totalKo.join(' ') + ' 엔',
      jp: `${n.toLocaleString()}円`
    };
  }

  function getSanitizedJpy() {
    const raw = $('#jpyInput').value.trim();
    if (raw === '') return 0;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  }

  function updateCalcFromJpy() {
    const raw = $('#jpyInput').value.trim();
    if (raw === '') {
      $('#krwInput').value = '';
      updateCalcExtras(0);
      return;
    }
    const jpy = getSanitizedJpy();
    const krw = Math.round((jpy * state.ratePer100) / 100);
    $('#krwInput').value = String(krw);
    updateCalcExtras(jpy);
  }

  function updateCalcFromKrw() {
    const raw = $('#krwInput').value.trim();
    if (raw === '') {
      $('#jpyInput').value = '';
      updateCalcExtras(0);
      return;
    }
    const krw = Math.max(0, Math.round(Number(raw) || 0));
    const jpy = Math.round((krw * 100) / state.ratePer100);
    $('#jpyInput').value = String(jpy);
    updateCalcExtras(jpy);
  }

  function updateCalcExtras(jpy) {
    const taxAddedJpy = Math.round(jpy * 1.1);
    const taxAddedKrw = Math.round((taxAddedJpy * state.ratePer100) / 100);
    $('#taxAddedText').textContent = `¥${taxAddedJpy.toLocaleString()} (약 ${taxAddedKrw.toLocaleString()}원)`;

    const taxFreeJpy = Math.round(jpy / 1.1);
    const taxFreeKrw = Math.round((taxFreeJpy * state.ratePer100) / 100);
    $('#taxFreeText').textContent = `¥${taxFreeJpy.toLocaleString()} (약 ${taxFreeKrw.toLocaleString()}원)`;

    const people = Number($('#splitCount').value) || 2;
    const eachJpy = Math.round(jpy / people);
    const eachKrw = Math.round((eachJpy * state.ratePer100) / 100);
    $('#dutchText').textContent = `1인 ¥${eachJpy.toLocaleString()} (약 ${eachKrw.toLocaleString()}원)`;

    const jpNum = numberToJapanese(jpy);
    $('#jpNumRead').textContent = jpNum.ko;
    $('#jpNumKana').textContent = `${jpNum.jp} · ${jpNum.kana}`;
  }

  function renderCounters() {
    const people = [
      { n: '1명', r: '히토리', jp: '1人', k: 'ひとり' },
      { n: '2명', r: '후타리', jp: '2人', k: 'ふたり' },
      { n: '3명', r: '산닌', jp: '3人', k: 'さんにん' },
      { n: '4명', r: '요닌', jp: '4人', k: 'よにん' },
      { n: '5명', r: '고닌', jp: '5人', k: 'ごにん' },
      { n: '6명', r: '로쿠닌', jp: '6人', k: 'ろくにん' }
    ];
    const items = [
      { n: '1개', r: '히토츠', jp: '1つ', k: 'ひとつ' },
      { n: '2개', r: '후타츠', jp: '2つ', k: 'ふたつ' },
      { n: '3개', r: '밋츠', jp: '3つ', k: 'みっつ' },
      { n: '4개', r: '욧츠', jp: '4つ', k: 'よっつ' },
      { n: '5개', r: '이츠츠', jp: '5つ', k: 'いつつ' },
      { n: '6개', r: '뭇츠', jp: '6つ', k: 'むっつ' }
    ];

    const renderGrid = (el, arr) => {
      el.innerHTML = arr
        .map(
          (c) => `
          <button class="counter-btn" data-say="${c.k}" type="button">
            <span class="c-num">${c.n}</span>
            <span class="c-read">${c.r}</span>
            <span class="c-jp">${c.jp} (${c.k})</span>
          </button>
        `
        )
        .join('');
      el.addEventListener('click', (e) => {
        const b = e.target.closest('.counter-btn');
        if (b) speakJP(b.dataset.say, 0.95);
      });
    };

    renderGrid($('#peopleCounterGrid'), people);
    renderGrid($('#itemCounterGrid'), items);
  }

  // ==================== 5. 즐겨찾기 탭 ====================
  function renderFavorites() {
    const all = [...PHRASES, ...MENU];
    const favItems = all.filter((x) => state.favs.has(x.id));
    $('#favCount').textContent = `${favItems.length}개`;
    const listEl = $('#favList');
    if (favItems.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">⭐</div>
          <p>아직 저장한 표현이 없어요.<br/>카드 오른쪽 위 <strong>☆</strong> 버튼을 눌러 자주 쓰는 표현을 모아두세요!</p>
        </div>
      `;
      return;
    }
    listEl.innerHTML = favItems
      .map((item) => {
        const label = PHRASES.some((p) => p.id === item.id) ? getCatName(item.cat) : getMenuCatName(item.cat);
        return buildCardHTML(item, label);
      })
      .join('');
  }

  // ==================== 모달 제어 (스크롤 잠금 & ESC) ====================
  function syncBodyScrollLock() {
    const hasOpenModal = $$('.modal').some((m) => !m.classList.contains('hidden'));
    document.body.style.overflow = hasOpenModal ? 'hidden' : '';
  }

  function openShowModal(item) {
    state.modalItem = item;
    $('#showJp').textContent = item.jp;
    $('#showKana').textContent = item.kana || '';
    $('#showKo').textContent = item.ko || '';
    $('#showRead').textContent = item.koRead ? `[ ${item.koRead} ]` : '';
    $('#showCardRotatable').classList.remove('rotated');
    $('#showModal').classList.remove('hidden');
    syncBodyScrollLock();
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('hidden');
      syncBodyScrollLock();
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('hidden');
      syncBodyScrollLock();
    }
  }

  function closeAllModals() {
    $$('.modal').forEach((m) => m.classList.add('hidden'));
    syncBodyScrollLock();
  }

  // ==================== 탭 전환 ====================
  function switchTab(tab) {
    state.tab = tab;
    $$('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${tab}`);
    if (target) target.classList.add('active');

    $$('.nav-item').forEach((n) => {
      const isActive = n.dataset.tab === tab;
      n.classList.toggle('active', isActive);
      n.setAttribute('aria-current', isActive ? 'page' : 'false');
    });
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (tab === 'favorites') renderFavorites();
    if (tab === 'quiz') {
      if (state.quizPool.length === 0 || $('#quizCatSelect').value === 'fav') {
        buildQuizPool(true);
      }
    }
  }

  // ==================== PWA 설치 & Service Worker ====================
  function initPWA() {
    // 이미 홈 화면 설치 앱(Standalone)으로 실행 중이면 설치 안내 버튼 숨김
    const isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    if (isStandalone) {
      $('#installBtn').classList.add('hidden');
    }

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      $('#nativeInstallBtn').classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      $('#installBtn').classList.add('hidden');
      $('#nativeInstallBtn').classList.add('hidden');
    });

    $('#nativeInstallBtn').addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      const { outcome } = await state.deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        showToast('🎉 홈 화면에 설치되었습니다!');
        closeModal('installModal');
      }
      state.deferredInstallPrompt = null;
      $('#nativeInstallBtn').classList.add('hidden');
    });
  }

  // ==================== 이벤트 바인딩 ====================
  function initEvents() {
    // 하단 탭
    $$('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // 헤더 버튼
    $('#themeBtn').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });
    $('#installBtn').addEventListener('click', () => openModal('installModal'));

    // 모달 닫기 (클릭 + ESC)
    document.addEventListener('click', (e) => {
      const closeTarget = e.target.closest('[data-close]');
      if (closeTarget) closeModal(closeTarget.dataset.close);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // 보여주기 모달 버튼
    $('#showSpeakBtn').addEventListener('click', () => state.modalItem && speakJP(getSpeakText(state.modalItem), 1.0));
    $('#showSlowBtn').addEventListener('click', () => state.modalItem && speakJP(getSpeakText(state.modalItem), 0.68));
    $('#showFlipBtn').addEventListener('click', () => $('#showCardRotatable').classList.toggle('rotated'));

    // 상황회화 검색 & 필터
    const pSearch = $('#phraseSearch');
    const pClear = $('#phraseSearchClear');
    pSearch.addEventListener('input', () => {
      state.phraseQuery = pSearch.value;
      pClear.classList.toggle('hidden', !pSearch.value);
      renderPhrases();
    });
    pClear.addEventListener('click', () => {
      pSearch.value = '';
      state.phraseQuery = '';
      pClear.classList.add('hidden');
      renderPhrases();
      pSearch.focus();
    });

    $$('#view-phrases .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.type = btn.dataset.type;
        $$('#view-phrases .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderPhrases();
      });
    });

    $('#mustOnlyBtn').addEventListener('click', () => {
      state.mustOnly = !state.mustOnly;
      $('#mustOnlyBtn').classList.toggle('active', state.mustOnly);
      $('#mustOnlyBtn').setAttribute('aria-pressed', String(state.mustOnly));
      renderPhrases();
    });

    $('#categoryGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-cat]');
      if (!card) return;
      const clicked = card.dataset.cat;
      state.cat = state.cat === clicked ? 'all' : clicked;
      renderCategoryGrid();
      renderPhrases();
    });

    // 메뉴 검색 & 카테고리
    const mSearch = $('#menuSearch');
    const mClear = $('#menuSearchClear');
    mSearch.addEventListener('input', () => {
      state.menuQuery = mSearch.value;
      mClear.classList.toggle('hidden', !mSearch.value);
      renderMenu();
    });
    mClear.addEventListener('click', () => {
      mSearch.value = '';
      state.menuQuery = '';
      mClear.classList.add('hidden');
      renderMenu();
      mSearch.focus();
    });
    $('#menuCatBar').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-mcat]');
      if (!chip) return;
      state.menuCat = chip.dataset.mcat;
      renderMenuCatBar();
      renderMenu();
    });

    // 카드 버튼 이벤트 (회화/메뉴/즐겨찾기)
    bindCardEvents($('#phraseList'));
    bindCardEvents($('#menuList'));
    bindCardEvents($('#favList'));

    // 퀴즈 이벤트
    $('#modeFlashBtn').addEventListener('click', () => {
      state.quizMode = 'flash';
      $('#modeFlashBtn').classList.add('active');
      $('#modeFlashBtn').setAttribute('aria-selected', 'true');
      $('#modeChoiceBtn').classList.remove('active');
      $('#modeChoiceBtn').setAttribute('aria-selected', 'false');
      $('#flashPanel').classList.remove('hidden');
      $('#choicePanel').classList.add('hidden');
    });
    $('#modeChoiceBtn').addEventListener('click', () => {
      state.quizMode = 'choice';
      $('#modeChoiceBtn').classList.add('active');
      $('#modeChoiceBtn').setAttribute('aria-selected', 'true');
      $('#modeFlashBtn').classList.remove('active');
      $('#modeFlashBtn').setAttribute('aria-selected', 'false');
      $('#choicePanel').classList.remove('hidden');
      $('#flashPanel').classList.add('hidden');
      if (state.choiceQuestions.length === 0) initChoiceQuiz();
    });
    $('#quizCatSelect').addEventListener('change', () => buildQuizPool(false));
    $('#quizShuffleBtn').addEventListener('click', () => {
      buildQuizPool(false);
      showToast('🔀 카드를 새로 섞었어요');
    });

    $('#flashCard').addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      $('#flashCard').classList.toggle('flipped');
    });
    $('#flashCard').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        $('#flashCard').classList.toggle('flipped');
      }
    });
    $('#flashSpeakBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      const item = state.quizPool[state.flashIdx % state.quizPool.length];
      if (item) speakJP(getSpeakText(item), 1.0);
    });
    $('#flashSlowBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      const item = state.quizPool[state.flashIdx % state.quizPool.length];
      if (item) speakJP(getSpeakText(item), 0.68);
    });
    $('#flashKnownBtn').addEventListener('click', () => {
      const item = state.quizPool[state.flashIdx % state.quizPool.length];
      if (item) state.knownIds.add(item.id);
      state.flashIdx += 1;
      renderFlashCard(true);
    });
    $('#flashUnknownBtn').addEventListener('click', () => {
      const item = state.quizPool[state.flashIdx % state.quizPool.length];
      if (item) state.knownIds.delete(item.id);
      state.flashIdx += 1;
      renderFlashCard(true);
    });

    $('#choiceOptions').addEventListener('click', (e) => {
      const btn = e.target.closest('.choice-opt');
      if (!btn) return;
      handleChoiceAnswer(Number(btn.dataset.optIdx));
    });
    $('#choiceNextBtn').addEventListener('click', () => {
      if (state.choiceIdx + 1 < state.choiceQuestions.length) {
        state.choiceIdx += 1;
        renderChoiceQuestion();
      } else {
        showChoiceResult();
      }
    });
    $('#choiceRestartBtn').addEventListener('click', initChoiceQuiz);

    // 환율 계산기 & 숫자 읽기 이벤트
    $('#rateDisplay').textContent = state.ratePer100;
    $('#rateInput').value = state.ratePer100;
    $('#krwInput').placeholder = String(state.ratePer100 * 10);

    $('#editRateBtn').addEventListener('click', () => $('#rateEditor').classList.toggle('hidden'));
    $('#saveRateBtn').addEventListener('click', () => {
      const v = Number($('#rateInput').value);
      if (Number.isFinite(v) && v >= 500 && v <= 2000) {
        state.ratePer100 = v;
        safeSetStorage(STORAGE_KEYS.RATE, String(v));
        $('#rateDisplay').textContent = v;
        $('#krwInput').placeholder = String(v * 10);
        $('#rateEditor').classList.add('hidden');
        updateCalcFromJpy();
        showToast(`환율을 100엔 = ${v}원으로 저장했어요`);
      } else {
        showToast('환율은 500 ~ 2,000원 사이로 입력해 주세요');
      }
    });

    $('#jpyInput').addEventListener('input', updateCalcFromJpy);
    $('#krwInput').addEventListener('input', updateCalcFromKrw);
    $('#splitCount').addEventListener('change', updateCalcFromJpy);
    $$('.quick-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $('#jpyInput').value = chip.dataset.jpy;
        updateCalcFromJpy();
      });
    });

    $('#speakNumBtn').addEventListener('click', () => {
      const jpy = getSanitizedJpy();
      const jpNum = numberToJapanese(jpy);
      speakJP(jpNum.kana, 0.92);
    });
    $('#showNumBtn').addEventListener('click', () => {
      const jpy = getSanitizedJpy();
      const jpNum = numberToJapanese(jpy);
      const krw = Math.round((jpy * state.ratePer100) / 100);
      openShowModal({
        jp: jpNum.jp,
        kana: jpNum.kana,
        speakText: jpNum.kana,
        ko: `약 ${krw.toLocaleString()}원`,
        koRead: jpNum.ko
      });
    });

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
  }

  // ==================== 초기화 ====================
  initTheme();
  updateOnlineStatus();
  renderCategoryGrid();
  renderPhrases();
  renderMenuCatBar();
  renderMenu();
  renderCounters();
  updateCalcFromJpy();
  initEvents();
  initPWA();
})();
