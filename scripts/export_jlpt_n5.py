#!/usr/bin/env python3
"""
JLPT N5 기초교재(_source) → 타비노트(TabiNote)용 구조화 JS 데이터 추출기
출력: /Users/dave/japan-travel-app/js/data-jlpt-n5.js
"""
import importlib
import json
import os
import re
import shutil
import sys
from pathlib import Path

SRC_DIR = Path(
    "/Users/dave/Library/CloudStorage/GoogleDrive-groovenote@gmail.com/내 드라이브/00.퍼스트학원/클로드코드/JLPT_기초교재"
)
CODE_DIR = SRC_DIR / "_source"
AUDIO_SRC_DIR = SRC_DIR / "청해음성"

APP_DIR = Path("/Users/dave/japan-travel-app")
AUDIO_OUT_DIR = APP_DIR / "audio" / "jlpt-n5"
DATA_OUT_PATH = APP_DIR / "js" / "data-jlpt-n5.js"

sys.path.insert(0, str(CODE_DIR))

from jlpt_n5 import jp, ko  # noqa: E402
import listening_data as LD  # noqa: E402
import ch00  # noqa: E402
import ch09  # noqa: E402
import ch10  # noqa: E402
import mock_test  # noqa: E402

AUDIO_MAP = [
    ("ch10_01_expr.mp3", "Ch10_01_필수표현.mp3", "Ch10", "Ch10-01 필수 표현 12", "여자 → 남자 순서로 듣고 따라 말하기", "expr"),
    ("ch10_02_dictation.mp3", "Ch10_02_숫자받아쓰기.mp3", "Ch10", "Ch10-02 숫자·시간 받아쓰기", "연습 A · 8문항 (두 번 들려줌)", "dictation"),
    ("ch10_03_minimal.mp3", "Ch10_03_소리구별.mp3", "Ch10", "Ch10-03 소리 구별", "연습 B · 6문항 (장음·촉음·숫자)", "minimal"),
    ("ch10_04_q1.mp3", "Ch10_04_연습_問題1.mp3", "Ch10", "Ch10-04 연습 問題 1 (과제 이해)", "3문항 · 대화 받아쓰기 겸용", "ch10_q1"),
    ("ch10_05_q2.mp3", "Ch10_05_연습_問題2.mp3", "Ch10", "Ch10-05 연습 問題 2 (포인트 이해)", "3문항 · 대화 받아쓰기 겸용", "ch10_q2"),
    ("ch10_06_q3.mp3", "Ch10_06_연습_問題3.mp3", "Ch10", "Ch10-06 연습 問題 3 (발화 표현)", "4문항 · 상황에 맞는 말 고르기", "ch10_q3"),
    ("ch10_07_q4.mp3", "Ch10_07_연습_問題4.mp3", "Ch10", "Ch10-07 연습 問題 4 (즉시 응답)", "5문항 · 짧은 말에 바로 답하기", "ch10_q4"),
    ("mock_all.mp3", "모의고사_청해_전체.mp3", "Mock", "실전 모의고사 청해 전체 (24문항)", "問題 1~4 연속 재생 (실전 연습용 · 약 16분)", "mock_all"),
    ("mock_q1.mp3", "모의고사_청해_問題1.mp3", "Mock", "모의고사 問題 1 (과제 이해 · 7문항)", "질문 → 대화 → 질문", "mock_q1"),
    ("mock_q2.mp3", "모의고사_청해_問題2.mp3", "Mock", "모의고사 問題 2 (포인트 이해 · 6문항)", "질문 → 선택지 읽기 → 대화 → 질문", "mock_q2"),
    ("mock_q3.mp3", "모의고사_청해_問題3.mp3", "Mock", "모의고사 問題 3 (발화 표현 · 5문항)", "상황 설명 → 말 3개", "mock_q3"),
    ("mock_q4.mp3", "모의고사_청해_問題4.mp3", "Mock", "모의고사 問題 4 (즉시 응답 · 6문항)", "짧은 말 → 대답 3개", "mock_q4"),
]

_RUBY_STRIP_RE = re.compile(r'([一-龯々ヶヵ]+)\[([^\]]+)\]')
_TAG_STRIP_RE = re.compile(r'<[^>]+>')
_RT_STRIP_RE = re.compile(r'<rt>.*?</rt>', re.S)


