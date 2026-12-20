#!/usr/bin/env python3
"""Build the static guide.  Usage:  python3 source/build.py [out_dir]   (default: the repository root)
Reads content/<lang>/*.html and data/<lang>/*.json, writes a ready-to-host site."""
import json, re, sys, shutil, html, pathlib
from config import SITE, LANGS, STRINGS, PARTS, PAGES
import typeset

SRC = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else SRC.parent
import hashlib as _h
VERSION = _h.md5(b"".join((SRC/"assets"/f).read_bytes() for f in ("site.css","site.js","slides.js","progress.js","labs.js"))).hexdigest()[:8]  # changes whenever an asset changes, so browsers never keep a stale copy

def slugify(s):
    s = re.sub(r"<[^>]+>", "", s).lower()
    s = re.sub(r"[^a-z0-9؀-ۿ]+", "-", s).strip("-")
    return s or "s"

def strip(s):
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))).strip()

ATTR = re.compile(r'([\w:-]+)\s*=\s*"([^"]*)"')
def attrs(s): return dict(ATTR.findall(s))

# ------------------------------------------------------------------ content
def read_topic(lang, slug):
    raw = (SRC / "content" / lang / f"{slug}.html").read_text(encoding="utf-8")
    m = re.match(r"\s*<!--meta\s*(\{.*?\})\s*-->", raw, re.S)
    meta = json.loads(m.group(1)) if m else {}
    body = raw[m.end():] if m else raw
    secs = []
    for sm in re.finditer(r"<section\b([^>]*)>(.*?)</section>", body, re.S):
        a = attrs(sm.group(1)); a["body"] = sm.group(2)
        a["id"] = a.get("id") or slugify(a.get("data-title", "section"))
        secs.append(a)
    return meta, secs

# ------------------------------------------------------------------ glossary auto-linking
SKIP_TAGS = {"a", "code", "pre", "math", "svg", "dfn", "h1", "h2", "h3", "h4", "summary", "button",
             "label", "textarea", "select", "option", "script", "style", "th", "var"}
SKIP_CLASSES = {"cond", "name", "dn", "qn", "tag", "mono", "op", "fix", "eq", "formula", "kv"}
VOID = {"br", "img", "input", "hr", "meta", "link", "col", "source", "wbr"}

def autolink(body, terms, used):
    """Wrap the first use of each glossary term on a page in <dfn data-g>."""
    out, stack = [], []
    for tok in re.split(r"(<[^>]+>)", body):
        if tok.startswith("<"):
            out.append(tok)
            m = re.match(r"<\s*(/)?\s*([a-zA-Z0-9]+)([^>]*)>", tok)
            if not m: continue
            closing, tag, rest = m.group(1), m.group(2).lower(), m.group(3)
            if tag in VOID or rest.rstrip().endswith("/"): continue
            if closing:
                while stack:
                    t = stack.pop()
                    if t[0] == tag: break
            else:
                cls = set(attrs(rest).get("class", "").split())
                stack.append((tag, tag in SKIP_TAGS or bool(cls & SKIP_CLASSES) or "data-widget" in rest))
            continue
        if not tok.strip() or any(s[1] for s in stack):
            out.append(tok); continue
        for key, rx in terms:
            if key in used: continue
            mm = rx.search(tok)
            if mm:
                used.add(key)
                tok = tok[:mm.start()] + f'<dfn data-g="{html.escape(key)}">{mm.group(0)}</dfn>' + tok[mm.end():]
                # stop scanning the inserted dfn: split again would be costly; one term per text node
                break
        out.append(tok)
    return "".join(out)

def term_regexes(gloss):
    items = []
    for g in gloss:
        if g.get("auto") is False: continue
        for form in [g["term"]] + g.get("aliases", []):
            caps = form.upper() == form or any(ch.isdigit() for ch in form)
            rx = re.compile(r"(?<![\w-])" + re.escape(form) + r"(?![\w-])", 0 if caps else re.I)
            items.append((g["id"], rx, len(form)))
    items.sort(key=lambda x: -x[2])
    return [(k, r) for k, r, _ in items]

