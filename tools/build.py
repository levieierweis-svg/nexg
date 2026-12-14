#!/usr/bin/env python3
"""NEXG build helper.

Run from the project folder:   python3 tools/build.py

It does three things:
  1. Writes shopify/products.csv from products/*.json, ready to import in
     Shopify admin → Products → Import.
  2. Packs the theme into NEXG-Shopify.zip, ready to upload.
  3. Rebuilds the static preview pages (*.html in the project root) from the
     theme's Liquid files, so you can open index.html in a browser and see the
     site without Shopify.

The Shopify theme itself (layout/, sections/, snippets/, templates/, assets/,
config/) is the real website. The .html files are only previews.
"""
import csv
import glob
import html
import json
import os
import re
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

DEFAULT_SHIPPING = "8–10 business day tracked shipping."
SITE_DESC = ("Downpipes, intakes, charge pipes and cooling. "
             "Fitment checked before every order ships, with tracked delivery.")

# view name -> (section file, page title)
PAGES = {
    "index": ("storefront", "Performance car parts"),
    "catalogue": ("catalogue", "Products"),
    "enquiries": ("enquiries", "Enquiries"),
    "fitment": ("enquiries", "Enquiries"),
    "shipping": ("info-shipping", "Shipping policy"),
    "returns": ("info-returns", "Returns & warranty"),
    "fitment-policy": ("info-fitment-policy", "Fitment disclaimer"),
    "terms": ("info-terms", "Terms of sale"),
    "privacy": ("info-privacy", "Privacy"),
    "account": ("account", "Account"),
    "404": ("info-404", "Page not found"),
}
PAGE_DESC = {  # mirrors the meta_desc list in layout/theme.liquid
    "catalogue": "Every NEXG part in one list: downpipes, intakes, charge pipes, intercoolers, exhausts and cooling for BMW, VW, Audi and more.",
    "enquiries": "Ask about fitment, an order or a part we don’t list. We reply by email.",
    "fitment": "Ask about fitment, an order or a part we don’t list. We reply by email.",
    "shipping": "How NEXG orders ship: tracked delivery in 8–10 business days, and who pays import duties.",
    "returns": "The NEXG 1-year warranty against manufacturing defects, and how returns and replacements work.",
    "fitment-policy": "What each NEXG fitment listing covers and how we confirm your car’s details before an order ships.",
    "terms": "Terms of sale for orders placed with NEXG Performance.",
    "privacy": "What personal information NEXG Performance collects and how it is used.",
}
NOINDEX = {"404", "cart", "checkout", "account"}
ORBIT_PAGES = set()  # car viewer pages are switched off for now; snippets/*build-viewer.liquid are kept for later

# ---------------------------------------------------------------- liquid → static

def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


TAG = r"\{%-?\s*"
END = r"\s*-?%\}"
BLOCK_RE = re.compile(
    TAG + r"(if|unless|for|case)\b((?:(?!%\}).)*?)" + END
    + r"((?:(?!" + TAG + r"(?:if|unless|for|case)\b).)*?)"
    + TAG + r"end\1" + END,
    re.S,
)
BRANCH_RE = re.compile(TAG + r"(elsif|else|when)\b((?:(?!%\}).)*?)" + END, re.S)


def evaluate(cond, ctx):
    cond = cond.strip()
    m = re.fullmatch(r"([\w.]+)\s*(==|!=)\s*'([^']*)'", cond)
    if m and m.group(1) in ctx:
        equal = str(ctx[m.group(1)]) == m.group(3)
        return equal if m.group(2) == "==" else not equal
    if re.fullmatch(r"[\w.]+", cond) and cond in ctx:
        return bool(ctx[cond])
    return False  # unknown → false, so the {% else %} branch is the static default


def resolve_block(match, ctx):
    kind, cond, body = match.group(1), match.group(2), match.group(3)
    parts = BRANCH_RE.split(body)
    branches = [(cond, parts[0])]
    for i in range(1, len(parts), 3):
        branches.append((parts[i + 1] if parts[i] != "else" else None, parts[i + 2]))
    if kind == "for":
        return next((b for c, b in branches[1:] if c is None), "")
    for c, b in branches:
        if c is None:
            return b
        result = evaluate(c, ctx)
        if kind == "unless" and c is cond:
            result = not result if result is not None else False
        if result:
            return b
    return ""