def plain_jp(raw: str) -> str:
    """한자[후리가나] 마크업에서 TTS·검색용 순수 일본어 문자열 추출."""
    s = _RUBY_STRIP_RE.sub(r'\1', raw)
    s = re.sub(r'\{/?(?:u|hi|co)\}', '', s)
    s = s.replace('{blank}', ' ').replace('{star}', ' ')
    s = s.replace('**', '')
    return re.sub(r'\s+', ' ', s).strip()


def kana_jp(raw: str) -> str:
    """한자[후리가나] 마크업에서 읽기(가나) 위주 문자열 추출."""
    s = _RUBY_STRIP_RE.sub(r'\2', raw)
    s = re.sub(r'\{/?(?:u|hi|co)\}', '', s)
    s = s.replace('**', '')
    return s.strip()


def html_to_plain_text(html_str: str) -> str:
    s = _RT_STRIP_RE.sub('', html_str)
    s = _TAG_STRIP_RE.sub('', s)
    return re.sub(r'\s+', ' ', s).strip()


def extract_page_meta_and_body(page_html: str) -> dict:
    """page_shell()이 생성한 <section class="page">에서 배지·제목·부제·본문 HTML 추출."""
    badge_m = re.search(r'<span class="ph-badge[^"]*">(.*?)</span>', page_html, re.S)
    title_m = re.search(r'<h2 class="ph-title">(.*?)</h2>', page_html, re.S)
    sub_m = re.search(r'<div class="ph-sub">(.*?)</div>', page_html, re.S)

    body_start = page_html.find('<div class="page-body">')
    footer_start = page_html.find('<footer class="page-footer')
    if body_start != -1 and footer_start != -1:
        inner = page_html[body_start + len('<div class="page-body">'):footer_start].strip()
        if inner.endswith('</div>'):
            inner = inner[:-len('</div>')].strip()
    else:
        inner = page_html.strip()

    # 인라인 A4 고정 픽셀·mm 스타일을 반응형 친화적으로 가볍게 정리
    inner = re.sub(r'min-width:\s*\d+mm;?', '', inner)

    return {
        "badge": html_to_plain_text(badge_m.group(1)) if badge_m else "",
        "title": html_to_plain_text(title_m.group(1)) if title_m else "",
        "sub": html_to_plain_text(sub_m.group(1)) if sub_m else "",
        "html": inner,
    }


def extract_cover_info(cover_html: str) -> dict:
    """render_cover() HTML에서 학습 목표·핵심 패턴 추출."""
    goals = [m.strip() for m in re.findall(r'<li[^>]*>(.*?)</li>', cover_html, re.S)]
    patterns = []
    for m in re.finditer(
        r'<div class="pattern-item"><div class="pattern-unit">(.*?)</div>'
        r'<div class="pattern-jp">(.*?)</div><div class="pattern-ko">(.*?)</div></div>',
        cover_html,
        re.S,
    ):
        pat_jp_html = m.group(2).strip()
        patterns.append({
            "unit": html_to_plain_text(m.group(1)),
            "jpHtml": pat_jp_html,
            "speak": html_to_plain_text(pat_jp_html),
            "ko": html_to_plain_text(m.group(3)),
        })
    return {"goals": goals, "patterns": patterns}


def convert_test_question(q: dict) -> dict:
    stem_html = jp(q["stem"])
    stem_html = stem_html.replace("{blank}", '<span class="n5-tblank"></span>')
    stem_html = stem_html.replace(
        "{star}",
        '<span class="n5-star-slots">'
        '<span class="n5-slot"></span>'
        '<span class="n5-slot"></span>'
        '<span class="n5-slot star">★</span>'
        '<span class="n5-slot"></span>'
        '</span>',
    )
    out = {
        "num": q["num"],
        "part": q.get("part", 1),
        "stemHtml": stem_html,
        "speak": plain_jp(q["stem"]),
        "optsHtml": [jp(o) for o in q["opts"]],
        "ans": q["ans"],
        "exp": ko(q.get("exp", "")),
        "trans": q.get("trans", ""),
    }
    if "order" in q:
        out["order"] = q["order"]
    return out