# ------------------------------------------------------------------ page shell
ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>'
ICON_MENU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>'
ICON_MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>'
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700;800&family=Caveat:wght@500;600&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+Math&display=swap" rel="stylesheet">')
THEME_BOOT = "<script>try{var t=localStorage.getItem('mg-theme');if(t)document.documentElement.dataset.theme=t;else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark'}catch(e){}</script><script>try{if(localStorage.getItem('mg-side')==='1')document.documentElement.classList.add('side-hidden');if(localStorage.getItem('mg-side-mini')==='1')document.documentElement.classList.add('side-mini');if(localStorage.getItem('mg-rc-mini')==='1')document.documentElement.classList.add('rc-mini')}catch(e){}</script>"

def sidebar(lang, active, base):
    S = STRINGS[lang]
    links = [("index", S["home"]), ("glossary", S["glossary"]), ("formulas", S["formulas"]),
             ("practice", S["practice"]), ("flashcards", S["flashcards"])]
    h = ['<button type="button" class="mini-btn" id="sideMini" aria-label="Shrink topics panel" title="Shrink"><span aria-hidden="true">‹</span></button><div class="side-links">']
    for slug, t in links:
        cur = ' aria-current="page"' if slug == active else ""
        h.append(f'<a href="{base}{"" if slug=="index" else slug+".html"}"{cur}>{t}</a>' if slug != "index" else f'<a href="{base}index.html"{cur}>{t}</a>')
    h.append(extra_links(S, base) + '</div>')
    for num, name, _, _, topics in PARTS:
        ring = (f'<svg class="ring" viewBox="0 0 30 30" aria-hidden="true"><circle class="bg" cx="15" cy="15" r="12"/><circle class="fg" cx="15" cy="15" r="12" pathLength="100"/>'
                f'<text x="15" y="19.4" text-anchor="middle">{num}</text></svg>')
        h.append(f'<div class="part" data-part="{num}"><h4>{ring}<span class="mono">{S["part"]} {num}</span><span class="nm">{name}</span></h4><ul>')
        for slug, t in topics:
            cur = ' aria-current="page"' if slug == active else ""
            h.append(f'<li><a href="{base}{slug}.html"{cur}>{t}</a></li>')
        h.append("</ul></div>")
    h.append(f'<p class="note">{credit(lang)}</p>')
    return "".join(h)

def extra_links(S, base, plain=False):
    """Download links, only for the files this course actually publishes (book_file / sheet_file may be None)."""
    arrow = "" if plain else " ↓"
    return "".join(f'<a href="{base}{SITE[k]}">{S[n]}{arrow}</a>' for k, n in (("book_file", "book"), ("sheet_file", "sheet")) if SITE.get(k))

def credit(lang):
    return STRINGS[lang]["credit"].format(**SITE)

def footer(lang, base):
    S = STRINGS[lang]
    return (f'<footer class="foot"><p class="credit">{credit(lang)}</p><div class="links">'
            f'<a href="{base}index.html">{SITE["brand_text"]}</a><a href="{base}glossary.html">{S["glossary"]}</a>'
            f'<a href="{base}formulas.html">{S["formulas"]}</a><a href="{base}practice.html">{S["practice"]}</a>'
            f'{extra_links(S, base, plain=True)}<a href="{base}about.html">{S["about"]}</a></div></footer>')

