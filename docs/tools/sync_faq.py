#!/usr/bin/env python3
"""Make each page's FAQPage structured data repeat the answers people see.

Edit the visible <details> answers, then run from the site root:
    python3 docs/tools/sync_faq.py          # rewrite pages that differ
    python3 docs/tools/sync_faq.py --check  # report only, exit 1 if any differ
"""
import glob, html, json, re, sys

CHECK = "--check" in sys.argv


def text(fragment):
    fragment = re.sub(r"<svg.*?</svg>", "", fragment, flags=re.S)
    fragment = re.sub(r"</(p|li|div)>|<br ?/?>", " ", fragment)
    out = html.unescape(re.sub(r"<[^>]+>", "", fragment)).replace("\xa0", " ")
    return " ".join(out.split())


def visible(body):
    pairs = []
    for block in re.findall(r"<details[^>]*>(.*?)</details>", body, re.S):
        m = re.match(r"\s*<summary[^>]*>(.*?)</summary>(.*)", block, re.S)
        if m:
            pairs.append((text(m[1]), text(m[2])))
    return pairs


def array_end(s, i):
    """Index just past the ] that closes the [ at s[i], ignoring brackets in strings."""
    depth, quoted, k = 0, False, i
    while k < len(s):
        c = s[k]
        if quoted:
            if c == "\\":
                k += 1
            elif c == '"':
                quoted = False
        elif c == '"':
            quoted = True
        elif c == "[":
            depth += 1
        elif c == "]":
            depth -= 1
            if not depth:
                return k + 1
        k += 1
    raise ValueError("unclosed array")


changed = 0
for path in sorted(glob.glob("**/index.html", recursive=True)):
    s = open(path, encoding="utf-8").read()
    at = re.search(r'"@type":\s*"FAQPage"', s)
    pairs = visible(s[s.find("<body"):])
    if not at:
        if pairs:
            print("no FAQ markup:", path, len(pairs))
        continue
    m = re.compile(r'"mainEntity":\s*\[').search(s, at.end())
    start, end = m.end() - 1, array_end(s, m.end() - 1)
    old = [(q["name"], q["acceptedAnswer"]["text"]) for q in json.loads(s[start:end])]
    if not pairs:
        print("markup but no visible questions:", path)
        continue
    if old == pairs:
        continue
    gone = {q for q, _ in old} - {q for q, _ in pairs}
    new = {q for q, _ in pairs} - {q for q, _ in old}
    if gone or new:
        print(path, "| only in markup:", sorted(gone), "| only on page:", sorted(new))
    changed += 1
    if not CHECK:
        rows = ",\n".join(
            "    " + json.dumps({"@type": "Question", "name": q,
                                 "acceptedAnswer": {"@type": "Answer", "text": a}}, ensure_ascii=False)
            for q, a in pairs)
        # "</" would end the script element early.
        s = s[:start] + "[\n" + rows.replace("</", "<\\/") + "\n   ]" + s[end:]
        open(path, "w", encoding="utf-8").write(s)
print(("differ:" if CHECK else "rewritten:"), changed)
sys.exit(1 if CHECK and changed else 0)
