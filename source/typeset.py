"""Clean typesetting for generated pages.

Unicode superscript and subscript letters (n², xᵢ, n₀, aⁿ⁻¹) come from a different
font on every device and sit at odd sizes next to real <sup>/<sub>. This module
rewrites them, in page text only, as <sup>/<sub> so they all share one size.
It also turns a combining overline (π̄, Ḡ) into a styled overline.
Text inside <script>, <style>, <svg>, <math>, <title>, <textarea> and attributes
is left alone.
"""
import re

SUP = dict(zip("⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻ",
               "0123456789+−=()niabcdefghjklmoprstuvwxyz"))
SUB = dict(zip("₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ",
               "0123456789+−=()aeoxhklmnpstijruv"))
PRECOMPOSED = {"Ḡ": "G", "Ē": "E", "Ā": "A", "Ō": "O", "Ū": "U", "Ī": "I"}
SKIP = {"script", "style", "svg", "math", "title", "textarea"}

_sup = re.compile("[" + "".join(SUP) + "]+")
_sub = re.compile("[" + "".join(SUB) + "]+")
_bar = re.compile(r"(\S)̄")
_pre = re.compile("[" + "".join(PRECOMPOSED) + "]")


MARK = {"✓": ('ok', 'yes', 'M3.5 8.5l3 3 6-7'), "✔": ('ok', 'yes', 'M3.5 8.5l3 3 6-7'),
        "✗": ('no', 'no', 'M4.5 4.5l7 7M11.5 4.5l-7 7'), "✘": ('no', 'no', 'M4.5 4.5l7 7M11.5 4.5l-7 7')}
_mark = re.compile("[✓✔✗✘]")


def text(s):
    s = _mark.sub(lambda m: '<svg class="mk {0}" viewBox="0 0 16 16" role="img" aria-label="{1}"><path d="{2}"/></svg>'.format(*MARK[m.group(0)]), s)
    s = _pre.sub(lambda m: f'<span class="ol">{PRECOMPOSED[m.group(0)]}</span>', s)
    s = _bar.sub(lambda m: f'<span class="ol">{m.group(1)}</span>', s)
    s = _sup.sub(lambda m: "<sup>" + "".join(SUP[c] for c in m.group(0)) + "</sup>", s)
    s = _sub.sub(lambda m: "<sub>" + "".join(SUB[c] for c in m.group(0)) + "</sub>", s)
    return s


_tok = re.compile(r"(<!--.*?-->|<[^>]*>)", re.S)


def page(doc):
    out, skip = [], []
    for part in _tok.split(doc):
        if part.startswith("<"):
            m = re.match(r"<(/?)([a-zA-Z0-9]+)", part)
            if m:
                name = m.group(2).lower()
                if name in SKIP:
                    if m.group(1):
                        if skip and skip[-1] == name: skip.pop()
                    elif not part.endswith("/>"):
                        skip.append(name)
            out.append(part)
        else:
            out.append(part if skip else text(part))
    return "".join(out)


# ---------- MathML clean-up ----------
# Hand-written MathML puts brackets and |...| bars loose in one long row, so the
# browser stretches every bracket to the tallest thing in the row and spaces the
# bars like operators. Here each bracket pair and each |...| pair becomes its own
# <mrow>, brackets only stretch when they hold a fraction or a big operator, and
# formulas made of several equations (joined by a wide <mspace>) are split so they
# can wrap onto separate lines on small screens.
import xml.etree.ElementTree as ET

ROWS = {"math", "mrow", "mtd", "msqrt", "mstyle", "mpadded", "mphantom", "menclose"}
TALL = {"mfrac", "munderover", "munder", "mover", "mtable", "msubsup"}
PAIRS = {"(": ")", "[": "]", "{": "}"}


def _is_mo(e, *chars): return e.tag == "mo" and (e.text or "").strip() in chars
def _tall(es): return any(x.tag in TALL for e in es for x in e.iter())


def _mrow(kids):
    r = ET.Element("mrow"); r.extend(kids); return r


def _fix_row(kids):
    kids = [_fix(k) for k in kids]
    # 1. bracket pairs -> own mrow
    out, stack = [], []
    for k in kids:
        if k.tag == "mo" and (k.text or "").strip() in PAIRS:
            stack.append((len(out), (k.text or "").strip())); out.append(k); continue
        if k.tag == "mo" and stack and (k.text or "").strip() == PAIRS[stack[-1][1]]:
            i, _ = stack.pop(); inner = out[i + 1:]; op = out[i]
            if not _tall(inner):
                op.set("stretchy", "false"); k.set("stretchy", "false")
            g = _mrow([op] + _bars(inner, brace=(op.text.strip() == "{")) + [k])
            out = out[:i] + [g]; continue
        out.append(k)
    return _bars(out)


def _bars(kids, brace=False):
    idx = [i for i, k in enumerate(kids) if _is_mo(k, "|", "∣")]
    if not idx: return kids
    if brace or len(idx) % 2:            # set-builder bar: a separator
        for i in idx:
            b = kids[i]; b.text = "|"; b.set("stretchy", "false"); b.set("lspace", "0.35em"); b.set("rspace", "0.35em")
        return kids
    out, last = [], 0
    for a, b in zip(idx[::2], idx[1::2]):
        out += kids[last:a]; inner = kids[a + 1:b]
        L, R = kids[a], kids[b]
        for m, form in ((L, "prefix"), (R, "postfix")):
            m.set("fence", "true"); m.set("form", form); m.set("lspace", "0"); m.set("rspace", "0")
            if not _tall(inner): m.set("stretchy", "false")
        out.append(_mrow([L] + inner + [R])); last = b + 1
    return out + kids[last:]


def _fix(e):
    if e.tag in ROWS:
        kids = list(e)
        for k in kids: e.remove(k)
        if e.tag == "mtd" or e.tag == "math":
            e.extend(_fix_row(kids))
        else:
            e.extend(_fix_row(kids))
    else:
        for i, k in enumerate(list(e)):
            e.remove(k); e.insert(i, _fix(k))
    return e


def _split(m):
    """Split a block formula at wide top-level <mspace> into several formulas."""
    kids = list(m); parts, cur = [], []
    for k in kids:
        w = k.get("width", "") if k.tag == "mspace" else ""
        if w.endswith("em") and float(w[:-2] or 0) >= 1:
            parts.append(cur); cur = []
        else:
            cur.append(k)
    parts.append(cur)
    parts = [p for p in parts if p]
    if len(parts) < 2: return [m]
    out = []
    for p in parts:
        n = ET.Element("math", dict(m.attrib)); n.extend(p); out.append(n)
    return out


def _ser(e):
    return ET.tostring(e, encoding="unicode", short_empty_elements=True).replace(' xmlns="http://www.w3.org/1998/Math/MathML"', "")


def mathml(doc):
    def one(mt):
        src = mt.group(0).replace("&nbsp;", "&#160;")
        try:
            m = ET.fromstring(src)
        except ET.ParseError:
            return mt.group(0)
        m = _fix(m)
        ms = _split(m) if m.get("display") == "block" else [m]
        if len(ms) == 1: return _ser(ms[0])
        return '<span class="fm-row">' + "".join(_ser(x) for x in ms) + "</span>"
    return re.sub(r"<math\b.*?</math>", one, doc, flags=re.S)
