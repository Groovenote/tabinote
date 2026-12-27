(function () {
  'use strict';

  const DATA = window.TABI_JLPT_N5;
  if (!DATA) return;

  const STORAGE = {
    DONE_CHS: 'tabinote_jlpt_done_chs_v1',
    TEST_ANS: 'tabinote_jlpt_test_ans_v1',
    MOCK_ANS: 'tabinote_jlpt_mock_ans_v1',
    MOCK_SUBMITTED: 'tabinote_jlpt_mock_sub_v1',
    AUDIO_RATE: 'tabinote_jlpt_audio_rate_v1',
  };

  const CIRCLED = ['①', '②', '③', '④'];
  const PART1_LABELS = {
    1: '問題 1 · 한자 읽기 (01~08)',
    2: '問題 2 · 표기 (09~14)',
    3: '問題 3 · 문맥 규정 (15~20)',
    4: '問題 4 · 유의 표현 (21~25)',
  };
  const PART2_LABELS = {
    1: '問題 1 · 문법 형식 판단 (01~10)',
    2: '問題 2 · 문장 배열 ★ (11~15)',
    3: '問題 3 · 글의 흐름 빈칸 (16~19)',
    4: '問題 4 · 내용 이해 · 단문 (20~21)',
    5: '問題 5 · 내용 이해 · 중문 (22~23)',
    6: '問題 6 · 정보 검색 (24~25)',
  };

  function bridge() {
    return window.TABI_BRIDGE || {
      speakJP: () => {},
      showToast: () => {},
      escapeHtml: (s) => String(s || ''),
    };
  }

  function safeGet(k, fallback) {
    try {
      const v = window.localStorage.getItem(k);
      return v == null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }
  function safeSet(k, v) {
    try {
      window.localStorage.setItem(k, v);
    } catch (_) {}
  }
  function loadJson(k, fallback) {
    try {
      const raw = safeGet(k, '');
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  // ==================== 상태 ====================
  const st = {
    subTab: 'book', // book | audio | mock
    // 교재
    chNum: 1,
    chSec: 'overview', // overview | vocab | kanji | units | reading | test | answers | strat | k100 | listen
    unitIdx: 0,
    hideVocabKo: false,
    vocabQuery: '',
    k100Theme: 0,
    k100Query: '',
    doneChs: new Set(loadJson(STORAGE.DONE_CHS, [])),
    // 인터랙티브 답안 (key -> selected 1-based num)
    testAns: loadJson(STORAGE.TEST_ANS, {}),
    // 청해 트랙 허브
    audioFilter: 'all', // all | Ch10 | Mock
    activeTrackId: DATA.tracks[0]?.id || 'ch10_01_expr',
    audioRate: Number(safeGet(STORAGE.AUDIO_RATE, '1')) || 1,
    // 청해 받아쓰기/대본 공개
    revealedSet: new Set(),
    // 모의고사
    mockPart: 'p1', // p1 | p2 | p3
    mockMode: 'instant', // instant | exam
    mockAns: loadJson(STORAGE.MOCK_ANS, {}),
    mockSubmitted: safeGet(STORAGE.MOCK_SUBMITTED, '0') === '1',
    // 초기화 여부
    mounted: false,
  };

  let audioEl = null;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function getChapter(num) {
    return DATA.chapters.find((c) => c.num === num) || DATA.chapters[0];
  }

  function getTrackById(id) {
    return DATA.tracks.find((t) => t.id === id) || DATA.tracks[0];
  }

  function getDefaultSec(ch) {
    if (ch.kind === 'intro') return 'units';
    if (ch.kind === 'reading_kanji') return 'strat';
    if (ch.kind === 'listening') return 'listen';
    return 'vocab';
  }

  // ==================== 글로벌 오디오 플레이어 제어 ====================
  function ensureAudio() {
    if (audioEl) return audioEl;
    audioEl = new Audio();
    audioEl.preload = 'metadata';
    audioEl.playbackRate = st.audioRate;

    audioEl.addEventListener('timeupdate', syncPlayerProgress);
    audioEl.addEventListener('loadedmetadata', syncPlayerProgress);
    audioEl.addEventListener('play', syncPlayerButtons);
    audioEl.addEventListener('pause', syncPlayerButtons);
    audioEl.addEventListener('ended', () => {
      syncPlayerButtons();
      bridge().showToast('🎧 트랙 재생이 끝났어요');
    });
    audioEl.addEventListener('error', () => {
      syncPlayerButtons();
      bridge().showToast('음성 파일을 불러오지 못했어요. 네트워크를 확인해 주세요');
    });
    return audioEl;
  }

  function loadTrack(trackId, autoPlay = false) {
    const tr = getTrackById(trackId);
    if (!tr) return;
    st.activeTrackId = tr.id;
    const a = ensureAudio();
    const wantSrc = new URL(tr.file, window.location.href).href;
    if (a.src !== wantSrc) {
      a.src = tr.file;
      a.load();
    }
    a.playbackRate = st.audioRate;
    syncPlayerMeta();
    syncPlayerProgress();
    if (autoPlay) {
      a.play().catch(() => {
        bridge().showToast('재생 버튼을 한 번 더 눌러 주세요');
      });
    }
    syncPlayerButtons();
  }

  function togglePlay() {
    const a = ensureAudio();
    const tr = getTrackById(st.activeTrackId);
    if (!a.src && tr) {
      a.src = tr.file;
      a.playbackRate = st.audioRate;
    }
    if (a.paused) {
      a.play().catch(() => bridge().showToast('음성 재생에 실패했어요'));
    } else {
      a.pause();
    }
  }

  function seekDelta(deltaSec) {
    const a = ensureAudio();
    if (!Number.isFinite(a.duration)) return;
    a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + deltaSec));
    syncPlayerProgress();
  }

  function setAudioRate(rate) {
    st.audioRate = rate;
    safeSet(STORAGE.AUDIO_RATE, String(rate));
    if (audioEl) audioEl.playbackRate = rate;
    $$('.n5-rate-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.rate) === rate);
    });
  }

  function syncPlayerMeta() {
    const tr = getTrackById(st.activeTrackId);
    const bar = $('#n5GlobalPlayer');
    if (!bar || !tr) return;
    $('#n5PlayerTitle').textContent = tr.title;
    $('#n5PlayerSub').textContent = `${tr.desc} · ${tr.sizeMB}MB`;
    $$('.n5-track-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.trackId === tr.id);
    });
  }

  function syncPlayerVisibility() {
    const bar = $('#n5GlobalPlayer');
    if (!bar) return;
    const isPlaying = audioEl && !audioEl.paused && !audioEl.ended;
    const needAudio =
      st.subTab === 'audio' ||
      (st.subTab === 'book' && st.chNum === 10) ||
      (st.subTab === 'mock' && st.mockPart === 'p3') ||
      isPlaying;
    bar.classList.toggle('hidden', !needAudio);
  }

  function syncPlayerButtons() {
    const btn = $('#n5PlayPauseBtn');
    if (!btn) return;
    const playing = audioEl && !audioEl.paused && !audioEl.ended;
    btn.textContent = playing ? '⏸' : '▶';
    btn.setAttribute('aria-label', playing ? '일시정지' : '재생');
    syncPlayerVisibility();
  }

  function syncPlayerProgress() {
    const curEl = $('#n5TimeCur');
    const durEl = $('#n5TimeDur');
    const range = $('#n5SeekRange');
    if (!curEl || !durEl || !range || !audioEl) return;
    const cur = audioEl.currentTime || 0;
    const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
    curEl.textContent = formatTime(cur);
    durEl.textContent = formatTime(dur);
    if (dur > 0) {
      range.value = String(Math.round((cur / dur) * 1000));
    } else {
      range.value = '0';
    }
  }

  // ==================== 공통 문제/청해 렌더러 ====================
  function renderMcqCard(q, ansKey, storeObj, isExamMode, isSubmitted, badgeText = '') {
    const picked = storeObj[ansKey];
    const showResult = !isExamMode || isSubmitted;
    const isAnswered = picked != null;
    const isCorrect = isAnswered && Number(picked) === Number(q.ans);

    const optsHtml = q.optsHtml
      .map((optHtml, idx) => {
        const optNum = idx + 1;
        let cls = 'n5-opt';
        if (Number(picked) === optNum) cls += ' selected';
        if (showResult && isAnswered) {
          if (optNum === Number(q.ans)) cls += ' correct';
          else if (Number(picked) === optNum) cls += ' wrong';
        } else if (showResult && isSubmitted && optNum === Number(q.ans)) {
          cls += ' correct';
        }
        return `<button type="button" class="${cls}" data-qkey="${ansKey}" data-opt="${optNum}" data-scope="${isExamMode ? 'mock' : 'test'}">
          <span class="n5-opt-num">${CIRCLED[idx] || optNum}</span>
          <span class="n5-opt-txt jp-ruby">${optHtml}</span>
        </button>`;
      })
      .join('');

    const revOpen = st.revealedSet.has(`exp:${ansKey}`) || (showResult && (isAnswered || isSubmitted));
    const orderNote = q.order ? `<div class="n5-exp-order">정답 배열: ${q.order}</div>` : '';
    const transNote = q.trans ? `<div class="n5-exp-trans">해석: ${bridge().escapeHtml(q.trans)}</div>` : '';

    return `
      <div class="n5-qcard ${showResult && isAnswered ? (isCorrect ? 'is-ok' : 'is-no') : ''}">
        <div class="n5-qhead">
          <span class="n5-qnum">${String(q.num).padStart(2, '0')}</span>
          ${badgeText ? `<span class="n5-qbadge">${badgeText}</span>` : ''}
          ${showResult && isAnswered ? `<span class="n5-qmark ${isCorrect ? 'ok' : 'no'}">${isCorrect ? '⭕ 정답' : `❌ 오답 (정답 ${CIRCLED[q.ans - 1]})`}</span>` : ''}
          ${q.speak ? `<button type="button" class="n5-mini-tts" data-say="${bridge().escapeHtml(q.speak)}" title="문장 발음 듣기">🔊</button>` : ''}
        </div>
        <div class="n5-qstem jp-ruby">${q.stemHtml}</div>
        <div class="n5-opts">${optsHtml}</div>
        <div class="n5-qfoot">
          <button type="button" class="n5-toggle-btn" data-reveal="exp:${ansKey}">
            ${revOpen ? '해설 접기 ▴' : '정답·해설 보기 ▾'}
          </button>
        </div>
        <div class="n5-exp-box ${revOpen ? '' : 'hidden'}">
          <div class="n5-exp-ans">정답: <strong>${CIRCLED[q.ans - 1]}</strong></div>
          ${orderNote}
          ${transNote}
          ${q.exp ? `<div class="n5-exp-body">${q.exp}</div>` : ''}
        </div>
      </div>
    `;
  }

  function renderListeningDialogCard(q, ansKey, storeObj, isExamMode, isSubmitted, labelPrefix) {
    const picked = storeObj[ansKey];
    const showResult = !isExamMode || isSubmitted;
    const isAnswered = picked != null;
    const isCorrect = isAnswered && Number(picked) === Number(q.ans);
    const scriptOpen = st.revealedSet.has(`scr:${ansKey}`);

    const optsHtml = q.optsHtml
      .map((optHtml, idx) => {
        const optNum = idx + 1;
        let cls = 'n5-opt';
        if (Number(picked) === optNum) cls += ' selected';
        if (showResult && (isAnswered || isSubmitted)) {
          if (optNum === Number(q.ans)) cls += ' correct';
          else if (Number(picked) === optNum) cls += ' wrong';
        }
        return `<button type="button" class="${cls}" data-qkey="${ansKey}" data-opt="${optNum}" data-scope="${isExamMode ? 'mock' : 'test'}">
          <span class="n5-opt-num">${CIRCLED[idx]}</span>
          <span class="n5-opt-txt jp-ruby">${optHtml}</span>
        </button>`;
      })
      .join('');

    const linesHtml = q.lines
      .map(
        (ln) => `
        <div class="n5-dlg-row">
          <span class="n5-who ${ln.who === 'F' ? 'f' : 'm'}">${ln.who === 'F' ? '女' : '男'}</span>
          <div class="n5-dlg-txt">
            <div class="jp-ruby">${ln.jpHtml}</div>
            <div class="n5-dlg-ko">${bridge().escapeHtml(ln.ko)}</div>
          </div>
          <button type="button" class="n5-mini-tts" data-say="${bridge().escapeHtml(ln.speak)}" title="문장 듣기">🔊</button>
        </div>`
      )
      .join('');

    return `
      <div class="n5-qcard ${showResult && isAnswered ? (isCorrect ? 'is-ok' : 'is-no') : ''}">
        <div class="n5-qhead">
          <span class="n5-qnum">${labelPrefix} ${String(q.num).padStart(2, '0')}</span>
          ${showResult && isAnswered ? `<span class="n5-qmark ${isCorrect ? 'ok' : 'no'}">${isCorrect ? '⭕ 정답' : `❌ 오답 (정답 ${CIRCLED[q.ans - 1]})`}</span>` : ''}
        </div>
        <div class="n5-opts">${optsHtml}</div>
        <div class="n5-qfoot">
          <button type="button" class="n5-toggle-btn" data-reveal="scr:${ansKey}">
            ${scriptOpen ? '대본·해설 접기 ▴' : '📜 대본·정답·해설 보기 ▾'}
          </button>
        </div>
        <div class="n5-exp-box ${scriptOpen ? '' : 'hidden'}">
          <div class="n5-exp-ans">정답: <strong>${CIRCLED[q.ans - 1]}</strong> · <span class="n5-qko">${bridge().escapeHtml(q.qKo)}</span></div>
          <div class="n5-dlg-intro jp-ruby"><strong>상황:</strong> ${q.introHtml}</div>
          <div class="n5-dlg-list">${linesHtml}</div>
          <div class="n5-exp-body"><strong>해설:</strong> ${q.exp}</div>
        </div>
      </div>
    `;
  }

  function renderListeningPickCard(q, ansKey, storeObj, isExamMode, isSubmitted, isQ3, labelPrefix) {
    const picked = storeObj[ansKey];
    const showResult = !isExamMode || isSubmitted;
    const isAnswered = picked != null;
    const isCorrect = isAnswered && Number(picked) === Number(q.ans);
    const scriptOpen = st.revealedSet.has(`scr:${ansKey}`);

    const optsHtml = [1, 2, 3]
      .map((optNum) => {
        let cls = 'n5-opt n5-opt-compact';
        if (Number(picked) === optNum) cls += ' selected';
        if (showResult && (isAnswered || isSubmitted)) {
          if (optNum === Number(q.ans)) cls += ' correct';
          else if (Number(picked) === optNum) cls += ' wrong';
        }
        return `<button type="button" class="${cls}" data-qkey="${ansKey}" data-opt="${optNum}" data-scope="${isExamMode ? 'mock' : 'test'}">
          <span class="n5-opt-num">${CIRCLED[optNum - 1]}</span>
          <span class="n5-opt-txt">${optNum}번</span>
        </button>`;
      })
      .join('');

    const scriptOpts = q.optsHtml
      .map(
        (oh, idx) => `
        <div class="n5-pick-opt ${idx + 1 === Number(q.ans) ? 'is-ans' : ''}">
          <strong>${CIRCLED[idx]}</strong>
          <span class="jp-ruby">${oh}</span>
          <span class="n5-pick-ko">${bridge().escapeHtml(q.optsKo[idx] || '')}</span>
        </div>`
      )
      .join('');

    return `
      <div class="n5-qcard ${showResult && isAnswered ? (isCorrect ? 'is-ok' : 'is-no') : ''}">
        <div class="n5-qhead">
          <span class="n5-qnum">${labelPrefix} ${String(q.num).padStart(2, '0')}</span>
          ${showResult && isAnswered ? `<span class="n5-qmark ${isCorrect ? 'ok' : 'no'}">${isCorrect ? '⭕ 정답' : `❌ 오답 (정답 ${CIRCLED[q.ans - 1]})`}</span>` : ''}
        </div>
        ${isQ3 ? `<div class="n5-scene-box"><strong>상황:</strong> ${bridge().escapeHtml(q.scene)}</div>` : `<div class="n5-scene-box muted">🎧 음성을 듣고 알맞은 대답 ①~③을 고르세요.</div>`}
        <div class="n5-opts grid-3">${optsHtml}</div>
        <div class="n5-qfoot">
          <button type="button" class="n5-toggle-btn" data-reveal="scr:${ansKey}">
            ${scriptOpen ? '대본·해설 접기 ▴' : '📜 대본·정답·해설 보기 ▾'}
          </button>
        </div>
        <div class="n5-exp-box ${scriptOpen ? '' : 'hidden'}">
          <div class="n5-exp-ans">정답: <strong>${CIRCLED[q.ans - 1]}</strong></div>
          <div class="n5-dlg-intro">
            <span class="jp-ruby">${q.sayHtml}</span>
            ${q.ko ? `<div class="n5-dlg-ko">${bridge().escapeHtml(q.ko)}</div>` : ''}
          </div>
          <div class="n5-pick-list">${scriptOpts}</div>
          <div class="n5-exp-body"><strong>해설:</strong> ${q.exp}</div>
        </div>
      </div>
    `;
  }

  // ==================== 1. N5 교재 (Ch00 ~ Ch10) ====================
  function renderBookPanel() {
    const ch = getChapter(st.chNum);
    const doneCnt = st.doneChs.size;
    const totalCh = DATA.chapters.length;
    const pct = Math.round((doneCnt / totalCh) * 100);

    const chChips = DATA.chapters
      .map((c) => {
        const active = c.num === ch.num ? 'active' : '';
        const done = st.doneChs.has(c.num) ? 'done' : '';
        return `<button type="button" class="n5-ch-chip ${active} ${done}" data-ch="${c.num}">
          <span class="n5-ch-code">${c.code}</span>
          <span class="n5-ch-name">${bridge().escapeHtml(c.titleKo)}</span>
        </button>`;
      })
      .join('');

    // 챕터별 세부 섹션 탭 목록
    let secTabs = [];
    if (ch.kind === 'intro') {
      secTabs = [
        ['units', '🔤 문자·발음 본문'],
        ['answers', '✅ 정답·해설'],
      ];
    } else if (ch.kind === 'reading_kanji') {
      secTabs = [
        ['strat', '📖 독해 전략'],
        ['k100', '漢 필수한자 100'],
        ['test', '📝 Final Test (20)'],
        ['answers', '✅ 정답·해설'],
      ];
    } else if (ch.kind === 'listening') {
      secTabs = [
        ['listen', '🎧 청해 연습 전체'],
      ];
    } else {
      secTabs = [
        ['vocab', `📚 어휘 (${ch.vocab.length})`],
        ['kanji', `漢 한자 (${ch.kanji.length})`],
        ['units', '📘 Unit 1~3'],
        ['reading', '📰 독해'],
        ['test', `📝 Test (${ch.test.length})`],
        ['answers', '✅ 정답·해설'],
      ];
    }

    if (!secTabs.some(([k]) => k === st.chSec)) {
      st.chSec = secTabs[0][0];
    }

    const secBarHtml = secTabs
      .map(
        ([k, label]) =>
          `<button type="button" class="n5-sec-pill ${st.chSec === k ? 'active' : ''}" data-chsec="${k}">${label}</button>`
      )
      .join('');

    const isDone = st.doneChs.has(ch.num);

    const goalsHtml = ch.goals.map((g) => `<li>${g}</li>`).join('');
    const patsHtml = ch.patterns
      .map(
        (p) => `
        <button type="button" class="n5-pat-card" data-say="${bridge().escapeHtml(p.speak)}">
          <span class="n5-pat-unit">${bridge().escapeHtml(p.unit)}</span>
          <span class="n5-pat-jp jp-ruby">${p.jpHtml} <span class="n5-pat-spk">🔊</span></span>
          <span class="n5-pat-ko">${bridge().escapeHtml(p.ko)}</span>
        </button>`
      )
      .join('');

    const contentHtml = renderChapterSection(ch, st.chSec);

    return `
      <div class="tool-card n5-progress-card">
        <div class="progress-meta">
          <span>📘 JLPT N5 기초교재 학습 진도</span>
          <span>${doneCnt} / ${totalCh} 챕터 완료</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>

      <div class="n5-ch-scroll" role="tablist" aria-label="챕터 선택">${chChips}</div>

      <div class="tool-card n5-ch-hero">
        <div class="n5-ch-hero-top">
          <div>
            <span class="n5-ch-badge">${ch.code}</span>
            <h2 class="n5-ch-title">${bridge().escapeHtml(ch.titleKo)}</h2>
            <div class="n5-ch-jp jp-ruby">${ch.titleJpHtml}</div>
          </div>
          <button type="button" class="n5-done-btn ${isDone ? 'done' : ''}" data-toggle-done="${ch.num}">
            ${isDone ? '✅ 완료됨' : '☐ 완료 체크'}
          </button>
        </div>

        <details class="n5-overview-acc">
          <summary>🎯 학습 목표 · 핵심 패턴 (${ch.patterns.length}) 펼치기</summary>
          <ul class="n5-goal-list">${goalsHtml}</ul>
          <div class="n5-pat-grid">${patsHtml}</div>
        </details>
      </div>

      <div class="n5-sec-bar">${secBarHtml}</div>
      <div class="n5-sec-body">${contentHtml}</div>
    `;
  }

  function renderChapterSection(ch, sec) {
    if (ch.kind === 'intro') {
      if (sec === 'answers') {
        return ch.answers.map((a) => renderDocCard(a)).join('');
      }
      return ch.sections.map((s) => renderDocCard(s)).join('');
    }

    if (ch.kind === 'listening') {
      return renderCh10ListeningBook(ch);
    }

    if (ch.kind === 'reading_kanji') {
      if (sec === 'strat') {
        return ch.strategies.map((s) => renderDocCard(s)).join('');
      }
      if (sec === 'k100') {
        return renderKanji100Section(ch);
      }
      if (sec === 'test') {
        return renderChapterTestSection(ch);
      }
      return ch.answers.map((a) => renderDocCard(a)).join('');
    }

    // Standard chapters (Ch01 ~ Ch08)
    if (sec === 'vocab') return renderVocabSection(ch);
    if (sec === 'kanji') return renderKanjiSection(ch);
    if (sec === 'units') return renderUnitsSection(ch);
    if (sec === 'reading') return renderDocCard(ch.reading);
    if (sec === 'test') return renderChapterTestSection(ch);
    if (sec === 'answers') return ch.answers.map((a) => renderDocCard(a)).join('');
    return '';
  }

  function renderDocCard(doc) {
    return `
      <div class="tool-card n5-doc-card">
        <div class="n5-doc-head">
          ${doc.badge ? `<span class="n5-doc-badge">${bridge().escapeHtml(doc.badge)}</span>` : ''}
          <h3>${bridge().escapeHtml(doc.title)}</h3>
          ${doc.sub ? `<span class="n5-doc-sub">${bridge().escapeHtml(doc.sub)}</span>` : ''}
        </div>
        <div class="n5-doc">${doc.html}</div>
      </div>
    `;
  }

  function renderVocabSection(ch) {
    const q = st.vocabQuery.trim().toLowerCase();
    const list = ch.vocab.filter((v) => {
      if (!q) return true;
      return (
        v.speak.toLowerCase().includes(q) ||
        v.kana.toLowerCase().includes(q) ||
        v.ko.toLowerCase().includes(q) ||
        v.noteHtml.toLowerCase().includes(q)
      );
    });

    const cards = list
      .map(
        (v) => `
        <div class="n5-voca-card">
          <div class="n5-voca-main">
            <span class="n5-voca-num">${v.num}</span>
            <div class="n5-voca-word">
              <div class="n5-voca-jp jp-ruby">${v.jpHtml}</div>
              <div class="n5-voca-ko ${st.hideVocabKo ? 'masked' : ''}">
                <span class="n5-pos-tag">${bridge().escapeHtml(v.pos)}</span>
                <strong>${bridge().escapeHtml(v.ko)}</strong>
                ${v.noteHtml ? `<span class="n5-voca-note">${v.noteHtml}</span>` : ''}
              </div>
            </div>
          </div>
          <button type="button" class="n5-mini-tts lg" data-say="${bridge().escapeHtml(v.speak)}" title="발음 듣기">🔊</button>
        </div>`
      )
      .join('');

    return `
      <div class="n5-voca-toolbar">
        <input type="search" id="n5VocabSearch" class="n5-inline-input" placeholder="챕터 내 어휘 검색..." value="${bridge().escapeHtml(st.vocabQuery)}" />
        <button type="button" class="chip-toggle ${st.hideVocabKo ? 'active' : ''}" data-toggle-vko="1">
          ${st.hideVocabKo ? '👁️ 뜻 보이기' : '🙈 뜻 가리기'}
        </button>
      </div>
      <div class="n5-voca-list">${cards || '<div class="empty-state">검색 결과가 없어요</div>'}</div>
    `;
  }

  function renderKanjiSection(ch) {
    const cards = ch.kanji
      .map((k) => {
        const wordsHtml = k.words
          .map(
            (w) => `
            <button type="button" class="n5-kword-chip" data-say="${bridge().escapeHtml(w.speak)}">
              <span class="jp-ruby">${w.jpHtml}</span>
              <span class="n5-kword-ko">${bridge().escapeHtml(w.ko)}</span>
              <span class="n5-kword-spk">🔊</span>
            </button>`
          )
          .join('');
        return `
          <div class="tool-card n5-kanji-card">
            <div class="n5-kanji-left">
              <div class="n5-kanji-char">${bridge().escapeHtml(k.char)}</div>
              <span class="n5-kanji-stroke">${bridge().escapeHtml(k.stroke)}획</span>
            </div>
            <div class="n5-kanji-right">
              <div class="n5-kanji-head">
                <strong>${bridge().escapeHtml(k.meaning)}</strong>
                <span>${bridge().escapeHtml(k.readings)}</span>
              </div>
              <div class="n5-kword-row">${wordsHtml}</div>
            </div>
          </div>
        `;
      })
      .join('');
    return `<div class="n5-kanji-list">${cards}</div>`;
  }

  function renderKanji100Section(ch) {
    const themeBtns = ch.kanjiThemes
      .map(
        (t, idx) =>
          `<button type="button" class="n5-sec-pill ${st.k100Theme === idx ? 'active' : ''}" data-k100-theme="${idx}">테마 ${idx + 1}</button>`
      )
      .join('');
    const q = st.k100Query.trim().toLowerCase();
    const theme = ch.kanjiThemes[st.k100Theme] || ch.kanjiThemes[0];
    const items = q
      ? ch.kanjiThemes.flatMap((t) => t.items).filter((it) =>
          (it.char + it.meaning + it.readings + it.ex1Html + it.ex2Html).toLowerCase().includes(q)
        )
      : theme.items;

    const rows = items
      .map(
        (it) => `
        <div class="tool-card n5-kanji-card compact">
          <div class="n5-kanji-left">
            <div class="n5-kanji-char">${bridge().escapeHtml(it.char)}</div>
            <span class="n5-kanji-stroke">#${it.num}</span>
          </div>
          <div class="n5-kanji-right">
            <div class="n5-kanji-head">
              <strong>${bridge().escapeHtml(it.meaning)}</strong>
              <span>${bridge().escapeHtml(it.readings)}</span>
            </div>
            <div class="n5-kword-row">
              <button type="button" class="n5-kword-chip" data-say="${bridge().escapeHtml(it.ex1Speak)}"><span class="jp-ruby">${it.ex1Html}</span> 🔊</button>
              <button type="button" class="n5-kword-chip" data-say="${bridge().escapeHtml(it.ex2Speak)}"><span class="jp-ruby">${it.ex2Html}</span> 🔊</button>
            </div>
          </div>
        </div>`
      )
      .join('');

    return `
      <div class="n5-voca-toolbar">
        <input type="search" id="n5K100Search" class="n5-inline-input" placeholder="필수 한자 100 검색 (예: 시간, 日, 먹다...)" value="${bridge().escapeHtml(st.k100Query)}" />
      </div>
      ${q ? `<div class="n5-sub-caption">전체 100자 검색 결과: ${items.length}개</div>` : `<div class="n5-sec-bar">${themeBtns}</div><div class="n5-sub-caption"><strong>${bridge().escapeHtml(theme.title)}</strong></div>`}
      <div class="n5-kanji-list">${rows || '<div class="empty-state">검색 결과가 없어요</div>'}</div>
    `;
  }

  function renderUnitsSection(ch) {
    const idx = Math.max(0, Math.min(ch.units.length - 1, st.unitIdx));
    const unit = ch.units[idx];
    const btns = ch.units
      .map(
        (u, i) =>
          `<button type="button" class="seg-btn ${i === idx ? 'active' : ''}" data-unit-idx="${i}">UNIT 0${u.unitNum}</button>`
      )
      .join('');

    return `
      <div class="segmented full n5-unit-seg">${btns}</div>
      ${renderDocCard(unit.concept)}
      ${renderDocCard(unit.checkup)}
      <div class="n5-tip-footer">💡 Check Up 정답과 해설은 상단 <strong>[✅ 정답·해설]</strong> 탭에서 바로 확인할 수 있어요.</div>
    `;
  }

  function renderChapterTestSection(ch) {
    const prefix = `ch${ch.num}`;
    let answered = 0;
    let correct = 0;
    ch.test.forEach((q) => {
      const v = st.testAns[`${prefix}_q${q.num}`];
      if (v != null) {
        answered += 1;
        if (Number(v) === Number(q.ans)) correct += 1;
      }
    });

    const cards = ch.test
      .map((q) => renderMcqCard(q, `${prefix}_q${q.num}`, st.testAns, false, false, `問題 ${q.part}`))
      .join('');

    return `
      <div class="tool-card n5-score-strip">
        <div>
          <strong>${ch.code} 실전 테스트</strong>
          <span>풀이 ${answered}/${ch.test.length} · 정답 <strong>${correct}</strong>개</span>
        </div>
        <button type="button" class="small-action-btn" data-reset-test="${prefix}">🔄 초기화</button>
      </div>
      <div class="n5-q-list">${cards}</div>
    `;
  }

  function renderCh10ListeningBook(ch) {
    const playBtn = (tid, label) =>
      `<button type="button" class="pill-btn primary n5-play-track-btn" data-play-track="${tid}">🎧 ${label} 재생</button>`;

    const exprRows = ch.keyExpr
      .map(
        (e, i) => `
        <div class="n5-voca-card">
          <div class="n5-voca-main">
            <span class="n5-voca-num">${String(i + 1).padStart(2, '0')}</span>
            <div class="n5-voca-word">
              <div class="n5-voca-jp jp-ruby">${e.jpHtml}</div>
              <div class="n5-voca-ko">${bridge().escapeHtml(e.ko)}</div>
            </div>
          </div>
          <button type="button" class="n5-mini-tts" data-say="${bridge().escapeHtml(e.speak)}">🔊</button>
        </div>`
      )
      .join('');

    const dictRows = ch.dictation
      .map((d) => {
        const k = `dict:${d.num}`;
        const open = st.revealedSet.has(k);
        return `
          <div class="n5-dict-row">
            <div class="n5-dict-top">
              <span class="n5-qnum">${String(d.num).padStart(2, '0')}</span>
              <div class="jp-ruby n5-dict-stem">${open ? d.fullHtml : d.blankHtml}</div>
              <button type="button" class="n5-toggle-btn" data-reveal="${k}">${open ? '숨기기' : '정답'}</button>
            </div>
            ${open ? `<div class="n5-dict-ans">정답: <strong>${bridge().escapeHtml(d.ans)}</strong> · ${bridge().escapeHtml(d.ko)}</div>` : ''}
          </div>`;
      })
      .join('');

    const minRows = ch.minimal
      .map((m) => {
        const k = `ch10_min_${m.num}`;
        const picked = st.testAns[k];
        const ok = picked != null && Number(picked) === m.ansIdx + 1;
        return `
          <div class="n5-min-row">
            <span class="n5-qnum">${String(m.num).padStart(2, '0')}</span>
            <div class="n5-min-btns">
              ${m.optsHtml
                .map((oh, idx) => {
                  const val = idx + 1;
                  let cls = 'n5-opt n5-opt-compact';
                  if (Number(picked) === val) cls += ' selected';
                  if (picked != null) {
                    if (idx === m.ansIdx) cls += ' correct';
                    else if (Number(picked) === val) cls += ' wrong';
                  }
                  return `<button type="button" class="${cls}" data-qkey="${k}" data-opt="${val}" data-scope="test"><span class="jp-ruby">${oh}</span></button>`;
                })
                .join('')}
            </div>
            ${picked != null ? `<span class="n5-min-ko ${ok ? 'ok' : 'no'}">${ok ? '⭕' : '❌'} ${bridge().escapeHtml(m.ko)}</span>` : ''}
          </div>`;
      })
      .join('');

    const q1Html = ch.q1.map((q) => renderListeningDialogCard(q, `ch10_q1_${q.num}`, st.testAns, false, false, '問題 1')).join('');
    const q2Html = ch.q2.map((q) => renderListeningDialogCard(q, `ch10_q2_${q.num}`, st.testAns, false, false, '問題 2')).join('');
    const q3Html = ch.q3.map((q) => renderListeningPickCard(q, `ch10_q3_${q.num}`, st.testAns, false, false, true, '問題 3')).join('');
    const q4Html = ch.q4.map((q) => renderListeningPickCard(q, `ch10_q4_${q.num}`, st.testAns, false, false, false, '問題 4')).join('');

    const clozeHtml = ch.cloze
      .map((cz, i) => {
        const k = `cloze:${i}`;
        const open = st.revealedSet.has(k);
        const lines = cz.lines
          .map(
            (ln) => `
            <div class="n5-dlg-row">
              <span class="n5-who ${ln.who === 'F' ? 'f' : 'm'}">${ln.who === 'F' ? '女' : '男'}</span>
              <div class="n5-dlg-txt">
                <div class="jp-ruby">${open ? ln.fullHtml : ln.blankHtml}</div>
                ${open ? `<div class="n5-dlg-ko">${bridge().escapeHtml(ln.ko)}</div>` : ''}
              </div>
            </div>`
          )
          .join('');
        return `
          <div class="n5-qcard">
            <div class="n5-qhead">
              <span class="n5-qnum">${bridge().escapeHtml(cz.title)}</span>
              <button type="button" class="n5-toggle-btn" data-reveal="${k}">${open ? '빈칸으로 ▴' : '정답·해석 보기 ▾'}</button>
            </div>
            <div class="n5-dlg-list">${lines}</div>
            ${open ? `<div class="n5-exp-box"><div class="n5-exp-ans">빈칸 정답: <span class="jp-ruby">${cz.answersHtml.join(' / ')}</span></div></div>` : ''}
          </div>`;
      })
      .join('');

    return `
      <details class="tool-card n5-acc-card">
        <summary>📋 N5 청해 4유형 안내 · 답을 바꾸는 핵심어</summary>
        <div class="n5-doc">${ch.guideHtml}</div>
      </details>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>1. 필수 표현 12</h3>${playBtn('expr', 'Ch10_01')}</div>
        <div class="n5-voca-list">${exprRows}</div>
      </div>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>2. 연습 A · 숫자·시간 받아쓰기 (8문항)</h3>${playBtn('dictation', 'Ch10_02')}</div>
        <div class="n5-dict-list">${dictRows}</div>
      </div>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>3. 연습 B · 소리 구별 (6문항)</h3>${playBtn('minimal', 'Ch10_03')}</div>
        <div class="n5-min-list">${minRows}</div>
      </div>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>4. 問題 1 [과제 이해] (3문항)</h3>${playBtn('ch10_q1', 'Ch10_04')}</div>
        <div class="n5-q-list">${q1Html}</div>
      </div>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>5. 問題 2 [포인트 이해] (3문항)</h3>${playBtn('ch10_q2', 'Ch10_05')}</div>
        <div class="n5-q-list">${q2Html}</div>
      </div>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>6. 問題 3 [발화 표현] (4문항)</h3>${playBtn('ch10_q3', 'Ch10_06')}</div>
        <div class="n5-q-list">${q3Html}</div>
      </div>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>7. 問題 4 [즉시 응답] (5문항)</h3>${playBtn('ch10_q4', 'Ch10_07')}</div>
        <div class="n5-q-list">${q4Html}</div>
      </div>

      <div class="tool-card n5-ls-block">
        <div class="n5-ls-head"><h3>8. 대화 받아쓰기 (5지문)</h3>
          <div class="n5-btn-pair">${playBtn('ch10_q1', '04')} ${playBtn('ch10_q2', '05')}</div>
        </div>
        <div class="n5-q-list">${clozeHtml}</div>
      </div>

      <div class="n5-credit">${bridge().escapeHtml(ch.credit)}</div>
    `;
  }

  // ==================== 2. 청해 MP3 12트랙 플레이어 허브 ====================
  function renderAudioHubPanel() {
    const ch10 = getChapter(10);
    const filtered = DATA.tracks.filter((t) => st.audioFilter === 'all' || t.group === st.audioFilter);

    const trackListHtml = filtered
      .map(
        (t, idx) => `
        <button type="button" class="n5-track-item ${t.id === st.activeTrackId ? 'active' : ''}" data-track-id="${t.id}">
          <span class="n5-track-idx">${String(idx + 1).padStart(2, '0')}</span>
          <div class="n5-track-info">
            <div class="n5-track-title">${bridge().escapeHtml(t.title)}</div>
            <div class="n5-track-desc">${bridge().escapeHtml(t.desc)} · ${t.sizeMB}MB</div>
          </div>
          <span class="n5-track-badge ${t.group === 'Mock' ? 'mock' : ''}">${t.group === 'Mock' ? '모의' : 'Ch10'}</span>
        </button>`
      )
      .join('');

    // 현재 선택된 트랙의 연동 문제/대본 즉시 표시
    const syncedHtml = renderSyncedTrackContent(st.activeTrackId, ch10);

    return `
      <div class="n5-audio-filter-row">
        <button type="button" class="n5-sec-pill ${st.audioFilter === 'all' ? 'active' : ''}" data-afilter="all">전체 (12)</button>
        <button type="button" class="n5-sec-pill ${st.audioFilter === 'Ch10' ? 'active' : ''}" data-afilter="Ch10">Ch10 연습 (7)</button>
        <button type="button" class="n5-sec-pill ${st.audioFilter === 'Mock' ? 'active' : ''}" data-afilter="Mock">모의고사 (5)</button>
      </div>

      <div class="tool-card n5-track-list">${trackListHtml}</div>

      <div class="n5-synced-section">
        <div class="list-header">
          <h2>🎧 현재 트랙 연동 문제 · 대본</h2>
        </div>
        ${syncedHtml}
      </div>
      <div class="n5-credit">${bridge().escapeHtml(DATA.meta.credit)}</div>
    `;
  }

  function renderSyncedTrackContent(tid, ch10) {
    const m3 = DATA.mock.part3;
    if (tid === 'expr') {
      return `<div class="n5-voca-list">${ch10.keyExpr
        .map(
          (e, i) => `
          <div class="n5-voca-card">
            <div class="n5-voca-main">
              <span class="n5-voca-num">${String(i + 1).padStart(2, '0')}</span>
              <div class="n5-voca-word">
                <div class="n5-voca-jp jp-ruby">${e.jpHtml}</div>
                <div class="n5-voca-ko">${bridge().escapeHtml(e.ko)}</div>
              </div>
            </div>
            <button type="button" class="n5-mini-tts" data-say="${bridge().escapeHtml(e.speak)}">🔊</button>
          </div>`
        )
        .join('')}</div>`;
    }
    if (tid === 'dictation') {
      return `<div class="tool-card"><div class="n5-dict-list">${ch10.dictation
        .map((d) => {
          const k = `dict:${d.num}`;
          const open = st.revealedSet.has(k);
          return `<div class="n5-dict-row">
            <div class="n5-dict-top">
              <span class="n5-qnum">${String(d.num).padStart(2, '0')}</span>
              <div class="jp-ruby n5-dict-stem">${open ? d.fullHtml : d.blankHtml}</div>
              <button type="button" class="n5-toggle-btn" data-reveal="${k}">${open ? '숨기기' : '정답'}</button>
            </div>
            ${open ? `<div class="n5-dict-ans">정답: <strong>${bridge().escapeHtml(d.ans)}</strong> · ${bridge().escapeHtml(d.ko)}</div>` : ''}
          </div>`;
        })
        .join('')}</div></div>`;
    }
    if (tid === 'minimal') {
      return `<div class="tool-card"><div class="n5-min-list">${ch10.minimal
        .map((m) => {
          const k = `ch10_min_${m.num}`;
          const picked = st.testAns[k];
          const ok = picked != null && Number(picked) === m.ansIdx + 1;
          return `<div class="n5-min-row">
            <span class="n5-qnum">${String(m.num).padStart(2, '0')}</span>
            <div class="n5-min-btns">${m.optsHtml
              .map((oh, idx) => {
                const val = idx + 1;
                let cls = 'n5-opt n5-opt-compact';
                if (Number(picked) === val) cls += ' selected';
                if (picked != null) {
                  if (idx === m.ansIdx) cls += ' correct';
                  else if (Number(picked) === val) cls += ' wrong';
                }
                return `<button type="button" class="${cls}" data-qkey="${k}" data-opt="${val}" data-scope="test"><span class="jp-ruby">${oh}</span></button>`;
              })
              .join('')}</div>
            ${picked != null ? `<span class="n5-min-ko ${ok ? 'ok' : 'no'}">${ok ? '⭕' : '❌'} ${bridge().escapeHtml(m.ko)}</span>` : ''}
          </div>`;
        })
        .join('')}</div></div>`;
    }
    if (tid === 'ch10_q1') return `<div class="n5-q-list">${ch10.q1.map((q) => renderListeningDialogCard(q, `ch10_q1_${q.num}`, st.testAns, false, false, '問題 1')).join('')}</div>`;
    if (tid === 'ch10_q2') return `<div class="n5-q-list">${ch10.q2.map((q) => renderListeningDialogCard(q, `ch10_q2_${q.num}`, st.testAns, false, false, '問題 2')).join('')}</div>`;
    if (tid === 'ch10_q3') return `<div class="n5-q-list">${ch10.q3.map((q) => renderListeningPickCard(q, `ch10_q3_${q.num}`, st.testAns, false, false, true, '問題 3')).join('')}</div>`;
    if (tid === 'ch10_q4') return `<div class="n5-q-list">${ch10.q4.map((q) => renderListeningPickCard(q, `ch10_q4_${q.num}`, st.testAns, false, false, false, '問題 4')).join('')}</div>`;
    if (tid === 'mock_q1') return `<div class="n5-q-list">${m3.q1.map((q) => renderListeningDialogCard(q, `m_p3_q1_${q.num}`, st.mockAns, false, false, '모의 問題 1')).join('')}</div>`;
    if (tid === 'mock_q2') return `<div class="n5-q-list">${m3.q2.map((q) => renderListeningDialogCard(q, `m_p3_q2_${q.num}`, st.mockAns, false, false, '모의 問題 2')).join('')}</div>`;
    if (tid === 'mock_q3') return `<div class="n5-q-list">${m3.q3.map((q) => renderListeningPickCard(q, `m_p3_q3_${q.num}`, st.mockAns, false, false, true, '모의 問題 3')).join('')}</div>`;
    if (tid === 'mock_q4') return `<div class="n5-q-list">${m3.q4.map((q) => renderListeningPickCard(q, `m_p3_q4_${q.num}`, st.mockAns, false, false, false, '모의 問題 4')).join('')}</div>`;
    // mock_all
    return `
      <div class="n5-sub-caption"><strong>問題 1 (과제 이해 · 7문항)</strong></div>
      <div class="n5-q-list">${m3.q1.map((q) => renderListeningDialogCard(q, `m_p3_q1_${q.num}`, st.mockAns, false, false, '問題 1')).join('')}</div>
      <div class="n5-sub-caption"><strong>問題 2 (포인트 이해 · 6문항)</strong></div>
      <div class="n5-q-list">${m3.q2.map((q) => renderListeningDialogCard(q, `m_p3_q2_${q.num}`, st.mockAns, false, false, '問題 2')).join('')}</div>
      <div class="n5-sub-caption"><strong>問題 3 (발화 표현 · 5문항)</strong></div>
      <div class="n5-q-list">${m3.q3.map((q) => renderListeningPickCard(q, `m_p3_q3_${q.num}`, st.mockAns, false, false, true, '問題 3')).join('')}</div>
      <div class="n5-sub-caption"><strong>問題 4 (즉시 응답 · 6문항)</strong></div>
      <div class="n5-q-list">${m3.q4.map((q) => renderListeningPickCard(q, `m_p3_q4_${q.num}`, st.mockAns, false, false, false, '問題 4')).join('')}</div>
    `;
  }

  // ==================== 3. 실전 모의고사 1회 (74문항) ====================
  function computeMockScore() {
    const m = DATA.mock;
    let p1Ok = 0, p2Ok = 0, p3Ok = 0, answered = 0;
    m.part1.forEach((q) => {
      const v = st.mockAns[`m_p1_${q.num}`];
      if (v != null) { answered += 1; if (Number(v) === Number(q.ans)) p1Ok += 1; }
    });
    m.part2.forEach((q) => {
      const v = st.mockAns[`m_p2_${q.num}`];
      if (v != null) { answered += 1; if (Number(v) === Number(q.ans)) p2Ok += 1; }
    });
    ['q1', 'q2', 'q3', 'q4'].forEach((k) => {
      m.part3[k].forEach((q) => {
        const v = st.mockAns[`m_p3_${k}_${q.num}`];
        if (v != null) { answered += 1; if (Number(v) === Number(q.ans)) p3Ok += 1; }
      });
    });
    return { p1Ok, p2Ok, p3Ok, totalOk: p1Ok + p2Ok + p3Ok, answered, total: 74 };
  }

  function renderMockPanel() {
    const m = DATA.mock;
    const sc = computeMockScore();
    const isExam = st.mockMode === 'exam';
    const sub = st.mockSubmitted;

    const scoreBanner =
      !isExam || sub
        ? `<div class="n5-mock-score-grid">
            <div><span>제1부 어휘</span><strong>${sc.p1Ok} / 25</strong></div>
            <div><span>제2부 문법·독해</span><strong>${sc.p2Ok} / 25</strong></div>
            <div><span>제3부 청해</span><strong>${sc.p3Ok} / 24</strong></div>
            <div class="total ${sc.totalOk >= 52 ? 'pass' : ''}"><span>총점 (목표 52)</span><strong>${sc.totalOk} / 74</strong></div>
          </div>`
        : `<div class="n5-mock-exam-hint">🧪 실전 모드 진행 중 · 현재 <strong>${sc.answered} / 74</strong>문항 마킹됨</div>`;

    let bodyHtml = '';
    if (st.mockPart === 'p1') {
      let lastP = 0;
      bodyHtml = m.part1
        .map((q) => {
          const head = q.part !== lastP ? `<div class="n5-part-divider">${PART1_LABELS[q.part]}</div>` : '';
          lastP = q.part;
          return head + renderMcqCard(q, `m_p1_${q.num}`, st.mockAns, isExam, sub);
        })
        .join('');
    } else if (st.mockPart === 'p2') {
      let lastP = 0;
      bodyHtml = m.part2
        .map((q) => {
          let extra = '';
          if (q.part !== lastP) {
            extra += `<div class="n5-part-divider">${PART2_LABELS[q.part]}</div>`;
            if (q.part === 3) extra += `<div class="tool-card n5-doc">${m.passages.part3}</div>`;
            if (q.part === 5) extra += `<div class="tool-card n5-doc">${m.passages.part5}</div>`;
            if (q.part === 6) extra += `<div class="tool-card n5-doc">${m.passages.part6}</div>`;
            lastP = q.part;
          }
          if (q.num === 20) extra += `<div class="tool-card n5-doc"><div class="n5-pass-lbl">[단문 1 · 회사 이메일]</div>${m.passages.part4_q20}</div>`;
          if (q.num === 21) extra += `<div class="tool-card n5-doc"><div class="n5-pass-lbl">[단문 2 · 교실 벽 안내 메모]</div>${m.passages.part4_q21}</div>`;
          return extra + renderMcqCard(q, `m_p2_${q.num}`, st.mockAns, isExam, sub);
        })
        .join('');
    } else {
      const p3 = m.part3;
      bodyHtml = `
        <div class="tool-card n5-mock-audio-bar">
          <div class="n5-mock-audio-title">🎧 제3부 청해 음성 바로 듣기</div>
          <div class="n5-mock-audio-btns">
            <button type="button" class="pill-btn primary n5-play-track-btn" data-play-track="mock_all">▶ 전체 24문항 (16분)</button>
            <button type="button" class="pill-btn n5-play-track-btn" data-play-track="mock_q1">問題 1</button>
            <button type="button" class="pill-btn n5-play-track-btn" data-play-track="mock_q2">問題 2</button>
            <button type="button" class="pill-btn n5-play-track-btn" data-play-track="mock_q3">問題 3</button>
            <button type="button" class="pill-btn n5-play-track-btn" data-play-track="mock_q4">問題 4</button>
          </div>
        </div>
        <div class="n5-part-divider">問題 1 · 과제 이해 (7문항)</div>
        ${p3.q1.map((q) => renderListeningDialogCard(q, `m_p3_q1_${q.num}`, st.mockAns, isExam, sub, '問題 1')).join('')}
        <div class="n5-part-divider">問題 2 · 포인트 이해 (6문항)</div>
        ${p3.q2.map((q) => renderListeningDialogCard(q, `m_p3_q2_${q.num}`, st.mockAns, isExam, sub, '問題 2')).join('')}
        <div class="n5-part-divider">問題 3 · 발화 표현 (5문항)</div>
        ${p3.q3.map((q) => renderListeningPickCard(q, `m_p3_q3_${q.num}`, st.mockAns, isExam, sub, true, '問題 3')).join('')}
        <div class="n5-part-divider">問題 4 · 즉시 응답 (6문항)</div>
        ${p3.q4.map((q) => renderListeningPickCard(q, `m_p3_q4_${q.num}`, st.mockAns, isExam, sub, false, '問題 4')).join('')}
      `;
    }

    return `
      <div class="tool-card n5-mock-head">
        <div class="n5-mock-top-row">
          <div>
            <h2>${bridge().escapeHtml(m.title)}</h2>
            <p class="tool-desc">${bridge().escapeHtml(m.subtitle)}</p>
          </div>
        </div>
        <div class="n5-mock-controls">
          <div class="segmented" role="tablist">
            <button type="button" class="seg-btn ${!isExam ? 'active' : ''}" data-mock-mode="instant">⚡ 즉시 채점</button>
            <button type="button" class="seg-btn ${isExam ? 'active' : ''}" data-mock-mode="exam">🧪 실전 모드</button>
          </div>
          <div class="n5-btn-pair">
            ${isExam && !sub ? `<button type="button" class="small-action-btn primary" data-mock-submit="1">✅ 채점하기</button>` : ''}
            <button type="button" class="small-action-btn" data-mock-reset="1">🔄 초기화</button>
          </div>
        </div>
        ${scoreBanner}
      </div>

      <div class="segmented full n5-mock-part-seg">
        <button type="button" class="seg-btn ${st.mockPart === 'p1' ? 'active' : ''}" data-mock-part="p1">1부 어휘 (25)</button>
        <button type="button" class="seg-btn ${st.mockPart === 'p2' ? 'active' : ''}" data-mock-part="p2">2부 문법·독해 (25)</button>
        <button type="button" class="seg-btn ${st.mockPart === 'p3' ? 'active' : ''}" data-mock-part="p3">3부 청해 (24)</button>
      </div>

      <div class="n5-q-list">${bodyHtml}</div>
    `;
  }

  // ==================== 전체 뷰 렌더링 ====================
  function renderContent() {
    const body = $('#jlptMainArea');
    if (!body) return;

    $$('#view-jlpt .top-sub-seg .seg-btn').forEach((b) => {
      const active = b.dataset.jtab === st.subTab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });

    if (st.subTab === 'book') body.innerHTML = renderBookPanel();
    else if (st.subTab === 'audio') body.innerHTML = renderAudioHubPanel();
    else body.innerHTML = renderMockPanel();

    syncPlayerMeta();
    syncPlayerButtons();
    syncPlayerProgress();
    syncPlayerVisibility();
  }

  function mount() {
    const root = $('#view-jlpt');
    if (!root || st.mounted) return;
    st.mounted = true;

    const rateBtns = [0.75, 0.9, 1, 1.2]
      .map(
        (r) =>
          `<button type="button" class="n5-rate-btn ${st.audioRate === r ? 'active' : ''}" data-rate="${r}">${r === 1 ? '1.0x' : r + 'x'}</button>`
      )
      .join('');

    root.innerHTML = `
      <div class="sticky-search n5-sticky-top">
        <div class="segmented full top-sub-seg" role="tablist" aria-label="JLPT N5 메뉴">
          <button class="seg-btn active" role="tab" aria-selected="true" data-jtab="book" type="button">📖 N5 교재</button>
          <button class="seg-btn" role="tab" aria-selected="false" data-jtab="audio" type="button">🎧 청해 MP3</button>
          <button class="seg-btn" role="tab" aria-selected="false" data-jtab="mock" type="button">📝 모의고사</button>
        </div>

        <div id="n5GlobalPlayer" class="n5-player-bar">
          <div class="n5-player-row1">
            <button id="n5PlayPauseBtn" class="n5-play-btn" type="button" aria-label="재생">▶</button>
            <div class="n5-player-meta">
              <div id="n5PlayerTitle" class="n5-player-title">트랙을 선택하세요</div>
              <div id="n5PlayerSub" class="n5-player-sub">MP3 12트랙 · 스트리밍 재생</div>
            </div>
            <div class="n5-seek-btns">
              <button type="button" class="n5-skip-btn" data-seek="-5" title="5초 뒤로">-5s</button>
              <button type="button" class="n5-skip-btn" data-seek="5" title="5초 앞으로">+5s</button>
            </div>
          </div>
          <div class="n5-player-row2">
            <span id="n5TimeCur" class="n5-time">0:00</span>
            <input id="n5SeekRange" class="n5-seek-range" type="range" min="0" max="1000" value="0" aria-label="재생 위치" />
            <span id="n5TimeDur" class="n5-time">0:00</span>
            <div class="n5-rate-group">${rateBtns}</div>
          </div>
        </div>
      </div>

      <div id="jlptMainArea" class="n5-main-area"></div>
    `;

    // 이벤트 위임
    root.addEventListener('click', (e) => {
      const target = e.target;

      // 상단 서브탭
      const jtab = target.closest('[data-jtab]');
      if (jtab) {
        st.subTab = jtab.dataset.jtab;
        renderContent();
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      // 플레이어 버튼
      if (target.closest('#n5PlayPauseBtn')) {
        togglePlay();
        return;
      }
      const skip = target.closest('[data-seek]');
      if (skip) {
        seekDelta(Number(skip.dataset.seek));
        return;
      }
      const rateBtn = target.closest('.n5-rate-btn');
      if (rateBtn) {
        setAudioRate(Number(rateBtn.dataset.rate));
        return;
      }

      // 챕터 선택
      const chBtn = target.closest('[data-ch]');
      if (chBtn) {
        const nextNum = Number(chBtn.dataset.ch);
        st.chNum = nextNum;
        st.unitIdx = 0;
        st.vocabQuery = '';
        st.chSec = getDefaultSec(getChapter(nextNum));
        renderContent();
        return;
      }

      // 챕터 완료 체크
      const doneBtn = target.closest('[data-toggle-done]');
      if (doneBtn) {
        const n = Number(doneBtn.dataset.toggleDone);
        if (st.doneChs.has(n)) {
          st.doneChs.delete(n);
          bridge().showToast(`Ch${String(n).padStart(2, '0')} 완료 체크 해제`);
        } else {
          st.doneChs.add(n);
          bridge().showToast(`🎉 Ch${String(n).padStart(2, '0')} 학습 완료!`);
        }
        safeSet(STORAGE.DONE_CHS, JSON.stringify([...st.doneChs]));
        renderContent();
        return;
      }

      // 챕터 섹션 탭
      const secBtn = target.closest('[data-chsec]');
      if (secBtn) {
        st.chSec = secBtn.dataset.chsec;
        renderContent();
        return;
      }

      // 유닛 전환
      const uBtn = target.closest('[data-unit-idx]');
      if (uBtn) {
        st.unitIdx = Number(uBtn.dataset.unitIdx);
        renderContent();
        return;
      }

      // 어휘 뜻 가리기
      if (target.closest('[data-toggle-vko]')) {
        st.hideVocabKo = !st.hideVocabKo;
        renderContent();
        return;
      }

      // 필수한자 100 테마
      const kTheme = target.closest('[data-k100-theme]');
      if (kTheme) {
        st.k100Theme = Number(kTheme.dataset.k100Theme);
        renderContent();
        return;
      }

      // 트랙 선택 / 바로 재생
      const trItem = target.closest('[data-track-id]');
      if (trItem) {
        loadTrack(trItem.dataset.trackId, true);
        renderContent();
        return;
      }
      const playTr = target.closest('[data-play-track]');
      if (playTr) {
        loadTrack(playTr.dataset.playTrack, true);
        bridge().showToast(`🎧 ${getTrackById(playTr.dataset.playTrack).title} 재생`);
        return;
      }

      // 오디오 필터
      const af = target.closest('[data-afilter]');
      if (af) {
        st.audioFilter = af.dataset.afilter;
        renderContent();
        return;
      }

      // TTS 재생
      const sayBtn = target.closest('[data-say]');
      if (sayBtn) {
        bridge().speakJP(sayBtn.dataset.say, 0.94);
        return;
      }

      // 객관식 보기 선택
      const optBtn = target.closest('.n5-opt[data-qkey]');
      if (optBtn) {
        const key = optBtn.dataset.qkey;
        const val = Number(optBtn.dataset.opt);
        const scope = optBtn.dataset.scope;
        if (scope === 'mock' || key.startsWith('m_')) {
          st.mockAns[key] = val;
          safeSet(STORAGE.MOCK_ANS, JSON.stringify(st.mockAns));
        } else {
          st.testAns[key] = val;
          safeSet(STORAGE.TEST_ANS, JSON.stringify(st.testAns));
        }
        renderContent();
        return;
      }

      // 해설 / 대본 / 받아쓰기 토글
      const revBtn = target.closest('[data-reveal]');
      if (revBtn) {
        const k = revBtn.dataset.reveal;
        if (st.revealedSet.has(k)) st.revealedSet.delete(k);
        else st.revealedSet.add(k);
        renderContent();
        return;
      }

      // 챕터 테스트 초기화
      const rstTest = target.closest('[data-reset-test]');
      if (rstTest) {
        const prefix = rstTest.dataset.resetTest + '_';
        Object.keys(st.testAns).forEach((k) => {
          if (k.startsWith(prefix)) delete st.testAns[k];
        });
        safeSet(STORAGE.TEST_ANS, JSON.stringify(st.testAns));
        bridge().showToast('테스트 답안을 초기화했어요');
        renderContent();
        return;
      }

      // 모의고사 컨트롤
      const mMode = target.closest('[data-mock-mode]');
      if (mMode) {
        st.mockMode = mMode.dataset.mockMode;
        renderContent();
        return;
      }
      const mPart = target.closest('[data-mock-part]');
      if (mPart) {
        st.mockPart = mPart.dataset.mockPart;
        renderContent();
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }
      if (target.closest('[data-mock-submit]')) {
        st.mockSubmitted = true;
        safeSet(STORAGE.MOCK_SUBMITTED, '1');
        const sc = computeMockScore();
        bridge().showToast(`채점 완료! 총점 ${sc.totalOk} / 74점`);
        renderContent();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (target.closest('[data-mock-reset]')) {
        st.mockAns = {};
        st.mockSubmitted = false;
        safeSet(STORAGE.MOCK_ANS, '{}');
        safeSet(STORAGE.MOCK_SUBMITTED, '0');
        bridge().showToast('모의고사 답안을 초기화했어요');
        renderContent();
        return;
      }
    });

    // 검색 입력 & 시크바 입력
    root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.id === 'n5SeekRange') {
        const a = ensureAudio();
        if (Number.isFinite(a.duration) && a.duration > 0) {
          a.currentTime = (Number(t.value) / 1000) * a.duration;
          syncPlayerProgress();
        }
        return;
      }
      if (t.id === 'n5VocabSearch') {
        st.vocabQuery = t.value;
        const pos = t.selectionStart;
        renderContent();
        const inp = $('#n5VocabSearch');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
        return;
      }
      if (t.id === 'n5K100Search') {
        st.k100Query = t.value;
        const pos = t.selectionStart;
        renderContent();
        const inp = $('#n5K100Search');
        if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      }
    });

    loadTrack(st.activeTrackId, false);
    renderContent();
  }

  window.TABI_JLPT_UI = {
    mount,
    onTabEnter() {
      if (!st.mounted) mount();
    },
    openAudioTrack(trackId) {
      if (!st.mounted) mount();
      st.subTab = 'audio';
      loadTrack(trackId, true);
      renderContent();
    },
  };
})();