def convert_listening_dialog(q: dict) -> dict:
    return {
        "num": q["num"],
        "ans": q["ans"],
        "introHtml": jp(q["intro"]),
        "qHtml": jp(q["q"]),
        "qKo": q.get("qko", ""),
        "lines": [
            {
                "who": who,
                "jpHtml": jp(text),
                "speak": plain_jp(text),
                "ko": ko_line,
            }
            for (who, text), ko_line in zip(q["lines"], q["ko"])
        ],
        "optsHtml": [jp(o) for o in q["opts"]],
        "exp": ko(q.get("exp", "")),
    }


def convert_listening_pick(q: dict, is_q3: bool) -> dict:
    out = {
        "num": q["num"],
        "ans": q["ans"],
        "optsHtml": [jp(o) for o in q["opts"]],
        "optsKo": q.get("oko", []),
        "exp": ko(q.get("exp", "")),
    }
    if is_q3:
        out["scene"] = q.get("scene", "")
        out["sayHtml"] = jp(q["say"])
        out["speak"] = plain_jp(q["say"])
    else:
        out["who"] = q.get("who", "F")
        out["sayHtml"] = jp(q["say"])
        out["speak"] = plain_jp(q["say"])
        out["ko"] = q.get("ko", "")
    return out


def build_ch00() -> dict:
    cover = extract_cover_info(ch00.build_p01_cover())
    sections = []
    for fn_name in [
        "build_p02_hiragana_chart",
        "build_p05_katakana_chart",
        "build_p07_pron_1",
        "build_p08_pron_2",
        "build_p09_greetings_numbers",
        "build_p10_check",
    ]:
        sections.append(extract_page_meta_and_body(getattr(ch00, fn_name)()))
    raw_ans = ch00.build_answer_page()
    ans_list = raw_ans if isinstance(raw_ans, list) else [raw_ans]
    answers = [extract_page_meta_and_body(p) for p in ans_list]
    return {
        "num": 0,
        "code": "Ch00",
        "titleKo": ch00.CH_TITLE_KO,
        "titleJpHtml": jp(ch00.CH_TITLE_JP),
        "kind": "intro",
        "goals": cover["goals"],
        "patterns": cover["patterns"],
        "sections": sections,
        "answers": answers,
    }


def build_standard_chapter(n: int) -> dict:
    mod = importlib.import_module(f"ch{n:02d}")
    cover = extract_cover_info(mod.build_p01_cover())

    vocab = []
    for row in list(mod.VOCAB_PART1) + list(mod.VOCAB_PART2):
        num_s, word, pos, meaning, note = row
        vocab.append({
            "num": num_s,
            "jpHtml": jp(word),
            "speak": plain_jp(word),
            "kana": kana_jp(word),
            "pos": pos,
            "ko": meaning,
            "noteHtml": ko(note) if note else "",
        })

    kanji = []
    for ch, stroke, meaning, readings, words in mod.KANJI_LIST:
        kanji.append({
            "char": ch,
            "stroke": stroke,
            "meaning": meaning,
            "readings": readings,
            "words": [
                {"jpHtml": jp(w), "speak": plain_jp(w), "ko": m}
                for w, m in words
            ],
        })

    units = []
    for u_idx in (1, 2, 3):
        concept_fn = getattr(mod, f"build_p0{2 + u_idx*2}_unit0{u_idx}")
        cu_fn = getattr(mod, f"build_p0{3 + u_idx*2}_unit0{u_idx}_cu")
        units.append({
            "unitNum": u_idx,
            "concept": extract_page_meta_and_body(concept_fn()),
            "checkup": extract_page_meta_and_body(cu_fn()),
        })

    reading = extract_page_meta_and_body(mod.build_p10_reading())
    test_qs = [convert_test_question(q) for q in mod.TEST_QUESTIONS]
    answers = [extract_page_meta_and_body(p) for p in mod.build_answer_pages()]

    return {
        "num": n,
        "code": f"Ch{n:02d}",
        "titleKo": mod.CH_TITLE_KO,
        "titleJpHtml": jp(mod.CH_TITLE_JP),
        "kind": "standard",
        "goals": cover["goals"],
        "patterns": cover["patterns"],
        "vocab": vocab,
        "kanji": kanji,
        "units": units,
        "reading": reading,
        "test": test_qs,
        "answers": answers,
    }