def shell(lang, *, base, title, desc, active, main, toc="", wide=False):
    S, L = STRINGS[lang], LANGS[lang]
    tjs = json.dumps({k: S[k] for k in ("more", "right", "wrong", "noHits", "k_topic", "k_section", "k_term", "k_page")}, ensure_ascii=False)
    slides_js = f'<script src="{base}assets/slides.js?v={VERSION}"></script>\n' if (SRC / 'data' / lang / 'slides.json').exists() else ''
    top_links = "".join(f'<a href="{base}{s}.html"{" aria-current=page" if s==active else ""}>{S[s]}</a>' for s in ("glossary", "formulas", "practice", "flashcards"))
    return f"""<!DOCTYPE html>
<html lang="{lang}" dir="{L['dir']}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="claude:search" content="{html.escape(SITE['blurb'])}">
{FONTS}
<link rel="icon" href="{base}assets/mark.svg" type="image/svg+xml">
<link rel="icon" href="{base}assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{base}assets/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{SITE['brand_text']}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="{SITE['site_url']}assets/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{html.escape(SITE['og_alt'])}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f7f6f3">
<link rel="stylesheet" href="{base}assets/site.css?v={VERSION}">
{THEME_BOOT}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<marker id="tri" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M1 1 L11 6 L1 11 Z" fill="var(--card)" stroke="var(--ink)" stroke-width="1.5"/></marker>
<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="var(--ink)" stroke-width="1.8"/></marker>
<marker id="arrB" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="var(--blue)" stroke-width="1.8"/></marker>
<marker id="dia" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="12" markerHeight="9" orient="auto"><path d="M1 5 L7 1 L13 5 L7 9 Z" fill="var(--card)" stroke="var(--ink)" stroke-width="1.4"/></marker>
</defs></svg>
<div class="ruler" aria-hidden="true"><i id="prog"></i></div>
<header class="top">
  <button class="iconbtn menu-btn" id="menuBtn" aria-label="{S['menu']}" aria-expanded="false" aria-controls="side">{ICON_MENU}</button>
  <a class="brand" href="{base}index.html"><b>{SITE['brand']}</b><span class="mono">{SITE['tagline']}</span></a>
  <nav class="topnav" aria-label="Guide pages">{top_links}</nav>
  <a class="prog-chip" id="progChip" href="{base}index.html#progress" title="Your progress on this device">0%</a>
  <div class="search" role="search">{ICON_SEARCH}<input id="q" type="search" placeholder="{S['search']}" autocomplete="off" aria-label="{S['searchLabel']}"><div class="results" id="res"></div></div>
  <button class="iconbtn" id="theme" aria-label="{S['theme']}">{ICON_MOON}</button>
</header>
<div class="scrim" id="scrim"></div>
<div class="shell{' has-toc' if toc else ''}">
  <nav class="side" id="side" aria-label="All topics">{sidebar(lang, active, base)}</nav>
  <main id="main" tabindex="-1"><div class="col{' wide' if wide else ''}">{main}{footer(lang, base)}</div></main>
  {toc}
</div>
<script>window.MG={{base:"{base}",lang:"{lang}",t:{tjs}}}</script>
<script src="{base}assets/data.{lang}.js?v={VERSION}"></script>
<script src="{base}assets/site.js?v={VERSION}"></script>
{slides_js}<script src="{base}assets/labs.js?v={VERSION}"></script>
<script src="{base}assets/progress.js?v={VERSION}"></script>
</body>
</html>
"""

# ------------------------------------------------------------------ topic page
def topic_order():
    seq = []
    for num, name, _, _, topics in PARTS:
        for slug, t in topics: seq.append((slug, t, num, name))
    return seq

def render_sections(secs, numbered=True):
    out, toc, n = [], [], 0
    for s in secs:
        c0 = s.get("class", "")
        if s.get("data-kind") in ("practice", "quiz") or "no-print" in c0 or "why-blk" in c0:
            c0 = (c0 + " deep").strip()          # hidden in Quick revision
        s = dict(s, **{"class": c0})
        s["body"] = re.sub(r"<p>(?!\s*<(?:b|strong)>)", '<p class="ex">', s["body"])  # explanation paragraphs
        cls = "blk reveal" + (" " + c0 if c0 else "")
        title = s.get("data-title", "")
        n += 1
        num = f'<span class="mono">{n:02d}</span>' if numbered else ""
        extra = '<span class="score"></span>' if "quiz" in s.get("data-kind", "") else ""
        if s.get("data-kind") == "practice":
            extra = (f'<span class="toolbar" style="margin:0 0 0 auto"><button class="chip" type="button" data-open-all="1">Show all answers</button>'
                     f'<button class="chip" type="button" data-open-all="0">Hide all</button></span>')
        out.append(f'<section class="{cls}" id="{s["id"]}"><div class="sh">{num}<h2>{title}</h2>{extra}</div>{s["body"]}</section>')
        toc.append((s["id"], strip(title), "deep" in s.get("class", "")))
    return "".join(out), toc