def convert(src, ctx=None):
    """Turn a Liquid section/snippet into plain HTML for the static preview."""
    ctx = dict(ctx or {})
    s = src
    s = re.sub(TAG + r"schema" + END + r".*?" + TAG + r"endschema" + END, "", s, flags=re.S)
    s = re.sub(TAG + r"comment" + END + r".*?" + TAG + r"endcomment" + END, "", s, flags=re.S)
    s = re.sub(TAG + r"liquid\b.*?-?%\}", "", s, flags=re.S)
    s = re.sub(TAG + r"capture\b.*?" + TAG + r"endcapture" + END, "", s, flags=re.S)

    def render(m):
        name = m.group(1)
        args = dict(re.findall(r"(\w+):\s*'([^']*)'", m.group(2) or ""))
        args.update({k: True for k in re.findall(r"(\w+):\s*true", m.group(2) or "")})
        sub = dict(ctx, **args)
        text = read(f"snippets/{name}.liquid")
        for k, v in args.items():
            if isinstance(v, str):
                text = re.sub(r"\{\{-?\s*" + k + r"\s*-?\}\}", v, text)
        return convert(text, sub)

    s = re.sub(TAG + r"render\s+'([\w-]+)'((?:(?!%\}).)*?)" + END, render, s, flags=re.S)
    prev = None
    while prev != s:
        prev = s
        s = BLOCK_RE.sub(lambda m: resolve_block(m, ctx), s)
    s = re.sub(TAG + r"form\b(?:(?!%\}).)*?" + END,
               '<form class="contact-form" data-contact-preview>', s)
    s = re.sub(TAG + r"endform" + END, "</form>", s)
    s = re.sub(r"\{\{-?\s*'([^']+)'\s*\|\s*asset_url\s*-?\}\}", r"assets/\1", s)
    s = re.sub(r"\{\{-?\s*settings\.\w+\s*\|\s*default:\s*'((?:[^'\\]|\\.)*)'\s*-?\}\}",
               lambda m: m.group(1).replace("\\'", "'"), s)
    s = re.sub(r"\{\{\s*routes\.root_url\s*\}\}\?view=([\w-]+)&amp;", r"\1.html?", s)
    s = re.sub(r"\{\{\s*routes\.root_url\s*\}\}\?view=([\w-]+)", r"\1.html", s)
    s = re.sub(r"\{\{\s*routes\.root_url\s*\}\}", "index.html", s)
    s = re.sub(r"\{\{\s*routes\.cart_url\s*\}\}", "cart.html", s)
    s = re.sub(r"\{%.*?%\}", "", s, flags=re.S)
    leftovers = re.findall(r"\{\{.*?\}\}", s, flags=re.S)
    if leftovers:
        s = re.sub(r"\{\{.*?\}\}", "", s, flags=re.S)
    return static_links(s)


def static_links(s):
    s = re.sub(r"(['\"])/products/([\w-]+)\1", r"\1\2.html\1", s)
    s = re.sub(r"(['\"])/collections/([\w-]+)\1", r"\1collection-\2.html\1", s)
    s = re.sub(r"(['\"])/cart\1", r"\1cart.html\1", s)
    return s


def asset_version():
    """Changes whenever CSS/JS changes, so browsers never reuse a stale copy of the preview."""
    return str(int(max(os.path.getmtime(f) for f in glob.glob("assets/*.css") + glob.glob("assets/*.js"))))


def brand_logo(handle):
    brand = handle.split("-")[0].replace("vw", "volkswagen")
    if brand not in ("bmw", "volkswagen", "audi", "mercedes", "honda", "nissan", "ford", "toyota"):
        return ""
    return f'<img src="assets/brand-{brand}.svg" alt="" width="56" height="56">'