def build_ch09() -> dict:
    cover = extract_cover_info(ch09.build_p01_cover())
    strategies = [
        extract_page_meta_and_body(getattr(ch09, fn)())
        for fn in [
            "build_p02_reading_strat1a",
            "build_p03_reading_strat1b",
            "build_p04_reading_strat2a",
            "build_p05_reading_strat2b",
        ]
    ]
    kanji_themes = []
    for theme_title, theme_sub, rows in ch09.KANJI_100_THEMES:
        items = []
        for num_s, ch, meaning, readings, ex1, ex2 in rows:
            items.append({
                "num": num_s,
                "char": ch,
                "meaning": meaning,
                "readings": readings,
                "ex1Html": jp(ex1),
                "ex1Speak": plain_jp(ex1.split("(")[0]),
                "ex2Html": jp(ex2),
                "ex2Speak": plain_jp(ex2.split("(")[0]),
            })
        kanji_themes.append({
            "title": theme_title,
            "sub": theme_sub,
            "items": items,
        })

    test_qs = [convert_test_question(q) for q in ch09.FINAL_TEST_QS]
    answers = [extract_page_meta_and_body(p) for p in ch09.build_answer_pages()]

    return {
        "num": 9,
        "code": "Ch09",
        "titleKo": ch09.CH_TITLE_KO,
        "titleJpHtml": jp(ch09.CH_TITLE_JP),
        "kind": "reading_kanji",
        "goals": cover["goals"],
        "patterns": cover["patterns"],
        "strategies": strategies,
        "kanjiThemes": kanji_themes,
        "test": test_qs,
        "answers": answers,
    }


def build_ch10() -> dict:
    cover = extract_cover_info(ch10.p01())
    guide_page = extract_page_meta_and_body(ch10.p02())

    key_expr = [
        {"jpHtml": jp(a), "speak": plain_jp(a), "ko": b}
        for a, b in LD.KEY_EXPR
    ]
    dictation = [
        {
            "num": i,
            "fullHtml": jp(full),
            "speak": plain_jp(full),
            "blankHtml": jp(blank).replace("{b}", '<span class="n5-blank">______</span>'),
            "ans": ans,
            "ko": trans,
        }
        for i, (full, blank, ans, trans) in enumerate(LD.DICTATION_A, 1)
    ]
    minimal = [
        {
            "num": i,
            "speak": plain_jp(spoken),
            "optsHtml": [jp(o) for o in opts],
            "ansIdx": ans_idx,
            "ko": meaning,
        }
        for i, (spoken, opts, ans_idx, meaning) in enumerate(LD.MINIMAL, 1)
    ]

    cloze = []
    for name, q, cl in ch10.CLOZE:
        lines_blank = [t for _, t in q["lines"]]
        for idx, word in cl:
            lines_blank[idx] = lines_blank[idx].replace(word, "{b}", 1)
        cloze.append({
            "title": name,
            "trackFile": "ch10_04_q1.mp3" if "問題 1" in name else "ch10_05_q2.mp3",
            "lines": [
                {
                    "who": who,
                    "blankHtml": jp(b).replace("{b}", '<span class="n5-blank">______</span>'),
                    "fullHtml": jp(orig),
                    "ko": ko_line,
                }
                for (who, orig), b, ko_line in zip(q["lines"], lines_blank, q["ko"])
            ],
            "answersHtml": [jp(w) for _, w in cl],
        })

    return {
        "num": 10,
        "code": "Ch10",
        "titleKo": ch10.CH_TITLE_KO,
        "titleJpHtml": jp("聴解[ちょうかい]の練習[れんしゅう]"),
        "kind": "listening",
        "goals": cover["goals"],
        "patterns": cover["patterns"],
        "guideHtml": guide_page["html"],
        "keyExpr": key_expr,
        "dictation": dictation,
        "minimal": minimal,
        "q1": [convert_listening_dialog(q) for q in LD.CH10_Q1],
        "q2": [convert_listening_dialog(q) for q in LD.CH10_Q2],
        "q3": [convert_listening_pick(q, True) for q in LD.CH10_Q3],
        "q4": [convert_listening_pick(q, False) for q in LD.CH10_Q4],
        "cloze": cloze,
        "credit": LD.CREDIT,
    }


def extract_balanced_div(html_str: str, open_pattern: str) -> list[str]:
    """open_pattern에 매칭되는 <div>...</div> 블록을 중첩 div까지 정확히 균형 추출."""
    results = []
    for m in re.finditer(open_pattern, html_str, re.S):
        start = m.start()
        depth = 0
        pos = start
        for tm in re.finditer(r'<(/?)div\b[^>]*>', html_str[start:], re.S):
            if tm.group(1) == '':
                depth += 1
            else:
                depth -= 1
                if depth == 0:
                    pos = start + tm.end()
                    results.append(html_str[start:pos])
                    break
    return results


