"""Turn the verbatim crawl dump (site-content.md) into structured JSON the site renders.

Text is copied as-is; only crawler annotations, images, share widgets, sidebars and
CTA button labels are dropped. Run: python -I content-source/extract.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(sys.argv[0]).resolve().parent
SRC = ROOT / "site-content.md"
OUT = ROOT.parent / "src" / "content" / "generated"
OUT.mkdir(parents=True, exist_ok=True)

text = SRC.read_text(encoding="utf8")
pages = {}
for chunk in re.split(r"\n## PAGE: `", text)[1:]:
    path = chunk.split("`", 1)[0]
    meta = {}
    for m in re.finditer(r"^- (<title>|Meta description|og:image alt|og:image|Published \(meta\)|Modified \(meta\)|Excerpt \(as shown on /blog/ listing\)): (.*)$", chunk, re.M):
        meta[m.group(1)] = m.group(2).strip()
    body = chunk.split("### Body content (verbatim, reading order)", 1)[1]
    body = body.split("\n---", 1)[0]
    pages[path] = {"meta": meta, "lines": [l.rstrip() for l in body.strip().splitlines() if l.strip()]}

LINK_ONLY = re.compile(r"^\[(link|Get Started|Learn More|Read More|KNOW MORE ABOUT NAME|Let’s Surf.*?)\]\(.*\)$")
SKIP = {"Get Started", "Share Post :", "Digital Marketing", "- Digital Marketing", "- Single Post"}


def strip_md_link(s):
    return re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)


def is_heading_like(line, nxt):
    if line.startswith(("- ", "**[")):
        return False
    if len(line) > 90 or re.search(r"[.!?,;:…]$", line):
        return False
    return True


def blocks_from(lines):
    out = []
    for i, line in enumerate(lines):
        if line.startswith("[IMG:") or line.startswith("[IFRAME") or line.startswith("[FORM") or LINK_ONLY.match(line) or line in SKIP:
            continue
        nxt = lines[i + 1] if i + 1 < len(lines) else ""
        m = re.match(r"^\*\*\[H(\d)\]\*\* (.*)$", line)
        if m:
            out.append({"t": "h2" if m.group(1) in "12" else "h3", "x": strip_md_link(m.group(2))})
        elif line.startswith("- "):
            out.append({"t": "li", "x": strip_md_link(line[2:])})
        elif is_heading_like(line, nxt):
            out.append({"t": "h2", "x": line})
        else:
            out.append({"t": "p", "x": strip_md_link(line)})
    # Sub-headings in many posts are list items (an <ol> of section titles). A list item
    # is a heading when it is a standalone item: the line before it is a paragraph that
    # does not introduce a list (no trailing colon) and the next block is a paragraph.
    for i, b in enumerate(out):
        if b["t"] != "li" or not is_heading_like(b["x"], ""):
            continue
        prev = out[i - 1] if i else None
        nxt = out[i + 1] if i + 1 < len(out) else None
        prev_ok = prev is None or prev["t"] in ("h2", "h3") or (prev["t"] == "p" and not prev["x"].endswith(":"))
        if prev_ok and nxt and nxt["t"] == "p":
            b["t"] = "h2"
    # The OTT-vs-TV comparison is a two-column table on the live site; the crawl
    # flattened it into short lines. Rebuild it as a table block.
    for i, b in enumerate(out):
        if b["t"] == "p" and b["x"].startswith("OTT Advertising vs Television Advertising"):
            cells = [c["x"] for c in out[i + 1 : i + 11]]
            out[i] = {"t": "h2", "x": b["x"]}
            out[i + 1 : i + 11] = [{"t": "table", "rows": [cells[k : k + 2] for k in range(0, 10, 2)]}]
            break
    return out


def clean_title(t):
    return re.sub(r"\s*-\s*Orcaweb Digital$", "", t).strip()


# ---------------- services ----------------
services = []
for path, pg in pages.items():
    if not path.startswith("/services/") or path == "/services/":
        continue
    lines = pg["lines"]
    blocks = blocks_from(lines)
    # first h2 is the page title; the "- What You Get…" list item is a sub-heading label
    title = blocks[0]["x"] if blocks and blocks[0]["t"] == "h2" else clean_title(pg["meta"]["<title>"])
    rest = blocks[1:]
    norm = []
    for b in rest:
        if b["t"] == "li" and b["x"].startswith("What You Get"):
            norm.append({"t": "h3", "x": b["x"]})
        else:
            norm.append(b)
    # trailing CTA heading(s) belong to the closing banner, not the article
    closing = []
    while norm and norm[-1]["t"] in ("h2", "h3"):
        closing.insert(0, norm.pop()["x"])
    # a lead-in sentence before the closing heading (e.g. "If you’re ready…")
    lead = ""
    if norm and norm[-1]["t"] == "p" and norm[-1]["x"].startswith("If you"):
        lead = norm.pop()["x"]
    services.append({
        "slug": path.strip("/").split("/")[-1],
        "title": title,
        "metaTitle": pg["meta"].get("<title>", ""),
        "description": pg["meta"].get("Meta description", ""),
        "ogAlt": pg["meta"].get("og:image alt", ""),
        "published": pg["meta"].get("Published (meta)", ""),
        "modified": pg["meta"].get("Modified (meta)", ""),
        "body": norm,
        "ctaLead": lead,
        "ctaHeading": " ".join(closing),
    })

# ---------------- blog ----------------
listing = pages["/category/blog/"]["lines"] + pages["/category/blog/page/2/"]["lines"]
long_excerpts = {}
for i, l in enumerate(listing):
    m = re.match(r"^\*\*\[H2\]\*\* \[(.+?)\]\(https://orcawebdigital.com(/[^)]+)\)$", l)
    if m:
        for l2 in listing[i + 1 : i + 5]:
            if not l2.startswith("["):
                long_excerpts[m.group(2)] = l2
                break

short_excerpts = {}
bl = pages["/blog/"]["lines"]
for i, l in enumerate(bl):
    m = re.match(r"^\*\*\[H2\]\*\* \[(.+?)\]\(https://orcawebdigital.com(/[^)]+)\)$", l)
    if m and i + 1 < len(bl):
        short_excerpts[m.group(2)] = bl[i + 1]

order = [m.group(2) for l in bl for m in [re.match(r"^\*\*\[H2\]\*\* \[(.+?)\]\(https://orcawebdigital.com(/[^)]+)\)$", l)] if m]

posts = []
for path in order:
    pg = pages[path]
    lines = pg["lines"]
    title = ""
    start = 0
    for i, l in enumerate(lines):
        if l.startswith("**[H2]** ") and not title:
            title = l[9:]
        if l == "Share Post :":
            start = i + 1
            break
    end = next((i for i, l in enumerate(lines) if l.startswith("**[H3]** Most Popular Post")), len(lines))
    posts.append({
        "slug": path.strip("/"),
        "title": title or clean_title(pg["meta"]["<title>"]),
        "metaTitle": pg["meta"].get("<title>", ""),
        "description": pg["meta"].get("Meta description", ""),
        "published": pg["meta"].get("Published (meta)", ""),
        "excerpt": short_excerpts.get(path, ""),
        "summary": long_excerpts.get(path, ""),
        "category": "Blog",
        "body": blocks_from(lines[start:end]),
    })

# ---------------- privacy ----------------
priv = pages["/privacy-policy/"]
priv["lines"] = [l for l in priv["lines"] if "Lorem ipsum" not in l and not l.startswith(("- What WE", "[Get Started", "**[H2]** let our"))]
privacy = {"metaTitle": priv["meta"].get("<title>", ""), "description": priv["meta"].get("Meta description", ""), "lines": priv["lines"]}

(OUT / "services.json").write_text(json.dumps(services, ensure_ascii=False, indent=1), encoding="utf8")
(OUT / "posts.json").write_text(json.dumps(posts, ensure_ascii=False, indent=1), encoding="utf8")
(OUT / "privacy.json").write_text(json.dumps(privacy, ensure_ascii=False, indent=1), encoding="utf8")
print(len(services), "services;", len(posts), "posts")
for s in services:
    print("S", s["slug"], "|", s["title"], "| blocks", len(s["body"]), "| cta:", s["ctaHeading"][:60])
for p in posts:
    print("P", p["slug"][:50], "|", p["published"][:10], "| blocks", len(p["body"]), "| h2:", sum(b["t"] == "h2" for b in p["body"]))