def shell(title, body, view="", desc="", head=""):
    v = asset_version()
    header = ('<header><a class="wordmark" href="index.html" aria-label="NEXG Performance home"><img src="assets/nexg-wordmark.svg" alt="" width="259" height="30"></a><nav aria-label="Main"><div class="nav-menu"><button type="button" class="nav-top" aria-expanded="false">Products</button><div class="nav-drop"><a class="nav-all" href="catalogue.html" aria-label="All products">All</a><a href="collection-downpipes.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path class="t" d="M27 19h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H27z"/><path d="M6 7h18"/><path d="M10 7v11c0 9 6.5 15 15 15h2M20 7v11c0 3 2 5 5 5h2"/><path d="M27 19h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H27z"/><path d="M40 24h4M40 32h4M44 21v14"/><path class="a" d="M9.6 14h10.8"/><path d="M31.5 19v18M35.5 19v18" opacity=".55"/></svg>Downpipes</a><a href="collection-intakes.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path class="t" d="M5 16.5 22 12v26L5 33.5z"/><path d="M5 16.5 22 12v26L5 33.5z"/><path d="M9.5 15.4v19.2M13.7 14.3v21.4M17.9 13.2v23.6" opacity=".55"/><path class="a" d="M22 11v28"/><path d="M22 17h9a11 11 0 0 1 11 11v11M22 33h8a2 2 0 0 1 2 2v4"/><path d="M29.5 39h15"/></svg>Intakes</a><a href="collection-charge-pipes.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path class="t" d="M5 38h13c10 0 17-7 17-17V8H24v13c0 3.6-2.4 6-6 6H5z"/><path d="M5 38h13c10 0 17-7 17-17V8M5 27h13c3.6 0 6-2.4 6-6V8"/><path d="M3 25v15M22 6h15"/><path class="a" d="M10 27v11M26.4 13h8.6"/><circle cx="29.5" cy="29.5" r="2.2"/></svg>Charge pipes</a><a href="collection-intercoolers.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path class="t" d="M12 12h24v24H12z"/><rect x="12" y="12" width="24" height="24" rx="1"/><path d="M12 18h24M12 24h24M12 30h24" opacity=".55"/><path d="M12 14H9a4 4 0 0 0-4 4v12a4 4 0 0 0 4 4h3M36 14h3a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-3"/><path d="M8.5 14V9h-5M39.5 14V9h5"/><path class="a" d="M3.5 6.500v5M44.5 6.500v5"/></svg>Intercoolers</a><a href="collection-exhausts.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path class="t" d="M17 13h10a11 11 0 0 1 0 22H17a11 11 0 0 1 0-22z"/><path d="M17 13h10a11 11 0 0 1 0 22H17a11 11 0 0 1 0-22z"/><path d="M2 24h4M14 20h16M14 24h16M14 28h16" opacity=".55"/><path d="M2 22v4"/><path d="M37 19.500h4M37.8 28.500H41"/><path class="a" d="M41 16.500h2.500a1.5 1.5 0 0 1 1.5 1.500v3a1.5 1.5 0 0 1-1.5 1.500H41zM41 25.500h2.500a1.5 1.5 0 0 1 1.5 1.500v3a1.5 1.5 0 0 1-1.5 1.500H41z"/></svg>Exhausts</a><a href="collection-cooling.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path class="t" d="M9 15h30v18H9z"/><rect x="7" y="9" width="34" height="6" rx="2"/><rect x="7" y="33" width="34" height="6" rx="2"/><path d="M9 15v18M39 15v18"/><path d="M15 15v18M21 15v18M27 15v18M33 15v18" opacity=".55"/><path d="M41 12h4M7 36H3"/><path class="a" d="M19 9V6h8v3"/></svg>Cooling</a><a href="collection-turbo-engine.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><circle class="t" cx="22" cy="26" r="13"/><circle cx="22" cy="26" r="13"/><path d="M22 13h20v9H34"/><path d="M22 22v-5M26 26h5M22 30v5M18 26h-5" opacity=".55"/><circle class="a" cx="22" cy="26" r="4"/></svg>Turbo and engine</a><a href="collection-accessories.html"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path class="t" d="M30 6a10 10 0 0 0-9.3 13.7L6 34.5 13.5 42l14.8-14.7A10 10 0 0 0 41.6 15l-6.6 6.5-5-5L36.500 9.900A10 10 0 0 0 30 6z"/><path d="M30 6a10 10 0 0 0-9.3 13.7L6 34.5 13.5 42l14.8-14.7A10 10 0 0 0 41.6 15l-6.6 6.5-5-5L36.500 9.900A10 10 0 0 0 30 6z"/><path class="a" d="M9 37.5l3.5 3.5"/></svg>Accessories</a></div></div><div class="nav-menu"><button type="button" class="nav-top" aria-expanded="false">Brands</button><div class="nav-drop"><a href="collection-bmw.html"><img src="assets/brand-bmw.svg" alt="" width="20" height="20">BMW</a><a href="collection-volkswagen.html"><img src="assets/brand-volkswagen.svg" alt="" width="20" height="20">Volkswagen</a><a href="collection-audi.html"><img src="assets/brand-audi.svg" alt="" width="20" height="20">Audi</a><a href="collection-mercedes-amg.html"><img src="assets/brand-mercedes.svg" alt="" width="20" height="20">Mercedes-AMG</a><a href="collection-honda.html"><img src="assets/brand-honda.svg" alt="" width="20" height="20">Honda</a><a href="collection-nissan.html"><img src="assets/brand-nissan.svg" alt="" width="20" height="20">Nissan</a><a href="collection-ford.html"><img src="assets/brand-ford.svg" alt="" width="20" height="20">Ford</a><a href="collection-toyota.html"><img src="assets/brand-toyota.svg" alt="" width="20" height="20">Toyota</a></div></div></nav><div class="header-tools"><a class="tool-link" href="enquiries.html" aria-label="Contact"><svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7.5 8.5 6 8.5-6"/></svg></a><button type="button" class="search-open" aria-label="Search products"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button><div class="cart-menu"><a class="cart-link" data-preview href="cart.html" aria-label="Cart"><svg class="basket" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"><path class="basket-handle" d="M8.5 9.5 11 4M15.5 9.5 13 4"/><path class="basket-body" d="M3 9.5h18l-1.8 9.2a1.6 1.6 0 0 1-1.6 1.3H6.4a1.6 1.6 0 0 1-1.6-1.3z"/><path class="basket-slats" d="M9 13v4M12 13v4M15 13v4"/></svg><span class="cart-count" hidden>0</span></a></div><div class="tool-menu"><button type="button" class="tool-link account-open" aria-label="Account"><svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg></button><div class="tool-drop"><button type="button" class="account-row">Log in</button><div class="tool-links"><a href="account.html#orders">Orders</a><a href="account.html#saved">Saved</a><a href="account.html#car">My car</a><a href="account.html#addresses">Address book</a><a href="account.html#details">Details</a></div><div class="region-list" data-region-preview><button type="button" class="region-toggle" aria-expanded="false" aria-controls="region-options">Country / currency<span>AUD</span></button><div id="region-options" class="region-options" role="group" aria-label="Country and currency" hidden><button type="button" value="AU" data-currency="AUD" aria-pressed="true">Australia<span>AUD</span></button><button type="button" value="NZ" data-currency="NZD" aria-pressed="false">New Zealand<span>NZD</span></button><button type="button" value="US" data-currency="USD" aria-pressed="false">United States<span>USD</span></button><button type="button" value="CA" data-currency="CAD" aria-pressed="false">Canada<span>CAD</span></button><button type="button" value="GB" data-currency="GBP" aria-pressed="false">United Kingdom<span>GBP</span></button><button type="button" value="EU" data-currency="EUR" aria-pressed="false">Europe<span>EUR</span></button></div></div></div></div></div></header>')
    footer = "<footer>" + convert(read("snippets/site-footer.liquid")) + "</footer>"
    scripts = (f'<script defer src="assets/car-orbit.js?v={v}"></script>' if view in ORBIT_PAGES else "") + f'<script defer src="assets/store.js?v={v}"></script>'
    t = html.escape(title.replace(" | NEXG", ""))
    desc = desc or PAGE_DESC.get(view, SITE_DESC)
    poster = '<link rel="preload" href="assets/nexg-hero-poster.webp" as="image" fetchpriority="high">' if view == "index" else ""
    if view in NOINDEX:
        head += '<meta name="robots" content="noindex">'
    return (f'<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{t} | NEXG Performance</title><meta name="description" content="{html.escape(desc)}">'
            f'<meta property="og:type" content="website"><meta property="og:site_name" content="NEXG Performance"><meta property="og:title" content="{t} | NEXG Performance"><meta property="og:description" content="{html.escape(desc)}">{head}'
            f'<meta property="og:image" content="assets/social.jpg"><link rel="icon" type="image/svg+xml" href="assets/favicon.svg"><link rel="icon" type="image/png" href="assets/icon.png"><link rel="apple-touch-icon" href="assets/apple-touch-icon.png"><link rel="preload" href="assets/barlow-condensed.woff2" as="font" type="font/woff2" crossorigin>{poster}<link rel="stylesheet" href="assets/store.css?v={v}">'
            f'<!-- Static preview generated by tools/build.py. Edit the Liquid files, not this file. --></head>'
            f'<body><a class="skip" href="#main">Skip to content</a>{header}{body}\n{footer}{scripts}</body></html>\n')