def toc_html(lang, toc):
    a = "".join(f'<a href="#{i}"{" class=deep" if d else ""}>{html.escape(t)}</a>' for i, t, d in toc)
    return f'<aside class="toc" id="toc" aria-label="{STRINGS[lang]["onPage"]}"><button type="button" class="mini-btn rc-btn" id="rcMini" data-lbl="Contents" aria-label="Shrink side panel"><span aria-hidden="true">›</span></button><div class="mono" style="margin-bottom:10px">{STRINGS[lang]["onPage"]}</div>{a}</aside>'

def _pages(slides):
    d = {}
    for c in slides["chapters"]:
        for sl in c["slides"]: d.setdefault(sl["p"], []).append(f'c{c["id"]}-{sl["n"]:02d}')
    return d

def load_slides(lang):
    p = SRC / "data" / lang / "slides.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None

def rail_html(lang, slug, secs, slides, base):
    """The lecture-slide rail for one topic page. Every slide points at a section of the page, checked at build time."""
    if not slides: return ""
    ids = {html.unescape(strip(a.get("data-title", ""))): a["id"] for a in secs}
    note = slides.get("notes", {}).get(slug)
    mine = [(c, sl) for c in slides["chapters"] for sl in c["slides"] if sl["p"] == slug]
    if not mine and not note: return ""
    if not mine:
        return f'<aside class="rail" id="rail" aria-label="Lecture slides"><div class="rail-h"><b>Lecture slides</b></div><p class="rail-note">{html.escape(note)}</p></aside>'
    out = [f'<aside class="rail" id="rail" aria-label="Lecture slides" data-page="{slug}"><div class="rail-h"><b>Lecture slides</b><span class="mono" id="railCount"></span></div><div class="rail-bar"><i id="railBar"></i></div>']
    cur = None
    for c, sl in mine:
        if sl["s"] not in ids: raise SystemExit(f'slides.json: page {slug} has no section "{sl["s"]}" (slide {c["id"]}/{sl["n"]})')
        if c["id"] != cur:
            if cur is not None: out.append("</div>")
            cur = c["id"]; out.append(f'<div class="rail-g"><div class="mono rail-t">Chapter {c["id"]} · {html.escape(c["title"])}</div>')
        sid, t = f'c{c["id"]}-{sl["n"]:02d}', html.escape(sl["t"])
        out.append(f'<div class="sl" data-id="{sid}" data-sec="{ids[sl["s"]]}" data-t="{t}" data-ch="{c["id"]}" data-n="{sl["n"]}">'
                   f'<button type="button" class="chk" aria-pressed="false" aria-label="Mark slide {sl["n"]} as covered"></button>'
                   f'<button type="button" class="zoom" aria-label="Open slide {sl["n"]}"><img loading="lazy" src="{base}assets/slides/{sl["img"]}" alt="Lecture slide {sl["n"]}: {t}" width="840" height="472"></button>'
                   f'<a class="lbl" href="#{ids[sl["s"]]}"><b>{sl["n"]:02d}</b> {t}</a></div>')
    out.append('</div><div class="rail-f"><span class="mono" id="railAll"></span><button type="button" class="chip" id="railReset">Reset</button></div></aside>')
    return "".join(out)