def extract_mock_passages() -> dict:
    """mock_test.build_part2_pages()에서 問題3~6 독해 지문 HTML 추출."""
    pages = mock_test.build_part2_pages()
    p3_list = extract_balanced_div(pages[2], r'<div class="mock-passage"[^>]*>')
    p4_list = extract_balanced_div(pages[3], r'<div class="mock-passage"[^>]*>')
    p5_list = extract_balanced_div(pages[4], r'<div class="mock-passage"[^>]*>')
    p6_list = extract_balanced_div(pages[5], r'<div class="doc-box"[^>]*>')

    return {
        "part3": p3_list[0] if p3_list else "",
        "part4_q20": p4_list[0] if len(p4_list) > 0 else "",
        "part4_q21": p4_list[1] if len(p4_list) > 1 else "",
        "part5": p5_list[0] if p5_list else "",
        "part6": p6_list[0] if p6_list else "",
    }


def build_mock() -> dict:
    passages = extract_mock_passages()
    return {
        "title": "JLPT N5 실전 모의고사 1회",
        "subtitle": "제1부 문자·어휘(25) · 제2부 문법·독해(25) · 제3부 청해(24) — 총 74문항",
        "part1": [convert_test_question(q) for q in mock_test.PART1_QS],
        "part2": [convert_test_question(q) for q in mock_test.PART2_QS],
        "passages": passages,
        "part3": {
            "q1": [convert_listening_dialog(q) for q in LD.MOCK_Q1],
            "q2": [convert_listening_dialog(q) for q in LD.MOCK_Q2],
            "q3": [convert_listening_pick(q, True) for q in LD.MOCK_Q3],
            "q4": [convert_listening_pick(q, False) for q in LD.MOCK_Q4],
        },
        "credit": LD.CREDIT,
    }


def copy_audio_files() -> list[dict]:
    AUDIO_OUT_DIR.mkdir(parents=True, exist_ok=True)
    tracks = []
    for dest_name, src_name, group, title, desc, target_key in AUDIO_MAP:
        src_path = AUDIO_SRC_DIR / src_name
        dest_path = AUDIO_OUT_DIR / dest_name
        if not src_path.exists():
            raise FileNotFoundError(f"Missing audio file: {src_path}")
        shutil.copy2(src_path, dest_path)
        size_mb = round(dest_path.stat().st_size / (1024 * 1024), 2)
        tracks.append({
            "id": target_key,
            "file": f"./audio/jlpt-n5/{dest_name}",
            "origName": src_name,
            "group": group,
            "title": title,
            "desc": desc,
            "sizeMB": size_mb,
        })
    return tracks


def main():
    tracks = copy_audio_files()
    chapters = [build_ch00()]
    for n in range(1, 9):
        chapters.append(build_standard_chapter(n))
    chapters.append(build_ch09())
    chapters.append(build_ch10())

    mock = build_mock()

    payload = {
        "meta": {
            "title": "JLPT N5 기초 완전정복",
            "chaptersCount": len(chapters),
            "audioCount": len(tracks),
            "mockTotal": len(mock["part1"]) + len(mock["part2"]) + sum(len(v) for v in mock["part3"].values()),
            "credit": LD.CREDIT,
        },
        "tracks": tracks,
        "chapters": chapters,
        "mock": mock,
    }

    js_text = (
        "// Auto-generated from JLPT_기초교재/_source by scripts/export_jlpt_n5.py\n"
        "window.TABI_JLPT_N5 = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    DATA_OUT_PATH.write_text(js_text, encoding="utf-8")

    print(f"Copied {len(tracks)} MP3 files -> {AUDIO_OUT_DIR}")
    print(f"Wrote {DATA_OUT_PATH} ({DATA_OUT_PATH.stat().st_size / 1024:.1f} KB)")
    print(f"Chapters: {len(chapters)} | Mock Qs: {payload['meta']['mockTotal']}")
    for k, v in mock["passages"].items():
        print(f"  passage {k}: {len(v)} chars")


if __name__ == "__main__":
    main()