# ---------------------------------------------------------------- products

def load_products():
    products = []
    for path in sorted(glob.glob("products/*.json")):
        if os.path.basename(path) == "collections.json":
            continue
        products.append(json.loads(read(path)))
    return products


def money(price):
    return f"A${float(price):,.2f}".replace(".00", "")


def platform_label(p):
    return p.get("platform", "")


def tag_values(p, prefix):
    return [t.split(":", 1)[1] for t in p["tags"] if t.startswith(prefix + ":")]


def thumb(src):
    """Small version of a photo (made by tools/thumbs.py) where one exists, else the photo itself."""
    small = "t-" + os.path.splitext(src)[0] + ".webp"
    return small if os.path.exists(os.path.join("assets", small)) else src


def product_card(p, page_title="", eager=False):
    badge = ' · <em class="badge-offroad">Off-road only</em>' if "offroad-only" in p["tags"] else ""
    plat = p.get("platform", "").replace(" · Off-road only", "")
    if page_title:  # don't repeat the page's own name under every card
        plat = plat.replace(page_title, "", 1).strip(" ·")
    plat = html.escape(plat)
    if not plat:
        badge = badge.replace(" · ", "", 1)
    srcset = ""
    if p.get("images"):
        first = p["images"][0][0]
        mid = "m-" + os.path.splitext(first)[0] + ".webp"
        if os.path.exists(os.path.join("assets", mid)):
            srcset = f' srcset="assets/{html.escape(mid)} 480w, assets/{html.escape(first)} 730w" sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 340px"'
    img = (f'<img class="photo" src="assets/{html.escape(p["images"][0][0])}"{srcset} alt="" width="800" height="600"{"" if eager else ' loading="lazy"'}>' if p.get("images")
           else '<img src="assets/photo-placeholder.svg" alt="" width="800" height="600" loading="lazy">')
    data = (f' data-brand="{html.escape("|".join(tag_values(p, "brand")))}" data-model="{html.escape("|".join(tag_values(p, "model")))}"'
            f' data-price="{float(p["price"]):g}"')
    mark = brand_logo((tag_values(p, "brand") or [""])[0].lower().replace("volkswagen", "vw")).replace('<img ', '<img class="card-brand" loading="lazy" ').replace('width="56" height="56"', 'width="26" height="26"')
    return (f'<a class="listing-card" data-type="{html.escape(p["type"])}"{data} href="{p["handle"]}.html">{mark}{img}'
            f'<div class="listing-heading"><h3>{html.escape(p["title"])}</h3><strong>{money(p["price"])}</strong></div>'
            f'<span>{plat}{badge}</span></a>')