def rightcol(lang, toc, rail):
    if not rail: return toc
    tabs = '<div class="rc-tabs" role="group" aria-label="Side panel"><button type="button" data-t="rail" aria-pressed="true">Slides</button><button type="button" data-t="toc" aria-pressed="false">On this page</button></div>'
    return f'<div class="rightcol" data-tab="rail"><button type="button" class="rc-close" id="rcClose">✕ Close slides</button><button type="button" class="mini-btn rc-btn" id="rcMini" data-lbl="Slides" aria-label="Shrink side panel"><span aria-hidden="true">›</span></button>{tabs}{rail}{toc}</div><div class="rc-scrim" id="rcScrim"></div><button type="button" class="rail-fab" id="railFab" aria-expanded="false"><b id="railFabT">Slides</b> <span id="railFabN"></span></button>'

def build_lang(lang):
    S, L = STRINGS[lang], LANGS[lang]
    out = OUT / L["prefix"]; out.mkdir(parents=True, exist_ok=True)
    base = "../" * L["prefix"].count("/")
    data = SRC / "data" / lang
    gloss = json.loads((data / "glossary.json").read_text(encoding="utf-8"))
    cards = json.loads((data / "cards.json").read_text(encoding="utf-8"))
    terms = term_regexes(gloss)
    seq = topic_order()
    index, quiz_bank = [], []
    slides = load_slides(lang)

    for i, (slug, ttl, pnum, pname) in enumerate(seq):
        meta, secs = read_topic(lang, slug)
        used = set(meta.get("nolink", []))
        for s in secs:
            s["body"] = autolink(s["body"], terms, used)
            for qm in re.finditer(r"""data-quiz='(.*?)'""", s["body"], re.S):
                for q in json.loads(html.unescape(qm.group(1))):
                    quiz_bank.append({**q, "p": f"{S['part']} {pnum} · {pname}", "u": f"{slug}.html", "tt": ttl})
        body, toc = render_sections(secs)
        lede = autolink(meta.get("lede", ""), terms, used)
        lvl = int(meta.get("level", 1))
        dots = "".join(f'<i class="{"f" if k < lvl else ""}"></i>' for k in range(3))
        ghost = f'<div class="ghost" aria-hidden="true">{html.escape(meta["ghost"])}</div>' if meta.get("ghost") else ""
        hero = (f'<div class="hero">{ghost}<div class="crumb"><span class="mono">{S["part"]} {pnum}</span><span class="mono">{pname}</span></div>'
                f'<h1>{ttl}</h1><p class="lede">{lede}</p>'
                f'<div class="meta"><span class="mono">≈ {meta.get("read", 5)} {S["read"]}</span>'
                f'<span class="mono dots" aria-label="Difficulty {lvl} of 3">{dots} {S["difficulty"]}</span>'
                + (f'<span class="mono">{meta["source"]}</span>' if meta.get("source") else "") +
                f'</div><div class="layers" role="group" aria-label="{S["depth"]}"><button type="button" id="lvQuick" aria-pressed="false">{S["quick"]}</button>'
                f'<button type="button" id="lvFull" aria-pressed="true">{S["full"]}</button></div></div>')
        prev = seq[i - 1] if i else None
        nxt = seq[i + 1] if i + 1 < len(seq) else None
        pager = '<nav class="pager" aria-label="Previous and next topic">'
        if prev: pager += f'<a href="{base}{prev[0]}.html"><span class="mono">← {S["prev"]}</span><b>{prev[1]}</b></a>'
        if nxt: pager += f'<a class="nx" href="{base}{nxt[0]}.html"><span class="mono">{S["next"]} →</span><b>{nxt[1]}</b></a>'
        pager += "</nav>"
        page = shell(lang, base=base, title=f"{ttl} · {SITE['title']}", desc=strip(meta.get("lede", ""))[:160],
                     active=slug, main=hero + body + pager, toc=rightcol(lang, toc_html(lang, toc), rail_html(lang, slug, secs, slides, base)))
        (out / f"{slug}.html").write_text(page, encoding="utf-8")
        index.append({"t": ttl, "d": strip(meta.get("lede", "")), "u": f"{slug}.html", "k": "topic"})
        for sid, st, _ in toc:
            if st.lower() in ("why it matters", "check yourself", "practice", "sources", "common mistakes"): continue
            index.append({"t": st, "d": ttl, "u": f"{slug}.html#{sid}", "k": "section"})

    # ---- glossary page
    groups = {}
    for g in sorted(gloss, key=lambda g: g["term"].lower()):
        groups.setdefault(g["term"][0].upper(), []).append(g)
    gl = [f'<div class="hero"><div class="crumb"><span class="mono">{S["glossary"]}</span></div><h1>Glossary</h1>'
          f'<p class="lede">Every term and abbreviation in the guide, in plain words. {len(gloss)} entries.</p></div>'
          f'<input class="gl-filter" id="glf" type="search" placeholder="Filter terms…" aria-label="Filter the glossary">'
          f'<nav class="gl-letters" aria-label="Letters">' + "".join(f'<a href="#gl-{k}">{k}</a>' for k in groups) + '</nav><div class="gl">']
    for k, items in groups.items():
        gl.append(f'<div class="gl-group" id="gl-{k}"><h3>{k}</h3><dl>')
        for g in items:
            link = f' <a href="{base}{g["u"]}">→ {html.escape(g.get("ut", "topic"))}</a>' if g.get("u") else ""
            full = f'<small>{html.escape(g["full"])}</small>' if g.get("full") else ""
            gl.append(f'<div class="ent" id="{g["id"]}"><dt>{html.escape(g["term"])}{full}</dt><dd>{html.escape(g["def"])}{link}</dd></div>')
        gl.append("</dl></div>")
    gl.append("</div>")
    gl.append("""<script>{const f=document.getElementById('glf');f.addEventListener('input',()=>{const v=f.value.toLowerCase().trim();document.querySelectorAll('.gl .ent').forEach(e=>{e.style.display=!v||e.textContent.toLowerCase().includes(v)?'':'none'});document.querySelectorAll('.gl-group').forEach(g=>{g.style.display=[...g.querySelectorAll('.ent')].some(e=>e.style.display!=='none')?'':'none'})})}</script>""")
    (out / "glossary.html").write_text(shell(lang, base=base, title=f"Glossary · {SITE['title']}", desc=SITE["glossary_desc"], active="glossary", main="".join(gl)), encoding="utf-8")
    for g in gloss:
        index.append({"t": g["term"], "d": (g.get("full", "") + " · " if g.get("full") else "") + g["def"], "u": f"glossary.html#{g['id']}", "k": "term"})

    # ---- shared pages from content/_*.html
    for slug, key in PAGES:
        if slug == "glossary": continue
        p = SRC / "content" / lang / f"_{slug}.html"
        raw = p.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--meta\s*(\{.*?\})\s*-->", raw, re.S)
        meta = json.loads(m.group(1)) if m else {}
        body = raw[m.end():] if m else raw
        if "{{PRACTICE}}" in body: body = body.replace("{{PRACTICE}}", practice_html(base))
        body = body.replace("{{BASE}}", base).replace("{{CREDIT}}", credit(lang)).replace("{{BOOK}}", base + (SITE.get("book_file") or "")).replace("{{SHEET}}", base + (SITE.get("sheet_file") or ""))
        if "{{PARTS}}" in body: body = body.replace("{{PARTS}}", parts_html(base))
        if "{{STATS}}" in body:
            nq = len(re.findall(r'class="qn"', practice_html(base)))
            body = body.replace("{{STATS}}", f'<div class="stat-row"><div><b>{len(seq)}</b><span>topics</span></div><div><b>{len(gloss)}</b><span>glossary terms</span></div><div><b>{nq}</b><span>worked problems</span></div><div><b>{len(cards)}</b><span>flashcards</span></div></div>')
        toc = ""
        if "<section" in body:
            secs = []
            for sm in re.finditer(r"<section\b([^>]*)>(.*?)</section>", body, re.S):
                a = attrs(sm.group(1)); a["body"] = sm.group(2); a["id"] = a.get("id") or slugify(a.get("data-title", "s")); secs.append(a)
            head = body[:body.index("<section")]
            rendered, t = render_sections(secs, numbered=meta.get("numbered", False))
            body = head + rendered
            if meta.get("toc"): toc = toc_html(lang, t)
        title = meta.get("title", S.get(key, key))
        (out / f"{slug}.html").write_text(shell(lang, base=base, title=(SITE["title"] if slug == "index" else f"{title} · {SITE['title']}"),
              desc=meta.get("desc", SITE["title"]), active=slug, main=body, toc=toc, wide=meta.get("wide", False)), encoding="utf-8")
        if slug != "index": index.append({"t": title, "d": meta.get("desc", ""), "u": f"{slug}.html", "k": "page"})

    # ---- data file
    gjs = {g["id"]: {"t": g["term"] + (f" · {g['full']}" if g.get("full") else ""), "d": g["def"], "u": f"glossary.html#{g['id']}"} for g in gloss}
    (OUT / "assets").mkdir(exist_ok=True)
    (OUT / "assets" / f"data.{lang}.js").write_text(
        "window.MG_GLOSS=" + json.dumps(gjs, ensure_ascii=False) + ";\n"
        "window.MG_INDEX=" + json.dumps(index, ensure_ascii=False) + ";\n"
        "window.MG_CARDS=" + json.dumps(cards, ensure_ascii=False) + ";\n"
        "window.MG_QUIZ=" + json.dumps(quiz_bank, ensure_ascii=False) + ";\n"
        + ("window.MG_SLIDES=" + json.dumps({"ids": [f'c{c["id"]}-{sl["n"]:02d}' for c in slides["chapters"] for sl in c["slides"]], "ch": {str(c["id"]): [f'c{c["id"]}-{sl["n"]:02d}' for sl in c["slides"]] for c in slides["chapters"]},
                                              "meta": {f'c{c["id"]}-{sl["n"]:02d}': [c["id"], sl["n"], sl["t"], sl["p"], sl["s"]] for c in slides["chapters"] for sl in c["slides"]}, "pages": _pages(slides)}, ensure_ascii=False) + ";\n" if slides else ""), encoding="utf-8")
    return len(seq), len(gloss), len(quiz_bank)

