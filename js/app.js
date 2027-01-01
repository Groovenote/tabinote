(function () {
  'use strict';

  const CATEGORIES = window.TABI_CATEGORIES || [];
  const PHRASES = window.TABI_PHRASES || [];
  const VOCAB_CATS = window.TABI_VOCAB_CATS || [];
  const VOCAB = window.TABI_VOCAB || [];
  const MENU_CATS = window.TABI_MENU_CATS || [];
  const MENU = window.TABI_MENU || [];
  const GRAMMAR_UNITS = window.TABI_GRAMMAR_UNITS || [];
  const GRAMMAR = window.TABI_GRAMMAR || [];
  const KANA_DATA = window.TABI_KANA || { basic: [], voiced: [], yoon: [] };
  const VERB_TABLE = window.TABI_VERB_TABLE || [];

  const STORAGE_KEYS = {
    FAV: 'tabinote_favs_v1',
    THEME: 'tabinote_theme_v1',
    RATE: 'tabinote_rate_v1',
    GEMINI_KEY: 'tabinote_gemini_key_v1',
    CAM_HISTORY: 'tabinote_cam_history_v1',
    GRAMMAR_DONE: 'tabinote_grammar_done_v1',
    LOCAL_SHORTCUT: 'tabinote_shortcut_name_v1'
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
    } catch (_) {}
  }

  function loadStringSet(key) {
    const raw = safeGetStorage(key);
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

  function loadInitialCamHistory() {
    const raw = safeGetStorage(STORAGE_KEYS.CAM_HISTORY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
    } catch (_) {
      return [];
    }
  }

  // ==================== 상태 ====================
  const state = {
    tab: 'phrases',
    // 1. 회화
    cat: 'all',
    mustOnly: false,
    phraseQuery: '',
    // 2. 단어장 / 메뉴사전
    vocabSubTab: 'vocab', // vocab | menu
    vocabCat: 'all',
    menuCat: 'all',
    vocabQuery: '',
    // 3. 문법교재
    grammarSubTab: 'lessons', // lessons | kana | verbs
    grammarUnit: 'all',
    grammarQuery: '',
    grammarDone: loadStringSet(STORAGE_KEYS.GRAMMAR_DONE),
    grammarOpenId: 'g-01',
    kanaType: 'basic', // basic | voiced | yoon
    // 4. 퀴즈·도구
    studySubTab: 'quiz', // quiz | tools
    quizMode: 'flash', // flash | choice
    quizPool: [],
    flashIdx: 0,
    knownIds: new Set(),
    choiceIdx: 0,
    choiceScore: 0,
    choiceAnswered: false,
    choiceQuestions: [],
    // 공용
    favs: loadStringSet(STORAGE_KEYS.FAV),
    ratePer100: loadInitialRate(),
    modalItem: null,
    deferredInstallPrompt: null,
    // AI 사진 번역
    camMode: 'menu',
    geminiKey: (safeGetStorage(STORAGE_KEYS.GEMINI_KEY) || '').trim(),
    shortcutName: (safeGetStorage(STORAGE_KEYS.LOCAL_SHORTCUT) || '타비노트번역').trim() || '타비노트번역',
    localPanelManual: null, // null이면 오프라인 시 자동 열림, true/false면 수동 제어
    lastPhoto: null,
    lastCamResult: null,
    camHistory: loadInitialCamHistory()
  };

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

  function updateFavBadge() {
    const badge = $('#favBadgeCount');
    if (!badge) return;
    const cnt = state.favs.size;
    badge.textContent = cnt > 99 ? '99+' : String(cnt);
    badge.classList.toggle('hidden', cnt === 0);
  }

  function saveFavs() {
    safeSetStorage(STORAGE_KEYS.FAV, JSON.stringify([...state.favs]));
    updateFavBadge();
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
    renderVocabView();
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

  function speakJP(text, rate = 1.0, silentToast = false) {
    if (!('speechSynthesis' in window)) {
      if (!silentToast) showToast('이 브라우저에서는 음성 재생을 지원하지 않아요');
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
        utter.onend = () => { if (activeUtterance === utter) activeUtterance = null; };
        utter.onerror = () => { if (activeUtterance === utter) activeUtterance = null; };
        synth.speak(utter);
        if (!silentToast) showToast(rate < 0.8 ? '🐢 천천히 재생 중...' : '🔊 일본어 재생 중...');
      };

      if (synth.speaking || synth.pending) {
        synth.cancel();
        speakTimer = setTimeout(doSpeak, 45);
      } else {
        doSpeak();
      }
    } catch (_) {
      if (!silentToast) showToast('음성 재생에 실패했어요');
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
    const isOffline = !navigator.onLine;
    $('#offlineBadge').classList.toggle('hidden', !isOffline);
    updateApiKeyUI();
    updateLocalAiUI();
  }

  // ==================== 공용 카드 HTML ====================
  function buildCardHTML(item, badgeLabel) {
    const isFav = state.favs.has(item.id);
    const tipText = item.tip || item.desc || '';
    return `
      <article class="phrase-card" data-id="${escapeHtml(item.id)}">
        <div class="card-top">
          <div class="card-badges">
            <span class="badge">${escapeHtml(badgeLabel)}</span>
            ${item.must ? '<span class="badge must">필수</span>' : ''}
            ${item.tag ? `<span class="badge word">${escapeHtml(item.tag)}</span>` : ''}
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
    return PHRASES.find((x) => x.id === id) || VOCAB.find((x) => x.id === id) || MENU.find((x) => x.id === id) || null;
  }

  function bindCardEvents(container) {
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const item = findItemById(id);
      if (!item) return;

      if (action === 'fav') toggleFav(id);
      else if (action === 'speak') speakJP(getSpeakText(item), 1.0);
      else if (action === 'slow') speakJP(getSpeakText(item), 0.68);
      else if (action === 'show') openShowModal(item);
    });
  }

  // ==================== 1. 상황회화 탭 ====================
  function getCatName(catId) {
    const found = CATEGORIES.find((c) => c.id === catId);
    return found ? `${found.icon} ${found.shortName}` : '회화';
  }

  function renderCategoryGrid() {
    $('#categoryGrid').innerHTML = CATEGORIES.map((c) => {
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

  function renderPhrases() {
    const q = state.phraseQuery.trim().toLowerCase();
    const filtered = PHRASES.filter((item) => {
      if (state.cat !== 'all' && item.cat !== state.cat) return false;
      if (state.mustOnly && !item.must) return false;
      if (q) {
        const hay = `${item.ko} ${item.koRead} ${item.jp} ${item.kana} ${item.tip || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const title = state.cat === 'all' ? '전체 필수 회화' : getCatName(state.cat);
    $('#phraseListTitle').textContent = q ? `"${state.phraseQuery}" 검색 결과` : title;
    $('#phraseCount').textContent = `${filtered.length}개`;

    const listEl = $('#phraseList');
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><div class="empty-emoji">🔍</div><p>조건에 맞는 회화가 없어요.<br/>다른 키워드나 상황으로 찾아보세요.</p></div>`;
      return;
    }
    listEl.innerHTML = filtered.map((item) => buildCardHTML(item, getCatName(item.cat))).join('');
  }

  // ==================== 2. 단어장 & 메뉴사전 통합 탭 ====================
  function getVocabCatName(catId) {
    const found = VOCAB_CATS.find((c) => c.id === catId);
    return found ? `${found.icon} ${found.name}` : '단어';
  }

  function getMenuCatName(catId) {
    const found = MENU_CATS.find((c) => c.id === catId);
    return found ? `${found.icon} ${found.name}` : '메뉴';
  }

  function renderVocabCatBar() {
    const bar = $('#vocabCatBar');
    if (state.vocabSubTab === 'vocab') {
      let html = `<button class="cat-chip ${state.vocabCat === 'all' ? 'active' : ''}" data-vcat="all" type="button">전체 (${VOCAB.length})</button>`;
      VOCAB_CATS.forEach((c) => {
        const cnt = VOCAB.filter((v) => v.cat === c.id).length;
        html += `<button class="cat-chip ${state.vocabCat === c.id ? 'active' : ''}" data-vcat="${c.id}" type="button">${c.icon} ${escapeHtml(c.name)} (${cnt})</button>`;
      });
      bar.innerHTML = html;
    } else {
      let html = `<button class="cat-chip ${state.menuCat === 'all' ? 'active' : ''}" data-vcat="all" type="button">전체 (${MENU.length})</button>`;
      MENU_CATS.forEach((c) => {
        const cnt = MENU.filter((m) => m.cat === c.id).length;
        html += `<button class="cat-chip ${state.menuCat === c.id ? 'active' : ''}" data-vcat="${c.id}" type="button">${c.icon} ${escapeHtml(c.name)} (${cnt})</button>`;
      });
      bar.innerHTML = html;
    }
  }

  function renderVocabView() {
    const isMenu = state.vocabSubTab === 'menu';
    $('#vocabMenuBanner').classList.toggle('hidden', !isMenu);
    $('#vocabSearchIcon').textContent = isMenu ? '🍢' : '📖';
    $('#vocabSearch').placeholder = isMenu
      ? '메뉴 검색 (예: 네기마, 하이볼, 연어, 라멘...)'
      : '필수 단어 검색 (예: 먹다, 비싸다, 오른쪽, 약국...)';

    const q = state.vocabQuery.trim().toLowerCase();
    const source = isMenu ? MENU : VOCAB;
    const activeCat = isMenu ? state.menuCat : state.vocabCat;

    const filtered = source.filter((item) => {
      if (activeCat !== 'all' && item.cat !== activeCat) return false;
      if (q) {
        const hay = `${item.ko} ${item.koRead} ${item.jp} ${item.kana} ${item.tag || ''} ${item.tip || ''} ${item.desc || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const baseTitle = isMenu
      ? activeCat === 'all' ? '전체 메뉴판 단어' : getMenuCatName(activeCat)
      : activeCat === 'all' ? '전체 일본어 필수 단어' : getVocabCatName(activeCat);
    $('#vocabListTitle').textContent = q ? `"${state.vocabQuery}" 검색 결과` : baseTitle;
    $('#vocabCount').textContent = `${filtered.length}개`;

    const listEl = $('#vocabList');
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><div class="empty-emoji">${isMenu ? '🍢' : '📖'}</div><p>찾는 단어가 없어요.</p></div>`;
      return;
    }
    listEl.innerHTML = filtered
      .map((item) => buildCardHTML(item, isMenu ? getMenuCatName(item.cat) : getVocabCatName(item.cat)))
      .join('');
  }

  // ==================== 3. 일본어 문법·교재 탭 ====================
  function updateGrammarProgress() {
    const total = GRAMMAR.length;
    const done = GRAMMAR.filter((g) => state.grammarDone.has(g.id)).length;
    $('#grammarDoneCount').textContent = `${done} / ${total}강 완료`;
    $('#grammarProgressFill').style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
  }

  function renderGrammarUnitBar() {
    let html = `<button class="cat-chip ${state.grammarUnit === 'all' ? 'active' : ''}" data-gunit="all" type="button">전체 (${GRAMMAR.length}강)</button>`;
    GRAMMAR_UNITS.forEach((u) => {
      const cnt = GRAMMAR.filter((g) => g.unit === u.id).length;
      html += `<button class="cat-chip ${state.grammarUnit === u.id ? 'active' : ''}" data-gunit="${u.id}" type="button">${escapeHtml(u.short)} (${cnt})</button>`;
    });
    $('#grammarUnitBar').innerHTML = html;
  }

  function renderGrammarList() {
    updateGrammarProgress();
    const q = state.grammarQuery.trim().toLowerCase();
    const filtered = GRAMMAR.filter((g) => {
      if (state.grammarUnit !== 'all' && g.unit !== state.grammarUnit) return false;
      if (q) {
        const exText = g.examples.map((e) => `${e.jp} ${e.ko} ${e.koRead}`).join(' ');
        const hay = `${g.title} ${g.formula} ${g.summary} ${g.level} ${g.tip || ''} ${exText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const listEl = $('#grammarList');
    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty-state"><div class="empty-emoji">📘</div><p>검색된 문법 강의가 없어요.</p></div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((g) => {
        const isDone = state.grammarDone.has(g.id);
        const isOpen = state.grammarOpenId === g.id || Boolean(q);
        const numStr = String(g.num).padStart(2, '0');
        return `
          <article class="grammar-card ${isDone ? 'done' : ''}" data-gid="${g.id}">
            <button class="grammar-head-btn" data-gaction="toggle" data-gid="${g.id}" type="button" aria-expanded="${isOpen}">
              <div class="grammar-head-top">
                <div class="grammar-head-badges">
                  <span class="grammar-num">${numStr}강</span>
                  <span class="badge accent">${escapeHtml(g.level)}</span>
                  ${isDone ? '<span class="grammar-done-tag">✅ 완료</span>' : ''}
                </div>
                <span class="grammar-arrow">${isOpen ? '▴' : '▾'}</span>
              </div>
              <h3 class="grammar-title">${escapeHtml(g.title)}</h3>
              <div class="grammar-formula-pill">${escapeHtml(g.formula)}</div>
            </button>
            <div class="grammar-body ${isOpen ? '' : 'hidden'}">
              <p class="grammar-summary">${escapeHtml(g.summary)}</p>
              <div class="grammar-ex-list">
                ${g.examples
                  .map(
                    (ex, ei) => `
                    <div class="grammar-ex-item">
                      <div class="grammar-ex-text">
                        <div class="grammar-ex-jp">${escapeHtml(ex.jp)}</div>
                        <div class="grammar-ex-read">${escapeHtml(ex.koRead)}</div>
                        <div class="grammar-ex-ko">${escapeHtml(ex.ko)}</div>
                      </div>
                      <button class="mini-pill icon-only" data-gaction="speak-ex" data-gid="${g.id}" data-eidx="${ei}" type="button" aria-label="예문 발음 듣기">🔊</button>
                    </div>
                  `
                  )
                  .join('')}
              </div>
              ${g.tip ? `<p class="card-tip">💡 ${escapeHtml(g.tip)}</p>` : ''}
              <div class="grammar-footer">
                <button class="done-toggle-btn ${isDone ? 'active' : ''}" data-gaction="done" data-gid="${g.id}" type="button">
                  ${isDone ? '✅ 공부 완료됨 (취소)' : '☑️ 이 강의 공부 완료'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderKanaTable() {
    const rows = KANA_DATA[state.kanaType] || [];
    const isYoon = state.kanaType === 'yoon';
    $('#kanaTableWrap').innerHTML = rows
      .map(
        (r) => `
        <div class="kana-row ${isYoon ? 'cols-3' : ''}">
          <div class="kana-row-label">${escapeHtml(r.row)}</div>
          ${r.items
            .map((cell) => {
              if (!cell) return '<div class="kana-empty"></div>';
              const [hira, kata, ko] = cell;
              return `
                <button class="kana-cell" data-kana-say="${escapeHtml(hira)}" type="button">
                  <span class="kana-hira">${escapeHtml(hira)}</span>
                  <span class="kana-kata">${escapeHtml(kata)}</span>
                  <span class="kana-ko">${escapeHtml(ko)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `
      )
      .join('');
  }

  function renderVerbTable() {
    $('#verbTableBody').innerHTML = VERB_TABLE.map(
      (v) => `
      <tr>
        <td>
          <button class="verb-say-btn" data-vsay="${escapeHtml(v.dict)}" type="button">
            ${escapeHtml(v.dict)}
            <span class="verb-meta">${escapeHtml(v.ko)} · ${escapeHtml(v.group)}</span>
          </button>
        </td>
        <td><button class="verb-say-btn" data-vsay="${escapeHtml(v.masu)}" type="button">${escapeHtml(v.masu)}</button></td>
        <td><button class="verb-say-btn" data-vsay="${escapeHtml(v.te)}" type="button">${escapeHtml(v.te)}</button></td>
        <td><button class="verb-say-btn" data-vsay="${escapeHtml(v.nai)}" type="button">${escapeHtml(v.nai)}</button></td>
        <td><button class="verb-say-btn" data-vsay="${escapeHtml(v.ta)}" type="button">${escapeHtml(v.ta)}</button></td>
        <td><button class="verb-say-btn" data-vsay="${escapeHtml(v.pot)}" type="button">${escapeHtml(v.pot)}</button></td>
      </tr>
    `
    ).join('');
  }

  // ==================== 4. 퀴즈 (플래시카드 & 4지선다) ====================
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getGrammarExampleItems() {
    const out = [];
    GRAMMAR.forEach((g) => {
      g.examples.forEach((ex, i) => {
        out.push({
          id: `${g.id}-e${i}`,
          cat: 'grammar',
          label: `📘 ${String(g.num).padStart(2, '0')}강 문법`,
          jp: ex.jp,
          kana: ex.kana,
          koRead: ex.koRead,
          ko: ex.ko
        });
      });
    });
    return out;
  }

  function getItemBadgeLabel(item) {
    if (item.label) return item.label;
    if (PHRASES.some((p) => p.id === item.id)) return getCatName(item.cat);
    if (VOCAB.some((v) => v.id === item.id)) return getVocabCatName(item.cat);
    return getMenuCatName(item.cat);
  }

  function buildQuizPool(silent = false) {
    const scope = $('#quizCatSelect').value;
    let pool = [];
    if (scope === 'all') {
      pool = [...PHRASES, ...VOCAB, ...MENU];
    } else if (scope === 'must') {
      pool = PHRASES.filter((p) => p.must);
    } else if (scope === 'fav') {
      pool = [...PHRASES, ...VOCAB, ...MENU].filter((x) => state.favs.has(x.id));
    } else if (scope === 'vocab') {
      pool = [...VOCAB];
    } else if (scope === 'v-verb') {
      pool = VOCAB.filter((v) => v.cat === 'verb');
    } else if (scope === 'v-adj') {
      pool = VOCAB.filter((v) => v.cat === 'adj');
    } else if (scope === 'grammar') {
      pool = getGrammarExampleItems();
    } else if (scope === 'menu') {
      pool = [...MENU];
    } else {
      pool = PHRASES.filter((p) => p.cat === scope);
    }

    if (pool.length === 0) {
      if (!silent) showToast('선택한 범위에 항목이 없어 필수 회화로 불러왔어요');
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
      inner.style.transition = 'none';
      card.classList.remove('flipped');
      void inner.offsetHeight;
      inner.style.transition = '';
    } else {
      card.classList.remove('flipped');
    }

    $('#flashCatTag').textContent = getItemBadgeLabel(item);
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
    const allItems = [...PHRASES, ...VOCAB, ...MENU, ...getGrammarExampleItems()];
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
      return { correct, options: shuffle([correct, ...distractors]) };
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

    $('#choiceCatTag').textContent = getItemBadgeLabel(q.correct);
    $('#choiceQuestion').textContent = q.correct.ko;

    $('#choiceOptions').innerHTML = q.options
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
    $('#choiceResultTitle').textContent = pct >= 80 ? '일본어 마스터 중!' : pct >= 50 ? '꽤 잘 아시네요!' : '조금만 더 익혀볼까요?';
    $('#choiceResultScore').textContent = `${total}문제 중 ${state.choiceScore}개 정답 (${pct}점)`;
  }

  // ==================== 5. 환율 계산기 & 일본어 숫자 읽기 ====================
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
        if (beforeYen && one === 4) { kana += 'よ'; ko.push('요'); }
        else { kana += onesKana[one]; ko.push(onesKo[one]); }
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

    return { kana: totalKana + 'えん', ko: totalKo.join(' ') + ' 엔', jp: `${n.toLocaleString()}円` };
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
    $('#krwInput').value = String(Math.round((jpy * state.ratePer100) / 100));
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

  // ==================== 6. 즐겨찾기 뷰 ====================
  function renderFavorites() {
    const all = [...PHRASES, ...VOCAB, ...MENU];
    const favItems = all.filter((x) => state.favs.has(x.id));
    $('#favCount').textContent = `${favItems.length}개`;
    updateFavBadge();
    const listEl = $('#favList');
    if (favItems.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">⭐</div>
          <p>아직 저장한 표현·단어가 없어요.<br/>카드 오른쪽 위 <strong>☆</strong> 버튼을 눌러 나만의 단어장을 모아두세요!</p>
        </div>
      `;
      return;
    }
    listEl.innerHTML = favItems.map((item) => buildCardHTML(item, getItemBadgeLabel(item))).join('');
  }

  // ==================== 7. AI 사진 번역 (Gemini Vision + 오프라인 Locally AI) ====================
  function getLocalCallbackPrefix() {
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      return `${window.location.origin}${window.location.pathname}#local_result=`;
    }
    return 'https://groovenote.github.io/tabinote/#local_result=';
  }

  function updateLocalAiUI() {
    const isOffline = !navigator.onLine;
    const banner = $('#cameraOfflineBanner');
    const panel = $('#localAiPanel');
    const nameInput = $('#localShortcutNameInput');
    const guideLabel = $('#guideShortcutNameLabel');
    const cbCode = $('#localCallbackPrefix');

    if (banner) banner.classList.toggle('hidden', !isOffline);
    if (nameInput && document.activeElement !== nameInput) nameInput.value = state.shortcutName;
    if (guideLabel) guideLabel.textContent = state.shortcutName;
    if (cbCode) cbCode.textContent = getLocalCallbackPrefix();

    if (panel) {
      const shouldShow = state.localPanelManual !== null ? state.localPanelManual : isOffline;
      panel.classList.toggle('hidden', !shouldShow);
    }
  }

  function updateApiKeyUI() {
    const hasKey = Boolean(state.geminiKey);
    const status = $('#apiKeyStatus');
    const panel = $('#apiKeyPanel');
    const input = $('#geminiKeyInput');
    if (status) {
      status.textContent = hasKey ? '✅ 등록됨' : '미등록';
      status.classList.toggle('word', hasKey);
      status.classList.toggle('must', !hasKey);
    }
    if (input && !input.value && hasKey) input.value = state.geminiKey;
    if (panel && !hasKey && navigator.onLine) panel.classList.remove('hidden');
    if (panel && !navigator.onLine) panel.classList.add('hidden');
  }

  function saveCameraHistory(entry) {
    state.camHistory = [entry, ...state.camHistory].slice(0, 5);
    safeSetStorage(STORAGE_KEYS.CAM_HISTORY, JSON.stringify(state.camHistory));
    renderCameraHistory();
  }

  function renderCameraHistory() {
    const wrap = $('#cameraHistoryWrap');
    const list = $('#cameraHistoryList');
    if (!wrap || !list) return;
    if (!state.camHistory.length) {
      wrap.classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');
    list.innerHTML = state.camHistory
      .map((h, idx) => {
        const modeIcon = h.mode === 'menu' ? '🍜 메뉴판' : '🪧 안내문';
        const srcTag = h.source === 'local' ? ' · 📱로컬' : '';
        const cnt = Array.isArray(h.items) ? h.items.length : 0;
        return `
          <button class="history-item" data-hidx="${idx}" type="button">
            <div>
              <strong>${modeIcon}${srcTag} · ${escapeHtml(h.summary || '사진 번역 결과')}</strong>
              <span>${escapeHtml(h.time || '')} · 항목 ${cnt}개</span>
            </div>
            <span>보기 →</span>
          </button>
        `;
      })
      .join('');
  }

  function compressImageToBase64(file) {
    return new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = 1400;
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            if (width >= height) {
              height = Math.round((height * maxSide) / width);
              width = maxSide;
            } else {
              width = Math.round((width * maxSide) / height);
              height = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          URL.revokeObjectURL(objUrl);
          resolve({ dataUrl, base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('이미지를 불러올 수 없어요. 다른 사진을 선택해 주세요.'));
      };
      img.src = objUrl;
    });
  }

  function buildVisionPrompt(mode) {
    if (mode === 'menu') {
      return [
        '당신은 일본 여행자용 메뉴판 번역 전문가입니다.',
        '사진 속 일본어 메뉴판(손글씨, 세로쓰기, 어두운 조명 포함)에서 음식/음료 항목을 최대 25개까지 정확히 읽어 주세요.',
        '반드시 아래 JSON 스키마로만 응답하세요:',
        '{"summary":"한 줄 요약","items":[{"jp":"원문","kana":"히라가나","koRead":"한글 발음","ko":"자연스러운 한국어 메뉴명","priceYen":580,"desc":"재료·맛 한 줄 설명","allergy":"알레르기 재료 또는 빈 문자열"}]}',
        '가격이 안 보이면 priceYen은 null로 두세요.'
      ].join('\n');
    }
    return [
      '당신은 일본 여행자용 간판·안내문·표지판·약국 설명서 번역 전문가입니다.',
      '사진 속 일본어 텍스트를 한국어로 이해하기 쉽게 번역해 주세요.',
      '반드시 아래 JSON 스키마로만 응답하세요:',
      '{"summary":"전체 핵심 요약","items":[{"jp":"원문","kana":"히라가나","koRead":"한글 발음","ko":"자연스러운 한국어 번역","desc":"부가 설명 또는 빈 문자열"}]}'
    ].join('\n');
  }

  function buildLocalVisionPrompt(mode) {
    if (mode === 'menu') {
      return [
        '일본어 메뉴판 사진을 보고 한국어로 번역해 주세요. 다른 말 없이 아래 JSON만 출력하세요.',
        '{"mode":"menu","summary":"한 줄 요약","items":[{"jp":"일본어 원문","kana":"히라가나","koRead":"한글 발음","ko":"한국어 메뉴명","priceYen":580,"desc":"간단한 설명","allergy":""}]}',
        '규칙: 가격은 숫자만(없으면 null), 최대 20개 항목, 코드블록 없이 순수 JSON만 출력.'
      ].join('\n');
    }
    return [
      '사진 속 일본어 간판/안내문을 한국어로 번역해 주세요. 다른 말 없이 아래 JSON만 출력하세요.',
      '{"mode":"sign","summary":"전체 핵심 요약","items":[{"jp":"일본어 원문","kana":"히라가나","koRead":"한글 발음","ko":"자연스러운 한국어 번역","desc":"부가 설명"}]}',
      '규칙: 코드블록 없이 순수 JSON만 출력.'
    ].join('\n');
  }

  function parsePriceNumber(val) {
    if (typeof val === 'number' && Number.isFinite(val)) return val > 0 ? Math.round(val) : null;
    if (typeof val === 'string') {
      const m = val.replace(/,/g, '').match(/\d+/);
      if (m) {
        const n = Number(m[0]);
        return Number.isFinite(n) && n > 0 ? n : null;
      }
    }
    return null;
  }

  function normalizeVisionItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const jp = String(raw.jp || raw.japanese || raw.original || raw.text || '').trim();
    const ko = String(raw.ko || raw.korean || raw.translation || raw.meaning || jp).trim();
    if (!jp && !ko) return null;
    return {
      jp: jp || ko,
      kana: String(raw.kana || raw.hiragana || raw.furigana || '').trim(),
      koRead: String(raw.koRead || raw.reading || raw.pronunciation || '').trim(),
      ko,
      priceYen: parsePriceNumber(raw.priceYen ?? raw.price ?? raw.yen),
      desc: String(raw.desc || raw.description || raw.note || '').trim(),
      allergy: String(raw.allergy || '').trim()
    };
  }

  function parseLocalAiResult(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) throw new Error('붙여넣은 내용이 비어 있어요.');

    // 1단계: 코드블록 제거 및 JSON 블록 추출 시도
    const stripped = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const candidates = [stripped];
    const firstObj = stripped.indexOf('{');
    const lastObj = stripped.lastIndexOf('}');
    if (firstObj !== -1 && lastObj > firstObj) {
      candidates.push(stripped.slice(firstObj, lastObj + 1));
    }
    const firstArr = stripped.indexOf('[');
    const lastArr = stripped.lastIndexOf(']');
    if (firstArr !== -1 && lastArr > firstArr) {
      candidates.push(stripped.slice(firstArr, lastArr + 1));
    }

    for (const cand of candidates) {
      const cleaned = cand
        .replace(/,\s*([}\]])/g, '$1')
        .replace(/[\u201C\u201D]/g, '"');
      try {
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed)) {
          const items = parsed.map(normalizeVisionItem).filter(Boolean);
          if (items.length) return { mode: state.camMode, summary: '', items };
        } else if (parsed && typeof parsed === 'object') {
          const arr = Array.isArray(parsed.items)
            ? parsed.items
            : Array.isArray(parsed.menu)
              ? parsed.menu
              : Array.isArray(parsed.results)
                ? parsed.results
                : [];
          const items = arr.map(normalizeVisionItem).filter(Boolean);
          if (items.length || parsed.summary) {
            return {
              mode: parsed.mode === 'sign' || parsed.mode === 'menu' ? parsed.mode : state.camMode,
              summary: String(parsed.summary || '').trim(),
              items
            };
          }
        }
      } catch (_) {}
    }

    // 2단계: JSON이 아닌 일반 텍스트/목록 응답도 줄 단위 카드로 안전 폴백
    const lines = stripped
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*•・]|\d+[.)])\s*/, '').trim())
      .filter((l) => l.length > 0);

    const items = [];
    for (const line of lines.slice(0, 30)) {
      const priceMatch = line.match(/(?:¥|￥)\s*([\d,]+)|([\d,]+)\s*(?:円|엔)/);
      const priceYen = priceMatch ? parsePriceNumber(priceMatch[1] || priceMatch[2]) : null;
      const body = line.replace(/(?:¥|￥)\s*[\d,]+|[\d,]+\s*(?:円|엔)/g, '').trim();
      const parts = body.split(/\s*(?:[:：\-–—→=>|])\s*/).filter(Boolean);
      if (parts.length >= 2) {
        const hasJpFirst = /[\u3040-\u30FF\u4E00-\u9FFF]/.test(parts[0]);
        items.push({
          jp: hasJpFirst ? parts[0] : parts[1],
          kana: '',
          koRead: '',
          ko: hasJpFirst ? parts.slice(1).join(' · ') : parts[0],
          priceYen,
          desc: '',
          allergy: ''
        });
      } else {
        items.push({
          jp: body,
          kana: '',
          koRead: '',
          ko: body,
          priceYen,
          desc: '',
          allergy: ''
        });
      }
    }

    if (!items.length) throw new Error('번역 결과를 해석하지 못했어요.');
    return {
      mode: state.camMode,
      summary: 'Locally AI 오프라인 번역 결과',
      items
    };
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function importLocalTranslation(rawText) {
    const errBox = $('#cameraErrorBox');
    errBox.classList.add('hidden');
    try {
      const parsed = parseLocalAiResult(rawText);
      const now = new Date();
      const timeStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const resultObj = {
        mode: parsed.mode || state.camMode,
        source: 'local',
        summary: parsed.summary || '',
        items: parsed.items || [],
        time: timeStr
      };
      renderCameraResult(resultObj);
      if (resultObj.items.length > 0) {
        saveCameraHistory(resultObj);
        showToast(`📱 오프라인 번역 ${resultObj.items.length}개 항목을 불러왔어요!`);
        $('#cameraResultWrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return true;
    } catch (err) {
      errBox.textContent = `⚠️ ${err.message || 'Locally AI 결과를 불러오지 못했어요.'}`;
      errBox.classList.remove('hidden');
      return false;
    }
  }

  async function launchLocalShortcut() {
    const name = ($('#localShortcutNameInput')?.value || state.shortcutName || '타비노트번역').trim();
    if (!name) {
      showToast('단축어 이름을 입력해 주세요');
      return;
    }
    state.shortcutName = name;
    safeSetStorage(STORAGE_KEYS.LOCAL_SHORTCUT, name);
    updateLocalAiUI();

    const prompt = buildLocalVisionPrompt(state.camMode);
    await copyTextSafe(prompt);
    showToast(`⚡ "${name}" 단축어를 실행합니다...`);
    const url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${encodeURIComponent(prompt)}`;
    window.location.href = url;
  }

  async function handleLocalResultFromUrl() {
    const hash = window.location.hash || '';
    const searchParams = new URLSearchParams(window.location.search || '');
    let encoded = '';

    if (hash.startsWith('#local_result=')) {
      encoded = hash.slice('#local_result='.length);
    } else if (searchParams.has('local_result')) {
      encoded = searchParams.get('local_result') || '';
    }
    if (!encoded) return;

    // URL 정리 (새로고침 시 중복 로드 방지)
    try {
      const cleanUrl = `${window.location.pathname}${window.location.search.replace(/([?&])local_result=[^&]*&?/, '$1').replace(/[?&]$/, '')}`;
      window.history.replaceState(null, '', cleanUrl || './');
    } catch (_) {}

    switchTab('camera');
    state.localPanelManual = true;
    updateLocalAiUI();

    if (encoded === 'clipboard') {
      if (navigator.clipboard && navigator.clipboard.readText) {
        try {
          const clip = await navigator.clipboard.readText();
          if (clip && clip.trim()) {
            importLocalTranslation(clip);
            return;
          }
        } catch (_) {}
      }
      showToast('📥 아래 [2) 결과 자동 붙여넣기] 버튼을 눌러 주세요!');
      return;
    }

    let decoded = encoded;
    try {
      decoded = decodeURIComponent(encoded.replace(/\+/g, ' '));
    } catch (_) {}
    if (decoded.trim()) {
      importLocalTranslation(decoded);
    }
  }

  function parseJsonSafe(rawText) {
    const cleaned = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    return JSON.parse(cleaned);
  }

  async function callGeminiVision(base64, mimeType, mode) {
    const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let lastErr = null;
    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(state.geminiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildVisionPrompt(mode) }, { inline_data: { mime_type: mimeType, data: base64 } }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
        })
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error('번역 결과를 받지 못했어요. 사진을 조금 더 선명하게 찍어 주세요.');
        return parseJsonSafe(text);
      }
      const errData = await res.json().catch(() => ({}));
      const msg = errData?.error?.message || `HTTP ${res.status}`;
      if (res.status === 400 && /API key/i.test(msg)) throw new Error('API 키가 올바르지 않습니다. 🔑 API 키 설정을 확인해 주세요.');
      if (res.status === 403) throw new Error('API 키 권한 오류입니다. Google AI Studio에서 새 키를 확인해 주세요.');
      lastErr = new Error(res.status === 429 ? '사용량 한도에 잠시 도달했습니다. 1분 후 다시 시도해 주세요.' : `번역 요청 실패 (${msg})`);
      if (![404, 429, 503].includes(res.status)) break;
    }
    throw lastErr || new Error('번역 중 오류가 발생했어요.');
  }

  function renderCameraResult(result) {
    state.lastCamResult = result;
    const wrap = $('#cameraResultWrap');
    const summaryBox = $('#cameraSummaryBox');
    const listEl = $('#cameraResultList');
    const items = Array.isArray(result.items) ? result.items : [];

    const titleBase = result.mode === 'menu' ? '🍜 메뉴판 번역' : '🪧 간판·안내문 번역';
    $('#cameraResultTitle').textContent = result.source === 'local' ? `${titleBase} (📱 Locally AI)` : titleBase;
    $('#cameraResultCount').textContent = `${items.length}개`;

    if (result.summary) {
      summaryBox.innerHTML = `
        <button class="summary-toggle-btn" id="toggleSummaryBtn" type="button" aria-expanded="false">
          <span>✨ 전체 요약 보기</span><span class="summary-arrow">▾</span>
        </button>
        <div id="summaryDetailText" class="summary-detail hidden">${escapeHtml(result.summary)}</div>
      `;
      summaryBox.classList.remove('hidden');
      const tBtn = $('#toggleSummaryBtn');
      const dTxt = $('#summaryDetailText');
      if (tBtn && dTxt) {
        tBtn.addEventListener('click', () => {
          const isOpen = !dTxt.classList.toggle('hidden');
          tBtn.setAttribute('aria-expanded', String(isOpen));
          tBtn.querySelector('.summary-arrow').textContent = isOpen ? '▴' : '▾';
        });
      }
    } else {
      summaryBox.classList.add('hidden');
    }

    if (items.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><div class="empty-emoji">📷</div><p>인식된 일본어 항목이 없어요.<br/>글자가 또렷하게 나오도록 가까이서 다시 찍어 보세요.</p></div>`;
      wrap.classList.remove('hidden');
      return;
    }

    listEl.innerHTML = items
      .map((item, idx) => {
        const yen = Number(item.priceYen);
        let priceHtml = '';
        if (result.mode === 'menu' && Number.isFinite(yen) && yen > 0) {
          const krw = Math.round((yen * state.ratePer100) / 100);
          priceHtml = `<span class="cam-price">¥${yen.toLocaleString()} <small>(${krw.toLocaleString()}원)</small></span>`;
        }
        const allergyHtml = item.allergy ? `<span class="badge must">⚠️ ${escapeHtml(item.allergy)}</span>` : '';
        const actionLabel = result.mode === 'menu' ? '📱 주문' : '📱 확대';
        return `
          <article class="cam-item-card" data-cam-idx="${idx}">
            <div class="cam-item-main">
              <div class="cam-item-text">
                <p class="cam-ko">${escapeHtml(item.ko || '')}</p>
                ${priceHtml}
              </div>
              <div class="cam-mini-actions">
                <button class="mini-pill" data-cam-action="detail" data-cam-idx="${idx}" type="button" aria-expanded="false">설명 ▾</button>
                <button class="mini-pill icon-only" data-cam-action="speak" data-cam-idx="${idx}" type="button" aria-label="발음 듣기">🔊</button>
                <button class="mini-pill accent" data-cam-action="show" data-cam-idx="${idx}" type="button">${actionLabel}</button>
              </div>
            </div>
            <div class="cam-item-detail hidden" id="camDetail-${idx}">
              ${item.desc ? `<p class="cam-desc">💡 ${escapeHtml(item.desc)}</p>` : ''}
              ${allergyHtml ? `<div class="cam-allergy-row">${allergyHtml}</div>` : ''}
              <div class="cam-origin-box">
                ${item.koRead ? `<div class="cam-read">${escapeHtml(item.koRead)}</div>` : ''}
                <div class="cam-jp">${escapeHtml(item.jp || '')}</div>
                ${item.kana ? `<div class="cam-kana">${escapeHtml(item.kana)}</div>` : ''}
              </div>
              <div class="cam-detail-btns">
                <button class="pill-btn primary" data-cam-action="speak" data-cam-idx="${idx}" type="button">🔊 듣기</button>
                <button class="pill-btn" data-cam-action="slow" data-cam-idx="${idx}" type="button">🐢 천천히</button>
                <button class="pill-btn show-btn" data-cam-action="show" data-cam-idx="${idx}" type="button">${result.mode === 'menu' ? '📱 주문하기' : '📱 보여주기'}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    wrap.classList.remove('hidden');
  }

  async function runPhotoTranslation() {
    const errBox = $('#cameraErrorBox');
    errBox.classList.add('hidden');
    if (!navigator.onLine) {
      state.localPanelManual = true;
      updateLocalAiUI();
      errBox.textContent = '📡 현재 오프라인 상태입니다. 위 [📱 오프라인 로컬 AI (Locally AI · Gemma 4)]에서 단축어 실행 또는 복사·붙여넣기로 번역해 보세요!';
      errBox.classList.remove('hidden');
      $('#localAiPanel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!state.geminiKey) {
      $('#apiKeyPanel').classList.remove('hidden');
      errBox.textContent = '🔑 먼저 위 설정창에서 Google Gemini API 키를 1회 입력·저장해 주세요.';
      errBox.classList.remove('hidden');
      return;
    }
    if (!state.lastPhoto) return;

    const loading = $('#cameraLoading');
    $('#cameraLoadingText').textContent = state.camMode === 'menu' ? '🍜 AI가 메뉴판을 번역하는 중...' : '🪧 AI가 안내문을 번역하는 중...';
    loading.classList.remove('hidden');
    try {
      const parsed = await callGeminiVision(state.lastPhoto.base64, state.lastPhoto.mimeType, state.camMode);
      const now = new Date();
      const timeStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const resultObj = { mode: state.camMode, summary: parsed.summary || '', items: Array.isArray(parsed.items) ? parsed.items : [], time: timeStr };
      renderCameraResult(resultObj);
      if (resultObj.items.length > 0) {
        saveCameraHistory(resultObj);
        showToast(`✅ ${resultObj.items.length}개 항목을 번역했어요!`);
        $('#cameraResultWrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      errBox.textContent = `⚠️ ${err.message || '사진 번역에 실패했습니다.'}`;
      errBox.classList.remove('hidden');
    } finally {
      loading.classList.add('hidden');
    }
  }

  async function handlePhotoSelected(file) {
    if (!file) return;
    $('#cameraErrorBox').classList.add('hidden');
    try {
      const compressed = await compressImageToBase64(file);
      state.lastPhoto = compressed;
      $('#photoPreviewImg').src = compressed.dataUrl;
      $('#photoPreviewWrap').classList.remove('hidden');
      await runPhotoTranslation();
    } catch (err) {
      $('#cameraErrorBox').textContent = `⚠️ ${err.message || '사진을 처리하지 못했어요.'}`;
      $('#cameraErrorBox').classList.remove('hidden');
    }
  }

  async function testGeminiApiKey() {
    const key = ($('#geminiKeyInput').value || '').trim();
    if (!key) return showToast('API 키를 먼저 입력해 주세요');
    if (!navigator.onLine) return showToast('인터넷 연결 후 테스트해 주세요');
    showToast('🔍 API 키 연결 확인 중...');
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
      if (res.ok) {
        state.geminiKey = key;
        safeSetStorage(STORAGE_KEYS.GEMINI_KEY, key);
        updateApiKeyUI();
        $('#apiKeyPanel').classList.add('hidden');
        showToast('✅ 연결 성공! API 키가 저장되었습니다');
      } else {
        showToast('❌ 유효하지 않은 API 키입니다');
      }
    } catch (_) {
      showToast('❌ 네트워크 연결을 확인해 주세요');
    }
  }

  // ==================== 모달 제어 ====================
  function syncBodyScrollLock() {
    const hasOpen = $$('.modal').some((m) => !m.classList.contains('hidden'));
    document.body.style.overflow = hasOpen ? 'hidden' : '';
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
    if (el) { el.classList.remove('hidden'); syncBodyScrollLock(); }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('hidden'); syncBodyScrollLock(); }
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
    const favHeader = $('#favHeaderBtn');
    if (favHeader) favHeader.classList.toggle('active', tab === 'favorites');
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (tab === 'favorites') renderFavorites();
    if (tab === 'camera') { updateApiKeyUI(); updateLocalAiUI(); renderCameraHistory(); }
    if (tab === 'jlpt' && window.TABI_JLPT_UI) window.TABI_JLPT_UI.onTabEnter();
    if (tab === 'study' && (state.quizPool.length === 0 || $('#quizCatSelect').value === 'fav')) {
      buildQuizPool(true);
    }
  }

  // ==================== PWA 설치 & Service Worker ====================
  function initPWA() {
    const isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    if (isStandalone) $('#installBtn').classList.add('hidden');

    if ('serviceWorker' in navigator) {
      let swReloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (swReloading) return;
        swReloading = true;
        window.location.reload();
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then((reg) => reg.update().catch(() => {})).catch(() => {});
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
      if (outcome === 'accepted') { showToast('🎉 홈 화면에 설치되었습니다!'); closeModal('installModal'); }
      state.deferredInstallPrompt = null;
      $('#nativeInstallBtn').classList.add('hidden');
    });
  }

  // ==================== 이벤트 바인딩 ====================
  function initEvents() {
    $$('.nav-item').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    $('#favHeaderBtn').addEventListener('click', () => switchTab('favorites'));
    $('#themeBtn').addEventListener('click', () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));
    $('#installBtn').addEventListener('click', () => openModal('installModal'));

    document.addEventListener('click', (e) => {
      const closeTarget = e.target.closest('[data-close]');
      if (closeTarget) closeModal(closeTarget.dataset.close);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllModals(); });

    $('#showSpeakBtn').addEventListener('click', () => state.modalItem && speakJP(getSpeakText(state.modalItem), 1.0));
    $('#showSlowBtn').addEventListener('click', () => state.modalItem && speakJP(getSpeakText(state.modalItem), 0.68));
    $('#showFlipBtn').addEventListener('click', () => $('#showCardRotatable').classList.toggle('rotated'));

    // 1. 회화 검색 & 필터
    const pSearch = $('#phraseSearch');
    const pClear = $('#phraseSearchClear');
    pSearch.addEventListener('input', () => { state.phraseQuery = pSearch.value; pClear.classList.toggle('hidden', !pSearch.value); renderPhrases(); });
    pClear.addEventListener('click', () => { pSearch.value = ''; state.phraseQuery = ''; pClear.classList.add('hidden'); renderPhrases(); pSearch.focus(); });
    $('#mustOnlyBtn').addEventListener('click', () => {
      state.mustOnly = !state.mustOnly;
      $('#mustOnlyBtn').classList.toggle('active', state.mustOnly);
      $('#mustOnlyBtn').setAttribute('aria-pressed', String(state.mustOnly));
      renderPhrases();
    });
    $('#categoryGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-cat]');
      if (!card) return;
      state.cat = state.cat === card.dataset.cat ? 'all' : card.dataset.cat;
      renderCategoryGrid();
      renderPhrases();
    });

    // 2. 단어장 / 메뉴사전 통합 탭
    $$('#view-vocab .top-sub-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.vocabSubTab = btn.dataset.vtab;
        $$('#view-vocab .top-sub-seg .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderVocabCatBar();
        renderVocabView();
      });
    });
    const vSearch = $('#vocabSearch');
    const vClear = $('#vocabSearchClear');
    vSearch.addEventListener('input', () => { state.vocabQuery = vSearch.value; vClear.classList.toggle('hidden', !vSearch.value); renderVocabView(); });
    vClear.addEventListener('click', () => { vSearch.value = ''; state.vocabQuery = ''; vClear.classList.add('hidden'); renderVocabView(); vSearch.focus(); });
    $('#vocabCatBar').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-vcat]');
      if (!chip) return;
      if (state.vocabSubTab === 'vocab') state.vocabCat = chip.dataset.vcat;
      else state.menuCat = chip.dataset.vcat;
      renderVocabCatBar();
      renderVocabView();
    });

    bindCardEvents($('#phraseList'));
    bindCardEvents($('#vocabList'));
    bindCardEvents($('#favList'));

    // 3. 문법·교재 탭
    $$('#view-grammar .top-sub-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.grammarSubTab = btn.dataset.gtab;
        $$('#view-grammar .top-sub-seg .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        $('#grammarLessonsPanel').classList.toggle('hidden', state.grammarSubTab !== 'lessons');
        $('#grammarKanaPanel').classList.toggle('hidden', state.grammarSubTab !== 'kana');
        $('#grammarVerbPanel').classList.toggle('hidden', state.grammarSubTab !== 'verbs');
      });
    });

    const gSearch = $('#grammarSearch');
    const gClear = $('#grammarSearchClear');
    gSearch.addEventListener('input', () => { state.grammarQuery = gSearch.value; gClear.classList.toggle('hidden', !gSearch.value); renderGrammarList(); });
    gClear.addEventListener('click', () => { gSearch.value = ''; state.grammarQuery = ''; gClear.classList.add('hidden'); renderGrammarList(); gSearch.focus(); });

    $('#grammarUnitBar').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-gunit]');
      if (!chip) return;
      state.grammarUnit = chip.dataset.gunit;
      renderGrammarUnitBar();
      renderGrammarList();
    });

    $('#grammarList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-gaction]');
      if (!btn) return;
      const action = btn.dataset.gaction;
      const gid = btn.dataset.gid;
      const lesson = GRAMMAR.find((g) => g.id === gid);
      if (!lesson) return;

      if (action === 'toggle') {
        state.grammarOpenId = state.grammarOpenId === gid ? null : gid;
        renderGrammarList();
      } else if (action === 'speak-ex') {
        const ex = lesson.examples[Number(btn.dataset.eidx)];
        if (ex) speakJP(ex.jp, 0.95);
      } else if (action === 'done') {
        if (state.grammarDone.has(gid)) {
          state.grammarDone.delete(gid);
          showToast('완료 체크를 해제했어요');
        } else {
          state.grammarDone.add(gid);
          showToast(`🎓 ${lesson.num}강 공부 완료!`);
        }
        safeSetStorage(STORAGE_KEYS.GRAMMAR_DONE, JSON.stringify([...state.grammarDone]));
        renderGrammarList();
      }
    });

    $$('#grammarKanaPanel [data-ktype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.kanaType = btn.dataset.ktype;
        $$('#grammarKanaPanel [data-ktype]').forEach((b) => b.classList.toggle('active', b === btn));
        renderKanaTable();
      });
    });
    $('#kanaTableWrap').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-kana-say]');
      if (cell) speakJP(cell.dataset.kanaSay, 0.85, true);
    });
    $('#verbTableBody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vsay]');
      if (btn) speakJP(btn.dataset.vsay, 0.9);
    });

    // 4. AI 사진 번역 이벤트
    $('#toggleLocalAiBtn').addEventListener('click', () => {
      const panel = $('#localAiPanel');
      const willOpen = panel.classList.contains('hidden');
      state.localPanelManual = willOpen;
      updateLocalAiUI();
    });
    $('#saveShortcutNameBtn').addEventListener('click', () => {
      const val = ($('#localShortcutNameInput').value || '').trim() || '타비노트번역';
      state.shortcutName = val;
      safeSetStorage(STORAGE_KEYS.LOCAL_SHORTCUT, val);
      updateLocalAiUI();
      showToast(`✅ 단축어 이름을 "${val}"으로 저장했어요`);
    });
    $('#runLocalShortcutBtn').addEventListener('click', launchLocalShortcut);
    $('#copyLocalPromptBtn').addEventListener('click', async () => {
      const prompt = buildLocalVisionPrompt(state.camMode);
      const ok = await copyTextSafe(prompt);
      showToast(ok ? '📋 프롬프트 복사 완료! Locally AI에서 사진과 함께 붙여넣으세요' : '복사에 실패했어요');
    });
    $('#pasteLocalResultBtn').addEventListener('click', async () => {
      if (navigator.clipboard && navigator.clipboard.readText) {
        try {
          const text = await navigator.clipboard.readText();
          if (text && text.trim()) {
            $('#localResultTextarea').value = text;
            importLocalTranslation(text);
            return;
          }
          showToast('클립보드가 비어 있어요. Locally AI 결과를 먼저 복사해 주세요');
          return;
        } catch (_) {}
      }
      $('#localResultTextarea').focus();
      showToast('아래 입력칸을 길게 눌러 직접 붙여넣은 뒤 [✨ 번역 카드로 변환]을 눌러 주세요');
    });
    $('#parseLocalTextBtn').addEventListener('click', () => {
      const text = ($('#localResultTextarea').value || '').trim();
      if (!text) return showToast('먼저 Locally AI 번역 결과를 붙여넣어 주세요');
      importLocalTranslation(text);
    });
    $('#clearLocalTextBtn').addEventListener('click', () => {
      $('#localResultTextarea').value = '';
      $('#cameraErrorBox').classList.add('hidden');
    });
    $('#copyCallbackUrlBtn').addEventListener('click', async () => {
      const ok = await copyTextSafe(getLocalCallbackPrefix());
      showToast(ok ? '📋 단축어용 타비노트 주소를 복사했어요' : '복사에 실패했어요');
    });
    window.addEventListener('hashchange', handleLocalResultFromUrl);

    $('#toggleApiKeyBtn').addEventListener('click', () => $('#apiKeyPanel').classList.toggle('hidden'));
    $('#toggleKeyVisBtn').addEventListener('click', () => { const inp = $('#geminiKeyInput'); inp.type = inp.type === 'password' ? 'text' : 'password'; });
    $('#saveApiKeyBtn').addEventListener('click', () => {
      const key = ($('#geminiKeyInput').value || '').trim();
      if (!key) return showToast('API 키를 입력해 주세요');
      state.geminiKey = key;
      safeSetStorage(STORAGE_KEYS.GEMINI_KEY, key);
      updateApiKeyUI();
      $('#apiKeyPanel').classList.add('hidden');
      showToast('🔑 API 키가 기기에 안전하게 저장되었어요');
    });
    $('#testApiKeyBtn').addEventListener('click', testGeminiApiKey);
    $('#deleteApiKeyBtn').addEventListener('click', () => {
      state.geminiKey = '';
      $('#geminiKeyInput').value = '';
      safeSetStorage(STORAGE_KEYS.GEMINI_KEY, '');
      updateApiKeyUI();
      showToast('API 키를 삭제했어요');
    });
    $$('.camera-mode-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.camMode = btn.dataset.cmode;
        $$('.camera-mode-seg .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
      });
    });
    $('#openCameraBtn').addEventListener('click', () => $('#cameraCaptureInput').click());
    $('#openGalleryBtn').addEventListener('click', () => $('#cameraGalleryInput').click());
    $('#cameraCaptureInput').addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; handlePhotoSelected(f); });
    $('#cameraGalleryInput').addEventListener('change', (e) => { const f = e.target.files?.[0]; e.target.value = ''; handlePhotoSelected(f); });
    $('#retranslateBtn').addEventListener('click', runPhotoTranslation);
    $('#clearPhotoBtn').addEventListener('click', () => {
      state.lastPhoto = null;
      $('#photoPreviewImg').removeAttribute('src');
      $('#photoPreviewWrap').classList.add('hidden');
      $('#cameraErrorBox').classList.add('hidden');
    });
    $('#cameraResultList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cam-action]');
      if (!btn || !state.lastCamResult) return;
      const idx = Number(btn.dataset.camIdx);
      const item = state.lastCamResult.items[idx];
      if (!item) return;
      const action = btn.dataset.camAction;
      if (action === 'detail') {
        const panel = $(`#camDetail-${idx}`);
        if (panel) {
          const isOpen = !panel.classList.toggle('hidden');
          btn.setAttribute('aria-expanded', String(isOpen));
          btn.textContent = isOpen ? '접기 ▴' : '설명 ▾';
        }
      } else if (action === 'speak') speakJP(item.jp || item.kana, 1.0);
      else if (action === 'slow') speakJP(item.jp || item.kana, 0.68);
      else if (action === 'show') {
        if (state.lastCamResult.mode === 'menu') {
          openShowModal({
            jp: `${item.jp} を1つください。`,
            kana: item.kana ? `${item.kana} をひとつください。` : '',
            ko: `${item.ko} 하나 주세요.`,
            koRead: item.koRead ? `${item.koRead} 히토츠 구다사이` : ''
          });
        } else {
          openShowModal({ jp: item.jp, kana: item.kana || '', ko: item.ko || '', koRead: item.koRead || '' });
        }
      }
    });
    $('#cameraHistoryList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-hidx]');
      if (!btn) return;
      const entry = state.camHistory[Number(btn.dataset.hidx)];
      if (entry) { renderCameraResult(entry); showToast('최근 번역 결과를 불러왔어요'); }
    });
    $('#clearHistoryBtn').addEventListener('click', () => {
      state.camHistory = [];
      safeSetStorage(STORAGE_KEYS.CAM_HISTORY, '[]');
      renderCameraHistory();
      showToast('최근 번역 기록을 비웠어요');
    });

    // 5. 퀴즈·도구 통합 탭
    $$('#view-study .top-sub-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.studySubTab = btn.dataset.stab;
        $$('#view-study .top-sub-seg .seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        $('#studyQuizPanel').classList.toggle('hidden', state.studySubTab !== 'quiz');
        $('#studyToolsPanel').classList.toggle('hidden', state.studySubTab !== 'tools');
      });
    });

    $('#modeFlashBtn').addEventListener('click', () => {
      state.quizMode = 'flash';
      $('#modeFlashBtn').classList.add('active'); $('#modeFlashBtn').setAttribute('aria-selected', 'true');
      $('#modeChoiceBtn').classList.remove('active'); $('#modeChoiceBtn').setAttribute('aria-selected', 'false');
      $('#flashPanel').classList.remove('hidden'); $('#choicePanel').classList.add('hidden');
    });
    $('#modeChoiceBtn').addEventListener('click', () => {
      state.quizMode = 'choice';
      $('#modeChoiceBtn').classList.add('active'); $('#modeChoiceBtn').setAttribute('aria-selected', 'true');
      $('#modeFlashBtn').classList.remove('active'); $('#modeFlashBtn').setAttribute('aria-selected', 'false');
      $('#choicePanel').classList.remove('hidden'); $('#flashPanel').classList.add('hidden');
      if (state.choiceQuestions.length === 0) initChoiceQuiz();
    });
    $('#quizCatSelect').addEventListener('change', () => buildQuizPool(false));
    $('#quizShuffleBtn').addEventListener('click', () => { buildQuizPool(false); showToast('🔀 카드를 새로 섞었어요'); });

    $('#flashCard').addEventListener('click', (e) => { if (!e.target.closest('button')) $('#flashCard').classList.toggle('flipped'); });
    $('#flashCard').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#flashCard').classList.toggle('flipped'); } });
    $('#flashSpeakBtn').addEventListener('click', (e) => { e.stopPropagation(); const item = state.quizPool[state.flashIdx % state.quizPool.length]; if (item) speakJP(getSpeakText(item), 1.0); });
    $('#flashSlowBtn').addEventListener('click', (e) => { e.stopPropagation(); const item = state.quizPool[state.flashIdx % state.quizPool.length]; if (item) speakJP(getSpeakText(item), 0.68); });
    $('#flashKnownBtn').addEventListener('click', () => { const item = state.quizPool[state.flashIdx % state.quizPool.length]; if (item) state.knownIds.add(item.id); state.flashIdx += 1; renderFlashCard(true); });
    $('#flashUnknownBtn').addEventListener('click', () => { const item = state.quizPool[state.flashIdx % state.quizPool.length]; if (item) state.knownIds.delete(item.id); state.flashIdx += 1; renderFlashCard(true); });

    $('#choiceOptions').addEventListener('click', (e) => { const btn = e.target.closest('.choice-opt'); if (btn) handleChoiceAnswer(Number(btn.dataset.optIdx)); });
    $('#choiceNextBtn').addEventListener('click', () => {
      if (state.choiceIdx + 1 < state.choiceQuestions.length) { state.choiceIdx += 1; renderChoiceQuestion(); }
      else showChoiceResult();
    });
    $('#choiceRestartBtn').addEventListener('click', initChoiceQuiz);

    // 환율 계산기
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
    $$('.quick-chip').forEach((chip) => chip.addEventListener('click', () => { $('#jpyInput').value = chip.dataset.jpy; updateCalcFromJpy(); }));
    $('#speakNumBtn').addEventListener('click', () => speakJP(numberToJapanese(getSanitizedJpy()).kana, 0.92));
    $('#showNumBtn').addEventListener('click', () => {
      const jpy = getSanitizedJpy();
      const jpNum = numberToJapanese(jpy);
      const krw = Math.round((jpy * state.ratePer100) / 100);
      openShowModal({ jp: jpNum.jp, kana: jpNum.kana, speakText: jpNum.kana, ko: `약 ${krw.toLocaleString()}원`, koRead: jpNum.ko });
    });

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
  }

  window.TABI_BRIDGE = {
    speakJP,
    showToast,
    escapeHtml,
    switchTab
  };

  // ==================== 초기화 ====================
  initTheme();
  updateOnlineStatus();
  updateFavBadge();
  updateApiKeyUI();
  updateLocalAiUI();
  renderCameraHistory();
  renderCategoryGrid();
  renderPhrases();
  renderVocabCatBar();
  renderVocabView();
  renderGrammarUnitBar();
  renderGrammarList();
  renderKanaTable();
  renderVerbTable();
  renderCounters();
  updateCalcFromJpy();
  initEvents();
  initPWA();
  handleLocalResultFromUrl();
})();