FEATURED = ["b58-catted-downpipe", "b58-titanium-charge-pipe", "s58-front-mount-intakes", "mk7-65mm-intercooler"]
POPULAR_404 = ["b58-catted-downpipe", "mk8-r-carbon-intake", "audi-rs3-evo1-intercooler", "supra-a90-intake-kit"]  # mixed brands, never off-road-only
# GitHub Pages serves the root 404.html at whatever address was missed (e.g. /nexg/a/b/c), so its relative links need a base.
# On *.github.io the site lives under /<repo>/; elsewhere (local preview) it lives at /. Must run before any relative URL in <head>.
BASE_404 = ("<script>(function(){if(location.protocol==='file:')return;var m=/\\.github\\.io$/.test(location.hostname)&&location.pathname.match(/^\\/[^/]+\\//);"
            "var b=document.createElement('base');b.href=m?m[0]:'/';document.head.appendChild(b)})()</script>")
BRAND_ORDER = ["BMW", "Volkswagen", "Audi", "Mercedes-AMG", "Toyota", "Honda", "Ford", "Nissan"]
TYPE_ORDER = ["Downpipe", "Intake", "Charge pipe", "Intercooler", "Exhaust", "Turbo and engine", "Cooling"]


def shop_order(products):
    """Default listing order: homepage picks, then performance parts taking turns by brand
    (so the first rows show the range, not one brand), accessories last."""
    def rank(seq, v):
        return seq.index(v) if v in seq else len(seq)
    featured = sorted((p for p in products if p["handle"] in FEATURED), key=lambda p: rank(FEATURED, p["handle"]))
    rest = [p for p in products if p["handle"] not in FEATURED]
    def queues(items):
        by_brand = {}
        for p in items:
            by_brand.setdefault((tag_values(p, "brand") or [""])[0], []).append(p)
        for q in by_brand.values():
            q.sort(key=lambda p: ("offroad-only" in p["tags"], rank(TYPE_ORDER, p["type"]), p["title"]))
        return [by_brand[b] for b in sorted(by_brand, key=lambda b: rank(BRAND_ORDER, b))]
    def take_turns(items):
        qs, out = queues(items), []
        while any(qs):
            for q in qs:
                if q:
                    out.append(q.pop(0))
        return out
    perf = [p for p in rest if p["type"] in TYPE_ORDER]
    other = [p for p in rest if p["type"] not in TYPE_ORDER]
    return featured + take_turns(perf) + take_turns(other)


def parts_grid(products, page_title=""):
    """Toolbar plus product grid, shared by the Products page and every brand or category page."""
    products = shop_order(products)
    bar = read("snippets/products-bar.liquid")
    dots = "".join(f'<rect x="{x * 5 + 1.5}" y="{y * 5 + 1.5}" width="3" height="3" rx=".8"/>' for y in range(3) for x in range(3))
    bar = re.sub(r"\{% for y in.*?\{% endfor %\}\{% endfor %\}", dots, bar, flags=re.S)
    return (bar + '<h2 class="sr-only">All parts</h2><div class="listings" data-product-grid>' + "".join(product_card(p, page_title, i < 4) for i, p in enumerate(products)) + "</div>"
            '<p class="products-empty" hidden>No parts match. <a href="enquiries.html">Ask us to source it</a>.</p>')


def all_parts(products):
    """Products page. Stands in for snippets/all-parts.liquid."""
    return parts_grid(products)