def practice_html(base):
    """Collect every worked problem (<div class="q">) from the topic pages, grouped by part and topic."""
    out = []
    for num, name, _, _, topics in PARTS:
        blocks = []
        for slug, t in topics:
            _, secs = read_topic("en", slug)
            qs = [m.group(0) for sc in secs if sc.get("data-kind") == "practice"
                  for m in re.finditer(r'<div class="q">.*?</details>\s*</div>', sc["body"], re.S)]
            if qs: blocks.append(f'<h3><a href="{base}{slug}.html">{t}</a></h3>' + "".join(qs))
        if blocks: out.append(f'<section data-title="{name}" data-kind="practice"><p class="mono">Part {num}</p>' + "".join(blocks) + "</section>")
    return "".join(out)

def parts_html(base):
    h = ['<div class="parts">']
    for num, name, desc, glyph, topics in PARTS:
        h.append(f'<div class="pcard reveal"><div><span class="pn">PART {num}</span><h3>{name}</h3><p>{desc}</p></div><ol>')
        for slug, t in topics:
            meta, _ = read_topic("en", slug)
            h.append(f'<li><a href="{base}{slug}.html">{t}<span>{meta.get("read", 5)} min</span></a></li>')
        h.append(f'</ol><div class="pg" aria-hidden="true">{num}</div></div>')
    h.append("</div>")
    return "".join(h)

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    shutil.copytree(SRC / "assets", OUT / "assets", dirs_exist_ok=True)
    for lang in LANGS:
        print(lang, build_lang(lang))
    (OUT / ".nojekyll").write_text("")
    # clean typesetting: Unicode super/subscripts -> <sup>/<sub>, tidy MathML
    for f in list(OUT.glob("*.html")) + list(OUT.glob("*/*.html")):
        if f.parent.name in ("source", "assets"): continue
        doc = f.read_text(encoding="utf-8")
        f.write_text(typeset.page(typeset.mathml(doc)), encoding="utf-8")
