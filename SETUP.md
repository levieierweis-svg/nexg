# NEXG Performance: store setup and adding products

The website is a **Shopify theme** (`layout/`, `sections/`, `snippets/`, `templates/`, `assets/`, `config/`).
The `.html` files in this folder are **local previews only**. They're rebuilt from the theme, so don't edit them by hand.

```
python3 tools/build.py     # rebuilds shopify/products.csv, NEXG-Shopify.zip and the .html previews
python3 tools/serve.py     # then open http://localhost:8765 to preview (no caching)
```

---

## 1. One-time Shopify setup (in this order)

### a) Upload the theme
Online Store → Themes → Add theme → Upload zip → `NEXG-Shopify.zip`. Preview it, then Publish.

### b) Fill in Store details
Online Store → Themes → Customize → Theme settings → **Store details**: legal business name, ABN, contact email, phone, business address (needed for warranty claims under the Australian Consumer Law) and the governing state. Until these are filled in, the site shows `[ABN]`, `[CONTACT EMAIL]` and similar placeholders.

### c) Create the product metafields
Settings → Custom data → Products → Add definition. Create each of these with namespace and key exactly as shown:

| Name | Namespace and key | Type |
|---|---|---|
| Platform | `nexg.platform` | Single line text |
| Subtitle | `nexg.subtitle` | Single line text |
| Specs | `nexg.specs` | Multi-line text |
| Fitment | `nexg.fitment` | Multi-line text |
| Fitment note | `nexg.fitment_note` | Single line text |
| Install notes | `nexg.install_notes` | Multi-line text |
| FAQ | `nexg.faq` | Multi-line text |
| Shipping note (optional) | `nexg.shipping_note` | Single line text |

### d) Import the products
Products → Import → `shopify/products.csv`. Products are imported as **Draft**. Check prices, add photos, then set them to Active.

### e) Create the collections
Products → Collections → Create collection → **Automated**, condition **Product tag is equal to** the tag below. The handle (the URL part, under "Search engine listing") must match.

| Collection | Handle | Tag |
|---|---|---|
| BMW B58 | `bmw-b58` | `platform:bmw-b58` |
| BMW B48 | `bmw-b48` | `platform:bmw-b48` |
| VW Golf Mk7/7.5 GTI & R | `vw-golf-mk7` | `platform:vw-golf-mk7` |
| VW Golf Mk8 GTI & R | `vw-golf-mk8` | `platform:vw-golf-mk8` |
| Downpipes | `downpipes` | `type:downpipes` |
| Intakes | `intakes` | `type:intakes` |
| Charge Pipes | `charge-pipes` | `type:charge-pipes` |
| Intercoolers | `intercoolers` | `type:intercoolers` |
| Exhausts | `exhausts` | `type:exhausts` |
| Accessories | `accessories` | `type:accessories` |

### f) Policies
Settings → Policies: paste the text from the Shipping, Returns & Warranty, Terms and Privacy pages (on the live site at `/?view=shipping`, `/?view=returns`, `/?view=terms` and `/?view=privacy`). Once a policy is filled in there, the footer links to Shopify's version automatically. Shopify Payments needs these policies filled in.

### g) Homepage featured products
Customize → Home page → NEXG homepage → **Featured products**. Products tagged `offroad-only` are never shown there, even if you select them.

### h) Leave "Buy it now" buttons off
The product page doesn't show dynamic checkout buttons on purpose, because they would skip the checkout step where the required fitment fields are.

---

## 2. Adding a new product (same template every time)

1. Copy an existing file in `products/`, e.g. `products/b58-catted-downpipe.json` → `products/mk7-intake.json`.
2. Edit the fields:
   - `handle`: the URL, lowercase with dashes (`mk7-gti-intake`)
   - `title`, `price`, `sku`, `type`
   - `tags`: one `platform:` tag and one `type:` tag from the tables above, plus:
     - `offroad-only`: keeps the product off the homepage and featured sections
   - `platform`, `subtitle`, `description_html`
   - `specs`: one `"Label: value"` per line
   - `fitment`: one `"Chassis | Model | Build years | Notes"` per line. Chassis codes split by `/` feed the typing suggestions on the fitment form.
   - `install_notes`: one note per line
   - `faq`: alternate `"Q: …"` and `"A: …"` lines
3. Run `python3 tools/build.py`. This updates `shopify/products.csv` and makes a preview page `<handle>.html`.
4. In Shopify: Products → Import → tick **"Overwrite products with matching handles"** → upload the CSV.
5. Upload photos to the product in Shopify admin. Until you do, the page shows "PRODUCT PHOTO GOES HERE" slots.

You can also skip the JSON and fill everything in directly in Shopify admin. The metafield boxes appear at the bottom of each product, and the page layout is the same.

## What the customer sees on every product page
- Price and Add to cart. The **required fitment check** (model, chassis code, build date, optional VIN) is asked once on the checkout step (after the cart, before payment) and saved on the order as cart attributes.
- The fitment details are saved on the order as line-item properties, so you see them in the order in Shopify admin.
- Overview, fitment table, specs, install notes, FAQ, shipping line and trust badges.

---

## 3. Build viewer (3D car explorer)

**Switched off for now.** The explorer pages and the "Explore the build" button were removed; BMW and Volkswagen use normal collection pages (`/collections/bmw`, `/collections/volkswagen`). The viewer snippets and images are kept so featured customer builds can reuse them later. The notes below describe the dormant viewer.

The BMW explorer uses three still photos (front, side, rear) in `assets/build-bmw-<view>-960/1920/3840.webp`. The hotspots are the `build-pin` links in `snippets/build-viewer.liquid`, positioned by `left`/`top` percentages of the photo. To change the car, replace the photos (2:1, same three angles) and adjust those percentages. Each part's highlight shape is traced in `tools/outline/outlines.py`; edit the points there and run `python3 tools/outline/outlines.py` to rewrite the overlays (add `--preview <folder>` to get check images).

The Golf explorer uses a pre-rendered turntable in `assets/turn-golf-1600-NNN.webp` (desktop) and `-960-NNN.webp` (phones). There are 120 frames, one every 3°. `assets/turn-golf.json` holds where each hotspot sits in every frame, so the hotspots follow the car as it turns.

To re-render the Golf (e.g. after changing hotspot positions in `snippets/golf-build-viewer.liquid`):

```
python3 tools/capture/server.py      # then open http://localhost:8766/tools/capture/capture.html?car=golf
```
In the browser console, run `await captureCar()` for frames and hotspots, or `await captureCar({images:false})` for hotspots only. It needs an internet connection, because it loads the Sketchfab model.

## Supplier parts added in bulk

The 99 parts with `"price_is_placeholder": true` in `products/*.json` were added from the FY MOTO range. Their prices are estimates and their fitment comes from the supplier's listing titles, so confirm both before launch. Their photos (`assets/p-*.webp`) are the supplier's own and carry its watermark. `tools/build.py` shows a product's `images` in its gallery and on its card; products without `images` show the "photo needed" slots. The second batch covers Honda, Nissan, Audi, Mercedes-AMG, Ford and Toyota, each with one brand collection.