def fits_line(p):
    brand = (tag_values(p, "brand") or [""])[0]
    models = ", ".join(tag_values(p, "model"))
    if not models:
        return ""
    logo = brand_logo(brand.lower().replace("volkswagen", "vw")).replace('width="56" height="56"', 'width="22" height="22"')
    # Links to the engine or brand page the part belongs to.
    plat = next((t.split(":", 1)[1] for t in p["tags"] if t.startswith("platform:")), "")
    href = f"collection-{plat}.html" if plat else "#fitment"
    return f'<a class="pdp-fits" href="{href}">{logo}<span>Fits <strong>{html.escape(brand)} {html.escape(models)}</strong></span></a>'


def related_parts(p, products):
    platform = next((t for t in p["tags"] if t.startswith("platform:")), None)
    same = [q for q in products if q["handle"] != p["handle"] and platform in q["tags"]]
    models = set(tag_values(p, "model"))
    same.sort(key=lambda q: 0 if models & set(tag_values(q, "model")) else 1)
    if not same:
        return ""
    return ('<section class="pdp-related products-page"><h2>Related parts</h2><div class="listings">'
            + "".join(product_card(q) for q in same[:4]) + "</div></section>")


def product_page(p, products=()):
    e = html.escape
    offroad = "offroad-only" in p["tags"]
    notice = ""
    if p.get("images"):
        slots = "".join(f'<figure><img src="assets/{e(src)}" alt="{e(alt)}" width="730" height="730" ' + ('fetchpriority="high"' if i == 0 else 'loading="lazy"') + '></figure>' for i, (src, alt) in enumerate(p["images"]))
    else:
        slots = "".join(convert(read("snippets/photo-slot.liquid").replace("{{ label }}", label)) for label in (p.get("photo_slots") or (
            "Main photo: full pipe, side view", "Close-up: flange and catalyst / pipe end",
            "Close-up: welds and sensor bungs", "Fitted to car, from underneath")))
    rows = []
    for line in p["fitment"]:
        cols = [c.strip() for c in line.split("|")] + ["", "", "", ""]
        rows.append(f'<tr><th scope="row">{e(cols[0])}</th><td data-label="Model">{e(cols[1])}</td><td data-label="Build years">{e(cols[2])}</td><td data-label="Notes">{e(cols[3])}</td></tr>')
    ack = ""
    specs = "".join(f"<dt>{e(l.split(':', 1)[0].strip())}</dt><dd>{e(l.split(':', 1)[1].strip())}</dd>" for l in p["specs"])
    notes = "".join(f"<li>{e(n)}</li>" for n in p["install_notes"])
    faq, open_ = "", False
    for line in p["faq"]:
        if line.startswith("Q:"):
            faq += ("</details>" if open_ else "") + f"<details><summary>{e(line[2:].strip())}</summary>"
            open_ = True
        elif line.startswith("A:"):
            faq += f"<p>{e(line[2:].strip())}</p>"
    faq += "</details>" if open_ else ""
    trust = convert(read("snippets/trust-strip.liquid"), {"compact": True}).replace('class="trust-strip"', 'class="trust-strip trust-compact"')
    gallery_mark = brand_logo((tag_values(p, "brand") or [""])[0].lower().replace("volkswagen", "vw")).replace('<img ', '<img class="card-brand" ').replace('width="56" height="56"', 'width="44" height="44"') if p.get("images") else ""
    recent_img = f'assets/{p["images"][0][0]}' if p.get("images") else ""
    thumb_img = f'assets/{thumb(p["images"][0][0])}' if p.get("images") else ""
    kind = (tag_values(p, "type") or [""])[0]
    crumb_type = f'<span aria-hidden="true">/</span><a href="collection-{TYPE_TITLES[kind][0]}.html">{e(TYPE_TITLES[kind][1])}</a>' if kind in TYPE_TITLES else ""
    body = f'''<main id="main" class="pdp" data-handle="{e(p["handle"])}" data-recent-title="{e(p["title"])}" data-recent-price="{money(p["price"])}" data-recent-image="{e(recent_img)}" data-thumb="{e(thumb_img)}">
<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="catalogue.html">Products</a>{crumb_type}</nav>
<div class="pdp-gallery">{slots}{gallery_mark}</div>
<div class="pdp-buy"><h1>{e(p["title"])}</h1><p class="pdp-sub">{e(p.get("subtitle", ""))}</p>{fits_line(p)}
<p class="price">{money(p["price"])}</p>{notice}
<form class="buy-form" data-cart-preview="On the live store this adds the part to your cart.">{ack}<button type="submit" name="add">Add to cart</button></form>
{trust}</div>
<div class="pdp-details">
<div class="pdp-row">
<section class="pdp-desc"><h2>Overview</h2>{static_links(p["description_html"])}</section>
<section class="pdp-specs"><h2>Specifications</h2><dl>{specs}</dl></section>
</div>
<div class="pdp-row">
<section class="pdp-fitment" id="fitment"><h2>Fitment</h2><div class="table-scroll"><table><thead><tr><th scope="col">Chassis</th><th scope="col">Model</th><th scope="col">Build years</th><th scope="col">Notes</th></tr></thead><tbody>{"".join(rows)}</tbody></table></div>
<p class="fit-note">{e(p.get("fitment_note", ""))}</p><p class="fit-note"><a href="fitment-policy.html">Fitment disclaimer</a></p></section>
<section class="pdp-install"><h2>Install notes</h2><ul>{notes}</ul></section>
</div>
<section class="pdp-faq"><h2>FAQ</h2>{faq}</section>
</div>{related_parts(p, products)}</main>'''
    ld = {"@context": "https://schema.org", "@type": "Product", "name": p["title"],
          "description": p.get("seo_description") or p.get("subtitle", ""), "sku": p.get("sku", ""),
          "brand": {"@type": "Brand", "name": p.get("vendor", "NEXG Performance")},
          "offers": {"@type": "Offer", "price": p["price"], "priceCurrency": "AUD", "availability": "https://schema.org/InStock"}}
    if p.get("images"):
        ld["image"] = ["assets/" + src for src, _ in p["images"]]
    # On the live store the same data comes from {{ product | structured_data }} in sections/product-main.liquid.
    head = '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + "</script>"
    return shell(p.get("seo_title") or p["title"], body, p["handle"], p.get("seo_description", ""), head)


