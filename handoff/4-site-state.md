# 4. Where the site is right now

## Where it lives
- Repo: github.com/levieierweis-svg/nexg, branch main.
- Live site: https://levieierweis-svg.github.io/nexg/

## How the repo works
- The theme folders (layout/, sections/, snippets/, templates/, assets/, config/) are the source.
- Root .html files are previews made by python3 tools/build.py (156 pages). Never edit them by hand.
- Product, collection, cart, checkout pages and the header are generated in Python inside tools/build.py, so most changes need both the Liquid and build.py edited.
- Products: products/*.json. Collections: products/collections.json ("platforms" and "types"; types have seo_description for search engines only, not shown on page).
- After changing product photos: python3 tools/thumbs.py (makes 200px t- and 480px m- copies), then build.
- Styles: assets/store.css (add new blocks at the end). Behaviour: assets/store.js.
- I like audits run with the ui-ux-pro-max skill. It is not in the repo (.claude/ is gitignored) or in ~/Desktop/nexg on the Mac; the public copy is github nextlevelbuilder/ui-ux-pro-max-skill (read its references/ and data/ files).

## What's built
- Home: banner video with logo outro, "Unlock your engine", Shop button, endless popular-parts carousel, shop by car, shop by category with custom icons, "Why buy from us" (5 expandable rows).
- Catalogue and category/brand pages: 24 at a time with Show more, glass filters and sort.
- Product pages: gallery, heart save button by the price, expandable details, related parts, breadcrumb Home / Products / Category. Warranty and delivery are stated once, in the box under Add to cart (no warranty bullet, spec row or FAQ, no separate shipping line).
- Default listing order: homepage picks, then parts taking turns by brand so the first rows show the range, accessories last.
- Shop by category: 8 tiles in a 4 x 2 grid, including Turbo and engine and Accessories.
- Account menu: Tab skips it while closed; down arrow opens it, Escape closes.
- Search popup with recently viewed (clearable). Account popup with liquid log in / create toggle.
- Cart page with suggested parts; checkout with fitment check and order summary.
- Contact form (name, email, phone with an "optional" hint, message, Send button) with sent animation.
- Policy pages: shipping, returns and warranty, terms, privacy.
- Speed: home page 381 KB before video; video loads after the page.

## Still open
1. 18 BMW accessories have no photo (placeholder box shows).
2. Policy pages still have [CONFIRM...] notes; contact email, business name and ABN are placeholders.
3. 99 supplier parts have estimated prices and unconfirmed fitment.
4. Shipping cost isn't stated anywhere.
5. Search can drop the first letter if typed the instant it opens.
6. Account toggle text slightly off-centre.
7. Checkout form shows even when the cart is empty.
8. Related parts can include off-road-only products.
9. Carousel has no pause button.
10. Policy pages keep a reading-width column. Contact and checkout use the full width. 404 page done 14 Dec: full width, Shop and Search buttons, 4 popular parts (POPULAR_404 in tools/build.py); root 404.html adds a base tag on github.io so it works at any URL depth.
11. Home headline wraps to two lines; Shop button centred while the headline is left.
12. SETUP.md collections table and watermark note are out of date.
13. Phone pass not started.