def collection_page(c, products):
    items = [p for p in products if c["tag"] in p["tags"]]
    grid = parts_grid(items, c["title"]) if items else '<p>No parts listed here yet. <a href="enquiries.html?topic=request">Ask us to source one</a>.</p>'
    intro = f'<div class="collection-intro"><p>{html.escape(c["description"])}</p></div>' if c.get("description") else ""
    trust = convert(read("snippets/trust-strip.liquid"))
    body = (f'<main class="parts-directory products-page" id="main"><a href="catalogue.html">All products</a><h1>{html.escape(c["title"])}</h1>{intro}'
            f'{grid}{trust}</main>')
    return shell(c["title"], body, desc=c.get("seo_description") or c.get("description", ""))


TYPE_TITLES = {c["tag"][5:]: (c["handle"], c["title"]) for group in json.loads(read("products/collections.json")).values() for c in group if c.get("tag", "").startswith("type:")}


def cart_page(products):
    by = {p["handle"]: p for p in products}
    picks = "".join(product_card(by[h]) for h in FEATURED if h in by and "offroad-only" not in by[h]["tags"])
    body = ('<main id="main" class="cart-page"><h1>Cart <small class="cart-size" data-cart-size></small></h1>'
            '<div class="cart-layout" data-cart hidden><ul class="cart-items"></ul>'
            '<aside class="cart-summary"><dl class="cart-rows"><div><dt>Subtotal</dt><dd data-cart-total></dd></div>'
            '<div><dt>Delivery</dt><dd>Tracked, 8–10 business days</dd></div></dl>'
            '<p class="cart-small">Shipping calculated at checkout.</p>'
            '<a class="primary" href="checkout.html">Checkout</a><a class="cart-back" href="catalogue.html">Keep shopping</a></aside></div>'
            '<div class="cart-empty" data-cart-empty><p>Your cart is empty.</p><a class="primary" href="catalogue.html">Browse parts</a></div>'
            f'<div class="cart-picks products-page" data-cart-picks data-featured="{",".join(FEATURED)}"><h2>Suggested parts</h2><div class="listings">{picks}</div></div>'
            '</main>')
    return shell("Cart", body, "cart")


def checkout_page():
    fields = re.sub(r' value="\{\{[^"]*\}\}"', "", read("snippets/fitment-fields.liquid"))
    body = ('<main id="main" class="cart-page"><h1>Checkout</h1><div class="checkout-layout">'
            '<form class="cart-form" data-cart-preview="Details look complete. On the live store this goes to secure payment.">' + convert(fields) +
            '<div class="cart-actions"><button type="submit" name="checkout">Continue to payment</button><a class="primary secondary" href="cart.html">Back to cart</a></div></form>'
            '<aside class="cart-summary checkout-summary" data-checkout-summary hidden><h2>Your order</h2><ul class="checkout-items"></ul>'
            '<dl class="cart-rows"><div><dt>Subtotal</dt><dd data-checkout-total></dd></div>'
            '<div><dt>Delivery</dt><dd>Tracked, 8–10 business days</dd></div></dl>'
            '<p class="cart-small">Shipping calculated at payment.</p></aside></div></main>')
    return shell("Checkout", body, "checkout")

# ---------------------------------------------------------------- CSV

CSV_HEADER = [
    "Handle", "Title", "Body (HTML)", "Vendor", "Type", "Tags", "Published", "Status",
    "Option1 Name", "Option1 Value", "Variant SKU", "Variant Grams", "Variant Inventory Tracker",
    "Variant Inventory Policy", "Variant Fulfillment Service", "Variant Price", "Variant Requires Shipping",
    "Variant Taxable", "Image Src", "SEO Title", "SEO Description",
    "Platform (product.metafields.nexg.platform)",
    "Subtitle (product.metafields.nexg.subtitle)",
    "Specs (product.metafields.nexg.specs)",
    "Fitment (product.metafields.nexg.fitment)",
    "Fitment note (product.metafields.nexg.fitment_note)",
    "Install notes (product.metafields.nexg.install_notes)",
    "FAQ (product.metafields.nexg.faq)",
]


def write_csv(products):
    os.makedirs("shopify", exist_ok=True)
    with open("shopify/products.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(CSV_HEADER)
        for p in products:
            w.writerow([
                p["handle"], p["title"], p["description_html"], p.get("vendor", "NEXG Performance"), p.get("type", ""),
                ", ".join(p["tags"]), "FALSE", "draft",
                "Title", "Default Title", p.get("sku", ""), p.get("grams", ""), "", "deny", "manual",
                p["price"], "TRUE", "TRUE", "", p.get("seo_title", ""), p.get("seo_description", ""),
                p.get("platform", ""), p.get("subtitle", ""), "\n".join(p["specs"]), "\n".join(p["fitment"]),
                p.get("fitment_note", ""), "\n".join(p["install_notes"]), "\n".join(p["faq"]),
            ])

# ---------------------------------------------------------------- theme zip

THEME_DIRS = ["assets", "config", "layout", "sections", "snippets", "templates"]


def write_theme_zip():
    """NEXG-Shopify.zip: upload in Shopify admin → Online Store → Themes → Add theme → Upload zip."""
    with zipfile.ZipFile("NEXG-Shopify.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for d in THEME_DIRS:
            for path in sorted(glob.glob(f"{d}/**/*", recursive=True)):
                if os.path.isfile(path) and not os.path.basename(path).startswith("."):
                    z.write(path)

# ---------------------------------------------------------------- main

def main():
    products = load_products()
    collections = json.loads(read("products/collections.json"))
    write_csv(products)
    write_theme_zip()
    counts = {c["handle"]: sum(1 for p in products if c["tag"] in p["tags"]) for c in collections["platforms"] + collections["types"]}
    built = []
    for view, (section, title) in PAGES.items():
        src = read(f"sections/{section}.liquid").replace("{% render 'all-parts' %}", "<!--all-parts-->")
        src = re.sub(r"\{\{ collections\['([\w-]+)'\]\.products_count \}\}", lambda m: str(counts.get(m.group(1), 0)), src)
        body = convert(src, {"template.suffix": view}).replace("<!--all-parts-->", all_parts(products))
        out = "index.html" if view == "index" else f"{view}.html"
        head = ""
        if view == "404":
            by = {p["handle"]: p for p in products}
            body = body.replace("<!--popular-parts-->", "".join(product_card(by[h]) for h in POPULAR_404 if h in by and "offroad-only" not in by[h]["tags"]))
            head = BASE_404
        write(out, shell(title, body, view, head=head))
        built.append(out)
    for p in products:
        write(f'{p["handle"]}.html', product_page(p, products))
        built.append(f'{p["handle"]}.html')
    for c in collections["platforms"] + collections["types"]:
        write(f'collection-{c["handle"]}.html', collection_page(c, products))
        built.append(f'collection-{c["handle"]}.html')
    write("search.json", json.dumps([{"title": p["title"], "url": p["handle"] + ".html", "price": money(p["price"]),
                                      "image": "assets/" + thumb(p["images"][0][0]) if p.get("images") else "",
                                      "terms": " ".join([p.get("platform", ""), p.get("type", "")] + tag_values(p, "model") + tag_values(p, "brand"))} for p in shop_order(products)],
                                    ensure_ascii=False))
    write("cards.json", json.dumps({p["handle"]: {"platform": p.get("platform", "").replace(" · Off-road only", ""), "brand": tag_values(p, "brand"),
                                                 "offroad": "offroad-only" in p["tags"], "card": product_card(p)} for p in shop_order(products)}, ensure_ascii=False))
    write("cart.html", cart_page(products))
    write("checkout.html", checkout_page())
    built.append("cart.html")
    leftovers = [f for f in built if re.search(r"\{\{|\{%", read(f))]
    print(f"Wrote shopify/products.csv ({len(products)} products), NEXG-Shopify.zip and {len(built)} preview pages.")
    if leftovers:
        print("Liquid left in:", ", ".join(leftovers))
        sys.exit(1)


if __name__ == "__main__":
    main()
