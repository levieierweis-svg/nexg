// Loading skeletons: photos shimmer until they arrive (see .js img:not(.ld) in store.css).
document.documentElement.classList.add('js');
{
  // Photos that arrive after the page is up fade in over their skeleton (.ld-in); cached ones just show.
  const arrived = event => { const img = event.target; if (img.tagName === 'IMG' && !img.classList.contains('ld')) img.classList.add('ld', 'ld-in'); };
  document.addEventListener('load', arrived, true);
  document.addEventListener('error', event => { if (event.target.tagName === 'IMG') event.target.classList.add('ld'); }, true);
  document.querySelectorAll('img').forEach(img => { if (img.complete) img.classList.add('ld'); });
}
const topic = document.querySelector('#topic');
if (topic) {
  const params = new URLSearchParams(location.search);
  const variants = { Catted: 'B58 4.5″ catted downpipe (200-cell)', Catless: 'B58 4.5″ catless downpipe' };
  const part = params.get('product') || (Object.hasOwn(variants, params.get('part')) ? variants[params.get('part')] : '');
  const topics = { request: 'Part request', fitment: 'Vehicle fitment', shipping: 'Shipping or order', general: 'General question' };
  const initial = params.get('topic') || (part ? 'fitment' : 'general');
  if (Object.hasOwn(topics, initial)) topic.value = topics[initial];
  document.querySelector('#part').value = part || params.get('category') || '';
  document.querySelector('#vehicle').value = params.get('make') || '';
  function showFields() {
    const selected = Object.keys(topics).find(key => topics[key] === topic.value);
    document.querySelectorAll('[data-topics]').forEach(label => {
      label.hidden = !label.dataset.topics.split(' ').includes(selected);
      label.querySelector('input').disabled = label.hidden;
    });
  }
  topic.addEventListener('change', showFields);
  showFields();
}
const viewer = document.querySelector('.car-viewer');
if (viewer) {
  const scenes = [...viewer.querySelectorAll('.build-panel')];
  const desktop = matchMedia('(min-width: 800px)');
  const dialog = viewer.querySelector('.part-window');
  const content = dialog.querySelector('[data-part-content]');
  const templates = new Map([...viewer.querySelectorAll('template[data-part-path]')].map(t => [t.dataset.partPath,t]));
  const modelToggle = viewer.querySelector('.model-toggle');
  const modelOptions = viewer.querySelector('#model-options');
  function toggleModels(open) {
    modelToggle.setAttribute('aria-expanded', String(open));
    modelOptions.hidden = !open;
  }
  modelToggle.addEventListener('click', () => toggleModels(modelOptions.hidden));
  document.addEventListener('click', event => {
    if (!event.target.closest('.viewer-title')) toggleModels(false);
  });
  viewer.querySelector('.viewer-title').addEventListener('keydown', event => {
    if (event.key === 'Escape') { toggleModels(false); modelToggle.focus(); }
  });

  let current;
  // Viewers marked .stills show one photo per view; the others use the pre-rendered turntable.
  const orbit = viewer.classList.contains('stills') ? {goTo() {}} : window.createCarOrbit(viewer,id=>{
    history.replaceState(null,'','#'+id);
    showScene(0,true);
  });
  function showScene(direction,keepYaw = false) {
    const [angle,partPath] = location.hash.slice(1).split('/parts/');
    const next = scenes.find(scene => scene.id === angle) || scenes[0];
    if (current !== next || keepYaw) {
      const previous = current;
      current = next;
      scenes.forEach(scene => { scene.hidden = scene !== current; });
      current.querySelector('.parts-menu').open = desktop.matches;
      viewer.querySelector('#angle-name').textContent = current.dataset.viewName;
      toggleModels(false);
      orbit.goTo(next.id,previous && typeof direction === 'number' ? direction : 0,keepYaw);
    }
    const template = templates.get(partPath);
    if (template && dialog.dataset.current !== partPath) {
      content.replaceChildren(template.content.cloneNode(true));
      content.querySelector('h2').id = 'active-part-title';
      dialog.dataset.current = partPath;
      dialog.showModal();
    } else if (!template && dialog.open) {
      dialog.close();
      delete dialog.dataset.current;
    }
  }
  function closePart() {
    if (history.state?.viewerPart) history.back();
    else {
      history.replaceState(null,'','#'+current.id);
      showScene();
    }
  }
  viewer.addEventListener('click', event => {
    const link = event.target.closest('[data-open-part]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState({viewerPart:true},'','#'+current.id+'/parts/'+link.dataset.openPart);
    showScene();
  });
  dialog.querySelector('.dismiss-part').addEventListener('click',closePart);
  dialog.addEventListener('cancel',event=>{ event.preventDefault(); closePart(); });
  dialog.addEventListener('click',event=>{
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closePart();
  });
  function rotate(step) {
    const index = scenes.indexOf(current);
    history.pushState(null,'','#'+scenes[(index+step+scenes.length)%scenes.length].id);
    showScene(step);
  }
  viewer.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => rotate(Number(button.dataset.step)));
  });
  viewer.addEventListener('keydown', event => {
    if (dialog.open || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    rotate(event.key === 'ArrowLeft' ? -1 : 1);
    viewer.querySelector('[data-step="'+(event.key === 'ArrowLeft' ? -1 : 1)+'"]').focus();
  });
  window.addEventListener('popstate', showScene);
  window.addEventListener('hashchange', showScene);
  desktop.addEventListener('change', () => { current.querySelector('.parts-menu').open = desktop.matches; });
  showScene();
  scenes.forEach(scene => {
    const elements = [...scene.querySelectorAll('[data-match],[data-outline]')];
    function highlight(id) {
      elements.forEach(el => el.classList.toggle('is-lit', Boolean(id) && (el.dataset.match || el.dataset.outline) === id));
    }
    // On the photo viewers the outlined shape itself is a target for its part.
    scene.querySelectorAll('.stills path[data-outline]').forEach(shape => {
      shape.addEventListener('pointerenter', () => highlight(shape.dataset.outline));
      shape.addEventListener('pointerleave', () => highlight(document.activeElement?.dataset.match));
      shape.addEventListener('click', () => scene.querySelector('.build-pin[data-match="'+shape.dataset.outline+'"]')?.click());
    });
    scene.querySelectorAll('[data-match]').forEach(link => {
      link.addEventListener('pointerenter', () => highlight(link.dataset.match));
      link.addEventListener('pointerleave', () => highlight(document.activeElement?.dataset.match));
      link.addEventListener('focus', () => highlight(link.dataset.match));
      link.addEventListener('blur', () => highlight(null));
    });
  });
}
const partFilter = document.querySelector('#part-filter');
if (partFilter) {
  const empty = document.querySelector('.filter-empty');
  const requestLink = empty.querySelector('[data-request-part]');
  const requestBase = requestLink.href;
  function applyFilter() {
    const params = new URLSearchParams(location.search);
    const name = params.get('partType') || '';
    partFilter.value = name;
    if (!partFilter.value) partFilter.selectedIndex = 0;
    const type = partFilter.value;
    let count = 0;
    document.querySelectorAll('.listings').forEach(group => {
      let matches = 0;
      group.querySelectorAll('.listing-card').forEach(card => {
        card.hidden = Boolean(type && type !== card.dataset.type);
        if (!card.hidden) matches++;
      });
      group.hidden = matches === 0;
      group.previousElementSibling.hidden = group.hidden;
      count += matches;
    });
    empty.hidden = count !== 0;
    document.querySelector('.filter-result').textContent = type ? type + ' · ' + count + (count === 1 ? ' product' : ' products') : '';
    document.querySelectorAll('.parts-directory .category-link,.parts-directory .image-note').forEach(el => { el.hidden = el.matches('.category-link') ? !!type : !count; });
    const url = new URL(requestBase);
    url.searchParams.set('topic','request');
    url.searchParams.set('product', type);
    if (params.get('vehicle')) url.searchParams.set('make', params.get('vehicle'));
    requestLink.href = url.href;
  }
  partFilter.addEventListener('change', () => {
    const url = new URL(location.href);
    if (partFilter.value) url.searchParams.set('partType',partFilter.value);
    else { url.searchParams.delete('partType'); url.searchParams.delete('vehicle'); }
    history.pushState(null,'',url);
    applyFilter();
  });
  window.addEventListener('popstate',applyFilter);
  applyFilter();
}

// Header dropdowns: open on hover (CSS) and on tap or keyboard.
const navMenus = [...document.querySelectorAll('.nav-menu')];
const closeMenus = except => navMenus.forEach(menu => {
  if (menu === except) return;
  menu.classList.remove('open');
  menu.querySelector('.nav-top').setAttribute('aria-expanded', 'false');
});
navMenus.forEach(menu => {
  const top = menu.querySelector('.nav-top');
  top.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    closeMenus(menu);
    menu.classList.toggle('open', open);
    top.setAttribute('aria-expanded', String(open));
    if (!open) top.blur();
  });
});
document.addEventListener('click', event => { if (!event.target.closest('.nav-menu')) closeMenus(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenus(); });

// Basket: count badge, filled icon when it holds something, and a fly-in when a part is added.
const cartLink = document.querySelector('.cart-link');
const setCartCount = count => {
  if (!cartLink) return;
  const badge = cartLink.querySelector('.cart-count');
  badge.textContent = count;
  badge.hidden = count < 1;
  cartLink.classList.toggle('has-items', count > 0);
  cartLink.setAttribute('aria-label', count > 0 ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart');
};
const previewCart = cartLink && cartLink.hasAttribute('data-preview');
// Preview cart: kept in this browser until a real store takes over.
const readCart = () => { try { return JSON.parse(localStorage.getItem('nexgCartItems')) || []; } catch (error) { return []; } };
const saveCart = items => { localStorage.setItem('nexgCartItems', JSON.stringify(items)); setCartCount(items.reduce((sum, item) => sum + item.qty, 0)); };
if (previewCart) setCartCount(readCart().reduce((sum, item) => sum + item.qty, 0));
else if (cartLink) setCartCount(Number(cartLink.querySelector('.cart-count').textContent) || 0);

const flyToCart = from => {
  if (!cartLink) return;
  const land = () => {
    cartLink.classList.remove('bump');
    void cartLink.offsetWidth;
    cartLink.classList.add('bump');
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return land();
  const a = from.getBoundingClientRect(), b = cartLink.getBoundingClientRect();
  const dot = document.createElement('span');
  dot.className = 'cart-fly';
  dot.style.left = `${a.left + a.width / 2}px`;
  dot.style.top = `${a.top + a.height / 2}px`;
  document.body.append(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  dot.animate([
    {transform: 'translate(-50%,-50%) scale(1)', opacity: 1},
    {transform: `translate(calc(-50% + ${dx * .55}px), calc(-50% + ${dy - 70}px)) scale(1.15)`, opacity: 1, offset: .55},
    {transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3)`, opacity: .9}
  ], {duration: 650, easing: 'cubic-bezier(.4,0,.2,1)'}).onfinish = () => { dot.remove(); land(); };
};

// Preview cart page: list, change quantity, remove, subtotal.
const cartBox = document.querySelector('[data-cart]');
if (cartBox) {
  const list = cartBox.querySelector('.cart-items'), total = cartBox.querySelector('[data-cart-total]'), empty = document.querySelector('[data-cart-empty]');
  const money = value => 'A$' + value.toLocaleString('en-AU', {minimumFractionDigits: value % 1 ? 2 : 0});
  // Suggested parts: the homepage picks for an empty cart, otherwise parts for the same engine or brand as the cart.
  const picksBox = document.querySelector('[data-cart-picks]');
  let cards = null;
  const suggest = items => {
    if (!picksBox) return;
    (cards ? Promise.resolve(cards) : fetch('cards.json').then(r => r.json()).then(d => (cards = d))).then(data => {
      const inCart = new Set(items.map(i => i.handle));
      const mine = items.map(i => data[i.handle]).filter(Boolean);
      const featured = picksBox.dataset.featured.split(',');
      const score = (handle, p) => (mine.some(m => m.platform && m.platform === p.platform) ? 4 : 0) + (mine.some(m => m.brand.some(b => p.brand.includes(b))) ? 2 : 0) + (featured.includes(handle) ? 1 : 0);
      const ranked = Object.entries(data).filter(([h, p]) => !inCart.has(h) && !p.offroad).map(([h, p], i) => [score(h, p), i, p]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 4);
      picksBox.querySelector('.listings').innerHTML = ranked.map(r => r[2].card).join('');
      fits();
    }).catch(() => {});
  };
  // "Fits BMW S58" under each cart line, from the same data as the suggestions.
  const fits = () => { if (!cards) return; list.querySelectorAll('.cart-item').forEach(row => { const p = cards[row.dataset.handle], line = row.querySelector('.cart-fits'); if (p && p.platform && line) { line.textContent = 'Fits ' + p.platform; line.hidden = false; } }); };
  const draw = () => {
    const items = readCart();
    cartBox.hidden = !items.length; empty.hidden = Boolean(items.length); suggest(items);
    list.textContent = '';
    items.forEach(item => {
      const row = document.createElement('li'); row.className = 'cart-item';
      row.innerHTML = '<a class="cart-thumb"><img alt="" width="120" height="120"></a><div class="cart-line"><a><strong></strong></a><p class="cart-fits" hidden></p><div class="cart-qty"><div class="stepper"><button type="button" data-step="-1" aria-label="One fewer">−</button><output aria-live="polite"></output><button type="button" data-step="1" aria-label="One more">+</button></div><button type="button" class="cart-remove">Remove</button></div></div><div class="cart-price"><strong></strong><small hidden></small></div>';
      row.querySelectorAll('a').forEach(link => { link.href = item.url; });
      row.querySelector('img').src = item.image;
      row.querySelector('.cart-line strong').textContent = item.title;
      row.querySelector('output').textContent = item.qty;
      row.querySelector('.cart-price strong').textContent = money(item.price * item.qty);
      if (item.qty > 1) { const each = row.querySelector('.cart-price small'); each.textContent = money(item.price) + ' each'; each.hidden = false; }
      row.dataset.handle = item.handle;
      row.querySelector('.cart-remove').setAttribute('aria-label', 'Remove ' + item.title);
      row.addEventListener('click', event => {
        const step = event.target.closest('[data-step]'), remove = event.target.closest('.cart-remove');
        if (!step && !remove) return;
        const next = readCart(), line = next.find(entry => entry.handle === item.handle);
        if (!line) return;
        line.qty = remove ? 0 : line.qty + Number(step.dataset.step);
        saveCart(next.filter(entry => entry.qty > 0));
        draw();
      });
      list.append(row);
    });
    total.textContent = money(items.reduce((sum, item) => sum + item.price * item.qty, 0));
    const size = document.querySelector('[data-cart-size]'), n = items.reduce((sum, item) => sum + item.qty, 0);
    if (size) size.textContent = n ? n + (n === 1 ? ' item' : ' items') : '';
    fits();
  };
  draw();
}

// Preview checkout: what is being bought, beside the form.
const orderBox = document.querySelector('[data-checkout-summary]');
if (orderBox) {
  const items = readCart(), money = value => 'A$' + value.toLocaleString('en-AU', {minimumFractionDigits: value % 1 ? 2 : 0});
  const list = orderBox.querySelector('.checkout-items');
  items.forEach(item => {
    const row = document.createElement('li');
    row.innerHTML = '<img alt="" width="64" height="64"><span></span><strong></strong>';
    row.querySelector('img').src = item.image;
    row.querySelector('span').textContent = item.title;
    if (item.qty > 1) { const q = document.createElement('small'); q.textContent = 'Qty ' + item.qty; row.querySelector('span').append(q); }
    row.querySelector('strong').textContent = money(item.price * item.qty);
    list.append(row);
  });
  orderBox.querySelector('[data-checkout-total]').textContent = money(items.reduce((sum, item) => sum + item.price * item.qty, 0));
  orderBox.hidden = !items.length;
}

const cartPreview = document.querySelector('form.cart-form[data-cart-preview]');
if (cartPreview) {
  cartPreview.addEventListener('submit', event => {
    event.preventDefault();
    let note = cartPreview.querySelector('.preview-note');
    if (!note) { note = document.createElement('p'); note.className = 'preview-note'; note.setAttribute('role', 'status'); cartPreview.append(note); }
    note.textContent = cartPreview.dataset.cartPreview;
  });
}

const buyForm = document.querySelector('form.buy-form');
if (buyForm && cartLink) {
  const button = buyForm.querySelector('button[type="submit"], button:not([type])');
  const label = button.textContent.trim();
  button.innerHTML = '<span class="buy-label"></span><svg class="buy-tick" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7" pathLength="1"/></svg>';
  button.firstChild.textContent = label;
  let status = buyForm.querySelector('.sr-only');
  if (!status) { status = document.createElement('p'); status.className = 'sr-only'; status.setAttribute('role', 'status'); buyForm.append(status); }
  const added = count => {
    flyToCart(button);
    setTimeout(() => setCartCount(count), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
    status.textContent = 'Added to cart';
    // The button colours in, the label gives way to a tick that draws itself, then it settles back.
    button.classList.remove('is-added'); void button.offsetWidth; button.classList.add('is-added');
    clearTimeout(button.fillTimer);
    button.fillTimer = setTimeout(() => button.classList.remove('is-added'), 1700);
  };
  buyForm.addEventListener('submit', event => {
    event.preventDefault();
    if (previewCart) {
      const page = document.querySelector('main[data-handle]');
      const items = readCart();
      const line = items.find(item => item.handle === page.dataset.handle);
      if (line) line.qty += 1;
      else items.push({handle: page.dataset.handle, title: page.dataset.recentTitle, price: Number(page.dataset.recentPrice.replace(/[^0-9.]/g, '')), image: page.dataset.thumb || page.dataset.recentImage, url: location.pathname.split('/').pop(), qty: 1});
      const count = items.reduce((sum, item) => sum + item.qty, 0);
      localStorage.setItem('nexgCartItems', JSON.stringify(items));
      return added(count);
    }
    button.disabled = true;
    fetch('/cart/add.js', {method: 'POST', body: new FormData(buyForm), headers: {Accept: 'application/json'}})
      .then(r => { if (!r.ok) throw new Error(); return fetch('/cart.js'); })
      .then(r => r.json())
      .then(cart => { button.disabled = false; added(cart.item_count); })
      .catch(() => buyForm.submit());
  });
}

// Homepage vehicle finder: platform collection, optionally filtered by part-type tag.
const finder = document.querySelector('form[data-finder]');
if (finder) {
  const isStatic = location.pathname.endsWith('.html') || location.protocol === 'file:';
  finder.addEventListener('submit', event => {
    event.preventDefault();
    const select = finder.elements.platform;
    const platform = select.value;
    if (!platform) { select.glass ? select.glass.open() : select.focus(); return; }
    const type = finder.elements.type.value;
    const car = select.selectedOptions[0].dataset;
    try { localStorage.setItem('nexg-car', JSON.stringify({ model: car.model || '' })); } catch {}
    // Brand collections hold several cars, so the chosen one is passed to the listing's own filters.
    const query = new URLSearchParams();
    if (car.filter) query.set('model', car.filter);
    const partType = finder.elements.type.selectedOptions[0].dataset.type;
    if (isStatic && partType) query.set('type', partType);
    const suffix = query.toString() ? '?' + query : '';
    location.href = isStatic
      ? 'collection-' + platform + '.html' + suffix
      : '/collections/' + platform + (type ? '/type-' + type : '') + suffix;
  });
}
// Prefill the fitment check with the car chosen in the finder.
const fitModel = document.querySelector('.fitment-check input[name="attributes[Model]"]');
if (fitModel && !fitModel.value) {
  try {
    const car = JSON.parse(localStorage.getItem('nexg-car') || 'null');
    if (car && car.model) fitModel.value = car.model;
    const fitChassis = document.querySelector('.fitment-check input[name="attributes[Chassis code]"]');
    if (car && car.chassis && fitChassis && !fitChassis.value) fitChassis.value = car.chassis;
  } catch {}
}

// Contact form: send, then swap the fields for a tick.
const contactForm = document.querySelector('.contact-form');
if (contactForm) {
  const card = contactForm.querySelector('.contact-card');
  contactForm.addEventListener('submit', event => {
    event.preventDefault();
    const done = () => { card.classList.add('is-sending'); setTimeout(() => { card.classList.add('is-sent'); card.querySelector('.contact-done').focus?.(); }, 420); };
    if (contactForm.hasAttribute('data-contact-preview')) { done(); return; }
    const button = contactForm.querySelector('button[type="submit"]');
    button.disabled = true;
    fetch(contactForm.action, {method: 'POST', body: new FormData(contactForm)})
      .then(r => { if (!r.ok) throw new Error(); done(); })
      .catch(() => contactForm.submit());
  });
}

// Products page: brand and platform filters, sort, grid size.
const productsBar = document.querySelector('[data-products-bar]');
const productGrid = document.querySelector('[data-product-grid]');
if (productsBar && productGrid) {
  const cards = [...productGrid.children];
  cards.forEach((card, i) => { card.dataset.order = i; });
  const split = v => (v || '').split('|').filter(Boolean);
  const picked = { brand: new Set(), type: new Set(), model: new Set() };
  const params = new URLSearchParams(location.search);
  split(params.get('brand')).forEach(v => picked.brand.add(v));
  split(params.get('model')).forEach(v => picked.model.add(v));
  split(params.get('type')).forEach(v => picked.type.add(v));
  // ?q= from "See all results" in search.
  const flatText = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, '');
  let query = flatText(params.get('q') || '').split(/\s+/).filter(Boolean);
  const pageTitle = document.querySelector('main h1'), plainTitle = pageTitle ? pageTitle.textContent : '';
  if (query.length && pageTitle) pageTitle.textContent = 'Results for “' + params.get('q').trim() + '”';
  const textOf = card => flatText([card.querySelector('h3').textContent, card.dataset.brand, card.dataset.model, card.dataset.type, card.querySelector(':scope > span')?.textContent].join(' '));
  const count = productsBar.querySelector('.products-count');
  const clear = productsBar.querySelector('.filter-clear');
  const empty = document.querySelector('.products-empty');
  const sort = productsBar.querySelector('[data-sort]');
  const drops = { brand: productsBar.querySelector('[data-filter="brand"]'), type: productsBar.querySelector('[data-filter="type"]'), model: productsBar.querySelector('[data-filter="model"]') };
  const types = [...new Set(cards.map(c => c.dataset.type).filter(Boolean))].sort();
  const brands = [...new Set(cards.flatMap(c => split(c.dataset.brand)))].sort();
  const modelsOf = brand => [...new Set(cards.filter(c => split(c.dataset.brand).includes(brand)).flatMap(c => split(c.dataset.model)))].sort();
  const option = (group, value) => {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox'; box.value = value; box.checked = picked[group].has(value);
    box.addEventListener('change', () => { box.checked ? picked[group].add(value) : picked[group].delete(value); if (group === 'brand') drawModels(); apply(); });
    label.append(box, value);
    return label;
  };
  function drawModels() {
    const list = drops.model.querySelector('.filter-drop');
    list.textContent = '';
    const shown = picked.brand.size ? brands.filter(b => picked.brand.has(b)) : brands;
    const valid = new Set();
    shown.forEach(brand => {
      const head = document.createElement('strong'); head.textContent = brand; list.append(head);
      modelsOf(brand).forEach(m => { valid.add(m); list.append(option('model', m)); });
    });
    [...picked.model].forEach(m => { if (!valid.has(m)) picked.model.delete(m); });
  }
  // Long lists show a page at a time; "Show more" adds the next page.
  const PAGE = 24; let limit = PAGE;
  const more = document.createElement('button'); more.type = 'button'; more.className = 'primary secondary products-more'; more.textContent = 'Show more';
  productGrid.after(more);
  const paginate = () => {
    let n = 0, total = 0;
    [...productGrid.children].forEach(card => { if (card.hidden) { card.classList.remove('is-more'); return; } total++; card.classList.toggle('is-more', ++n > limit); });
    more.hidden = total <= limit;
  };
  more.addEventListener('click', () => {
    const first = [...productGrid.children].find(card => card.classList.contains('is-more'));
    limit += PAGE; paginate();
    if (first) first.focus({preventScroll: true});
  });
  function apply(keep) {
    if (keep !== true) limit = PAGE;
    let shown = 0;
    cards.forEach(card => {
      const ok = (!query.length || query.every(w => (card.dataset.text ||= textOf(card)).includes(w))) && (!picked.brand.size || split(card.dataset.brand).some(b => picked.brand.has(b))) &&
                 (!picked.type.size || picked.type.has(card.dataset.type)) &&
                 (!picked.model.size || split(card.dataset.model).some(m => picked.model.has(m)));
      card.hidden = !ok; if (ok) shown++;
    });
    count.textContent = shown + (shown === 1 ? ' item' : ' items');
    empty.hidden = shown !== 0;
    clear.hidden = !picked.brand.size && !picked.model.size && !picked.type.size && !query.length;
    Object.keys(drops).forEach(g => { drops[g].querySelector('button').dataset.count = picked[g].size || ''; });
    const url = new URL(location.href);
    ['brand', 'type', 'model'].forEach(g => picked[g].size ? url.searchParams.set(g, [...picked[g]].join('|')) : url.searchParams.delete(g));
    if (!query.length) url.searchParams.delete('q');
    history.replaceState(null, '', url);
    paginate();
  }
  brands.forEach(b => drops.brand.querySelector('.filter-drop').append(option('brand', b)));
  types.forEach(t => drops.type.querySelector('.filter-drop').append(option('type', t)));
  // A filter with only one choice (Brand on a brand page) is hidden.
  drops.brand.hidden = brands.length < 2; drops.type.hidden = types.length < 2;
  drawModels(); apply();
  const menus = [...Object.values(drops), sort];
  const closeMenus = () => menus.forEach(d => { d.classList.remove('open'); d.querySelector('button').setAttribute('aria-expanded', 'false'); });
  menus.forEach(drop => {
    const button = drop.querySelector('button');
    button.addEventListener('click', () => {
      const open = !drop.classList.contains('open');
      closeMenus();
      drop.classList.toggle('open', open); button.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.filter')) closeMenus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenus(); });
  clear.addEventListener('click', () => { query = []; if (pageTitle) pageTitle.textContent = plainTitle; picked.brand.clear(); picked.model.clear(); picked.type.clear(); productsBar.querySelectorAll('.filter-drop input').forEach(i => { i.checked = false; }); drawModels(); apply(); });
  const sorts = [...sort.querySelectorAll('[data-value]')];
  sorts.forEach(choice => choice.addEventListener('click', event => {
    const by = { 'price-asc': (a, b) => a.dataset.price - b.dataset.price, 'price-desc': (a, b) => b.dataset.price - a.dataset.price,
      az: (a, b) => a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent) }[choice.dataset.value] || ((a, b) => a.dataset.order - b.dataset.order);
    [...cards].sort(by).forEach(card => productGrid.append(card));
    paginate();
    sorts.forEach(c => c.setAttribute('aria-pressed', String(c === choice)));
    sort.querySelector('span').textContent = choice.dataset.value ? choice.textContent : 'Sort';
    try { localStorage.setItem('nexgSort', choice.dataset.value); } catch {}
    closeMenus(); if (event.isTrusted) sort.querySelector('button').focus();
  }));
  // The last sort chosen is kept for the next visit.
  try { const kept = localStorage.getItem('nexgSort'); if (kept) sorts.find(c => c.dataset.value === kept)?.click(); } catch {}
  const toggles = [...productsBar.querySelectorAll('[data-grid]')];
  const setGrid = size => { productGrid.classList.toggle('grid-small', size === 'small'); toggles.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.grid === size))); try { localStorage.setItem('nexgGrid', size); } catch {} };
  toggles.forEach(t => t.addEventListener('click', () => setGrid(t.dataset.grid)));
  try { if (localStorage.getItem('nexgGrid') === 'small') setGrid('small'); } catch {}
}

// Recently viewed products, kept on this device.
const recentKey = 'nexgRecent';
const readRecent = () => { try { return JSON.parse(localStorage.getItem(recentKey) || '[]'); } catch { return []; } };
const pdpMain = document.querySelector('main[data-recent-title]');
if (pdpMain) {
  const item = { title: pdpMain.dataset.recentTitle, price: pdpMain.dataset.recentPrice, image: pdpMain.dataset.thumb || pdpMain.dataset.recentImage, url: location.pathname };
  try { localStorage.setItem(recentKey, JSON.stringify([item, ...readRecent().filter(r => r.url !== item.url)].slice(0, 6))); } catch {}
}

// Product search window.
const searchOpen = document.querySelector('.search-open');
if (searchOpen) {
  const isPreview = Boolean(document.querySelector('.cart-link[data-preview]'));
  const layer = document.createElement('div');
  layer.className = 'search-layer'; layer.hidden = true;
  layer.innerHTML = '<div class="search-panel" role="dialog" aria-modal="true" aria-label="Search products"><div class="search-field"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input type="search" placeholder="Search products" aria-label="Search products" autocomplete="off"><button type="button" class="search-close" aria-label="Close search">✕</button></div><div class="search-body"></div></div>';
  document.body.append(layer);
  const input = layer.querySelector('input');
  const body = layer.querySelector('.search-body');
  let index = null, timer = 0, run = 0;
  const row = item => {
    const a = document.createElement('a'); a.className = 'search-row'; a.href = item.url;
    if (item.image) { const img = document.createElement('img'); img.src = item.image; img.alt = ''; a.append(img); } else a.append(document.createElement('i'));
    const name = document.createElement('strong'); name.textContent = item.title;
    const price = document.createElement('span'); price.textContent = item.price || '';
    a.append(name, price); return a;
  };
  const list = (title, items, onClear) => {
    body.textContent = '';
    if (title) {
      const head = document.createElement('div'); head.className = 'search-head';
      const h = document.createElement('strong'); h.textContent = title; head.append(h);
      if (onClear) { const c = document.createElement('button'); c.type = 'button'; c.textContent = 'Clear'; c.addEventListener('click', onClear); head.append(c); }
      body.append(head);
    }
    items.forEach(item => body.append(row(item)));
  };
  const showRecent = () => {
    const recent = readRecent();
    if (!recent.length) { body.textContent = ''; return; }
    list('Recently viewed', recent, () => { try { localStorage.removeItem(recentKey); } catch {} body.textContent = ''; input.focus(); });
  };
  const noMatch = () => { body.innerHTML = '<p class="search-none">No matches. <a href="' + (isPreview ? 'enquiries.html' : '/?view=enquiries') + '">Ask us to source it</a>.</p>'; };
  function search() {
    const q = input.value.trim().toLowerCase();
    if (!q) { showRecent(); return; }
    const mine = ++run;
    // Placeholder rows while the first results are on their way.
    if (!body.querySelector('.search-row:not(.search-skel)') || body.querySelector('.search-head')) body.innerHTML = '<div class="search-row search-skel" aria-hidden="true"><i class="sk"></i><b class="sk"></b><b class="sk"></b></div>'.repeat(4);
    if (isPreview) {
      (index ? Promise.resolve(index) : fetch('search.json').then(r => r.json()).then(d => (index = d))).then(data => {
        if (mine !== run) return;
        const flat = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, '');
        const words = flat(q).split(/\s+/).filter(Boolean);
        // Matches in the product name come first; otherwise the shop's own order is kept.
        const all = data.filter(p => { const text = flat(p.title + ' ' + p.terms); return words.every(w => text.includes(w)); })
          .map((p, i) => { const t = ' ' + flat(p.title); return [words.every(w => t.includes(' ' + w)) ? 0 : words.every(w => t.includes(w)) ? 1 : 2, i, p]; })
          .sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(r => r[2]);
        if (!all.length) return noMatch();
        list('', all.slice(0, 8));
        if (all.length > 8) { const more = document.createElement('a'); more.className = 'search-more'; more.href = 'catalogue.html?q=' + encodeURIComponent(input.value.trim()); more.textContent = 'See all ' + all.length + ' results'; body.append(more); }
      }).catch(noMatch);
    } else {
      fetch('/search/suggest.json?q=' + encodeURIComponent(q) + '&resources[type]=product&resources[limit]=8').then(r => r.json()).then(d => {
        if (mine !== run) return;
        const hits = (d.resources.results.products || []).map(p => ({ title: p.title, url: p.url, image: p.image, price: p.price ? 'A$' + Number(p.price).toLocaleString() : '' }));
        if (!hits.length) return noMatch();
        list('', hits);
        const more = document.createElement('a'); more.className = 'search-more'; more.href = '/search?type=product&q=' + encodeURIComponent(input.value.trim()); more.textContent = 'See all results'; body.append(more);
      }).catch(noMatch);
    }
  }
  const close = () => { layer.classList.remove('open'); setTimeout(() => { layer.hidden = true; }, 220); searchOpen.focus(); };
  searchOpen.addEventListener('click', () => { layer.hidden = false; input.value = ''; showRecent(); requestAnimationFrame(() => { layer.classList.add('open'); input.focus(); }); });
  // Other buttons that open search (e.g. on the page-not-found page).
  document.querySelectorAll('[data-open-search]').forEach(b => b.addEventListener('click', () => searchOpen.click()));
  layer.addEventListener('click', e => { if (e.target === layer || e.target.closest('.search-close')) close(); });
  layer.addEventListener('keydown', e => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    const stops = [...layer.querySelectorAll('input, button, a[href]')];
    const first = stops[0], last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 140); });
}

// Fade sections and cards in as they scroll into view.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const watch = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('in'); watch.unobserve(entry.target); }
  }), { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('main > section:not(.home-banner), main > .trust-strip, .pdp-details > section, .listing-card, .pick, .why details, .footer-grid > *').forEach(el => {
    if (el.getBoundingClientRect().top > innerHeight * 0.92) { el.classList.add('rv'); watch.observe(el); }
  });
}

// Account window: log in or create an account.
const accountOpen = document.querySelector('.account-open');
if (accountOpen) {
  const isPreview = Boolean(document.querySelector('.cart-link[data-preview]'));
  const layer = document.createElement('div');
  layer.className = 'search-layer'; layer.hidden = true;
  const field = (label, attrs) => '<label>' + label + '<input required ' + attrs + '></label>';
  layer.innerHTML = '<div class="search-panel account-panel" role="dialog" aria-modal="true" aria-label="Account">'
    + '<div class="account-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-tab="login">Log in</button><button type="button" role="tab" aria-selected="false" data-tab="create">Create account</button></div>'
    + '<button type="button" class="search-close" aria-label="Close account">✕</button>'
    + '<form data-form="login" method="post" action="/account/login"><input type="hidden" name="form_type" value="customer_login"><input type="hidden" name="utf8" value="✓">'
    + field('Email', 'type="email" name="customer[email]" autocomplete="email"') + field('Password', 'type="password" name="customer[password]" autocomplete="current-password"')
    + '<button type="submit">Log in</button><p class="account-note" role="status"></p></form>'
    + '<form data-form="create" method="post" action="/account" hidden><input type="hidden" name="form_type" value="create_customer"><input type="hidden" name="utf8" value="✓">'
    + field('Name', 'name="customer[first_name]" autocomplete="name"') + field('Email', 'type="email" name="customer[email]" autocomplete="email"') + field('Password', 'type="password" name="customer[password]" minlength="8" autocomplete="new-password"')
    + '<button type="submit">Create account</button><p class="account-note" role="status"></p></form></div>';
  document.body.append(layer);
  const tabs = [...layer.querySelectorAll('[data-tab]')];
  const show = name => {
    tabs.forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
    layer.querySelector('.account-tabs').dataset.active = name;
    layer.querySelectorAll('form').forEach(form => { form.hidden = form.dataset.form !== name; });
  };
  tabs.forEach(tab => tab.addEventListener('click', () => { show(tab.dataset.tab); layer.querySelector('form:not([hidden]) input:not([type=hidden])').focus(); }));
  const close = () => { layer.classList.remove('open'); setTimeout(() => { layer.hidden = true; }, 220); accountOpen.focus(); };
  const openAccount = () => { layer.hidden = false; requestAnimationFrame(() => { layer.classList.add('open'); layer.querySelector('form:not([hidden]) input:not([type=hidden])').focus(); }); };
  // With a mouse the icon opens the window and hovering shows the menu; on touch the icon opens the menu, which has its own Log in row.
  const toolMenu = accountOpen.closest('.tool-menu');
  const canHover = matchMedia('(hover:hover)').matches;
  accountOpen.addEventListener('click', () => {
    if (canHover || !toolMenu) { openAccount(); return; }
    accountOpen.setAttribute('aria-expanded', toolMenu.classList.toggle('open'));
  });
  // Keyboard: Tab passes the closed menu; the down arrow opens it, Escape or tabbing out closes it.
  if (toolMenu) {
    const setMenu = open => { toolMenu.classList.toggle('open', open); accountOpen.setAttribute('aria-expanded', String(open)); };
    const menuItems = () => [...toolMenu.querySelectorAll('.tool-drop a, .tool-drop button')].filter(el => el.offsetParent);
    accountOpen.setAttribute('aria-haspopup', 'true'); accountOpen.setAttribute('aria-expanded', 'false');
    toolMenu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && toolMenu.classList.contains('open')) { setMenu(false); accountOpen.focus(); return; }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      if (!toolMenu.classList.contains('open')) setMenu(true);
      const items = menuItems(), at = items.indexOf(document.activeElement);
      const next = at < 0 ? 0 : (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    });
    toolMenu.addEventListener('focusout', event => { if (!toolMenu.contains(event.relatedTarget)) setMenu(false); });
  }
  toolMenu?.querySelector('.account-row')?.addEventListener('click', () => { toolMenu.classList.remove('open'); openAccount(); });
  document.addEventListener('click', event => { if (toolMenu && !toolMenu.contains(event.target)) { toolMenu.classList.remove('open'); accountOpen.setAttribute('aria-expanded', 'false'); } });
  layer.addEventListener('click', event => { if (event.target === layer || event.target.closest('.search-close')) close(); });
  layer.addEventListener('keydown', event => {
    if (event.key === 'Escape') { close(); return; }
    if (event.key !== 'Tab') return;
    const stops = [...layer.querySelectorAll('button, input:not([type=hidden])')].filter(el => el.offsetParent);
    const first = stops[0], last = stops[stops.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  if (isPreview) layer.querySelectorAll('form').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault();
    form.querySelector('.account-note').textContent = 'Accounts open when the store launches.';
  }));
}

// Form errors: our own messages under each field instead of the browser's pop-ups.
const fieldName = field => {
  const label = field.closest('label');
  const text = label ? [...label.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join(' ') : field.getAttribute('aria-label') || '';
  return text.replace(/\(optional\)/i, '').trim().toLowerCase() || 'this field';
};
const fieldMessage = field => {
  const state = field.validity, name = fieldName(field);
  if (state.valueMissing) return field.tagName === 'SELECT' ? 'Choose your ' + name : 'Enter your ' + name;
  if (state.typeMismatch && field.type === 'email') return field.value.includes('@') ? 'That email looks incomplete. Try name@example.com' : 'An email needs an @ sign, like name@example.com';
  if (state.tooShort) return 'Use at least ' + field.minLength + ' characters';
  if (state.rangeUnderflow) return 'This can’t be lower than ' + field.min;
  if (state.rangeOverflow) return 'This can’t be higher than ' + field.max;
  return 'Check this and try again';
};
const clearFieldError = field => {
  field.removeAttribute('aria-invalid');
  const id = field.getAttribute('aria-describedby');
  if (id && id.startsWith('field-error-')) { document.getElementById(id)?.remove(); field.removeAttribute('aria-describedby'); }
};
let fieldErrorCount = 0;
const showFieldError = field => {
  clearFieldError(field);
  const note = document.createElement('span');
  note.className = 'field-error'; note.id = 'field-error-' + (++fieldErrorCount); note.setAttribute('role', 'alert');
  note.textContent = fieldMessage(field);
  field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', note.id);
  // Glass dropdowns wrap the real field, and the build date is two of them side by side: the message goes under the whole control.
  const pair = field.closest('.build-date-fields');
  if (pair && pair.nextElementSibling?.classList.contains('field-error')) {
    const shared = pair.nextElementSibling; shared.textContent = 'Choose your build month and year';
    field.setAttribute('aria-describedby', shared.id); return;
  }
  (pair || field.closest('.glass-select') || field).after(note);
};
document.querySelectorAll('form').forEach(form => { form.noValidate = true; });
document.addEventListener('submit', event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  const fields = [...form.elements].filter(field => field.willValidate);
  fields.forEach(clearFieldError);
  const bad = fields.filter(field => !field.validity.valid);
  if (!bad.length) return;
  event.preventDefault(); event.stopPropagation();
  bad.forEach(showFieldError);
  bad[0].focus();
}, true);
document.addEventListener('input', event => { if (event.target.getAttribute?.('aria-invalid')) clearFieldError(event.target); });

// Product photos: click a small photo to show it large, click the large photo to open it full size.
const gallery = document.querySelector('.pdp-gallery');
const shots = gallery ? [...gallery.querySelectorAll('figure:not(.photo-slot) img')] : [];
if (shots.length) {
  const figures = shots.map(img => img.parentElement);
  const mainImg = () => figures[0].querySelector('img');
  let layer = null, big = null, strip = null, current = 0, order = shots.slice();
  const key = (el, run) => { el.tabIndex = 0; el.setAttribute('role', 'button'); el.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); run(); } }); };
  const show = index => {
    current = (index + order.length) % order.length;
    big.src = order[current].currentSrc || order[current].src; big.alt = order[current].alt;
    [...strip.children].forEach((thumb, i) => thumb.setAttribute('aria-current', String(i === current)));
  };
  const close = () => { layer.classList.remove('open'); setTimeout(() => { layer.hidden = true; }, 220); mainImg().focus(); };
  const open = () => {
    if (!layer) {
      layer = document.createElement('div'); layer.className = 'search-layer photo-layer'; layer.hidden = true;
      layer.innerHTML = '<div class="photo-panel" role="dialog" aria-modal="true" aria-label="Product photos"><button type="button" class="search-close" aria-label="Close photos">✕</button><img class="photo-big" alt=""><div class="photo-strip"></div></div>';
      document.body.append(layer);
      big = layer.querySelector('.photo-big'); strip = layer.querySelector('.photo-strip');
      layer.addEventListener('click', event => {
        const thumb = event.target.closest('.photo-strip button');
        if (thumb) show([...strip.children].indexOf(thumb));
        else if (event.target === big) show(current + 1);
        else if (event.target === layer || event.target.closest('.search-close')) close();
      });
      layer.addEventListener('keydown', event => {
        if (event.key === 'Escape') close();
        else if (event.key === 'ArrowRight') show(current + 1);
        else if (event.key === 'ArrowLeft') show(current - 1);
        else if (event.key === 'Tab') {
          const stops = [...layer.querySelectorAll('button')], first = stops[0], last = stops[stops.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      });
    }
    order = figures.map(figure => figure.querySelector('img'));
    strip.textContent = '';
    order.forEach((img, i) => { const thumb = document.createElement('button'); thumb.type = 'button'; thumb.setAttribute('aria-label', 'Photo ' + (i + 1)); const small = document.createElement('img'); small.src = img.currentSrc || img.src; small.alt = ''; thumb.append(small); strip.append(thumb); });
    strip.hidden = order.length < 2;
    show(0);
    layer.hidden = false;
    requestAnimationFrame(() => { layer.classList.add('open'); layer.querySelector('.search-close').focus(); });
  };
  const pick = figure => {
    if (figure === figures[0]) return open();
    const chosen = figure.querySelector('img'), main = mainImg();
    figures[0].append(chosen); figure.append(main);
    [chosen, main].forEach(img => { img.classList.remove('swap-in'); void img.offsetWidth; img.classList.add('swap-in'); });
    main.setAttribute('aria-label', 'Show this photo'); chosen.setAttribute('aria-label', 'Enlarge photo');
  };
  figures.forEach((figure, i) => {
    figure.addEventListener('click', () => pick(figure));
    const img = figure.querySelector('img');
    img.setAttribute('aria-label', i ? 'Show this photo' : 'Enlarge photo');
    key(img, () => pick(img.parentElement));
  });
}

/* Banner video: plays through, shows the logo outro, then starts again.
   Visitors who ask for less motion get the still frame only. */
(function () {
  var v = document.querySelector('.hero-video');
  if (!v) return;
  var banner = v.closest('.home-banner');
  var q = window.matchMedia('(prefers-reduced-motion: reduce)');
  var timer = 0;
  function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function restart() { timer = 0; v.currentTime = 0; play(); banner.classList.remove('outro'); }
  var seen = true;
  // The film is fetched only once the rest of the page has loaded, and never for
  // visitors on reduced motion or data saver. Smaller screens get the lighter file.
  function load() {
    if (v.src || !v.dataset.src) return;
    var small = v.dataset.srcSmall && window.innerWidth * (window.devicePixelRatio || 1) <= 1300;
    v.src = small ? v.dataset.srcSmall : v.dataset.src;
  }
  function apply() {
    if (q.matches) { clearTimeout(timer); timer = 0; banner.classList.remove('outro'); v.pause(); }
    else if (!seen || document.hidden) v.pause();
    else if (!timer) { load(); play(); }
  }
  v.loop = false;
  v.addEventListener('ended', function () {
    if (q.matches) return;
    banner.classList.add('outro');
    timer = setTimeout(restart, 5800);
  });
  var saver = navigator.connection && navigator.connection.saveData;
  function start() {
    if (saver) return;
    apply();
    if (q.addEventListener) q.addEventListener('change', apply);
    document.addEventListener('visibilitychange', apply);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; apply(); }).observe(banner);
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();

// Footer groups open on hover and stay open while the pointer is anywhere in their column,
// so the list doesn't jump as you move down it. Tapping still toggles on touch screens.
if (window.matchMedia('(hover:hover)').matches) {
  document.querySelectorAll('.footer-grid nav').forEach(column => {
    const groups = [...column.querySelectorAll('.foot-group')];
    if (!groups.length) return;
    let timer;
    groups.forEach(group => {
      group.addEventListener('mouseenter', () => { clearTimeout(timer); group.open = true; });
      group.querySelector('summary').addEventListener('click', event => { if (group.matches(':hover') && group.open) event.preventDefault(); });
    });
    column.addEventListener('mouseenter', () => clearTimeout(timer));
    column.addEventListener('mouseleave', () => { timer = setTimeout(() => groups.forEach(group => { if (!group.contains(document.activeElement)) group.open = false; }), 220); });
  });
}

// Glass menus: selects marked data-glass get the same dropdown as the product filters.
// The native select stays in the form (hidden) so values and required checks still work.
document.querySelectorAll('[data-build="year"]').forEach(select => {
  for (let y = new Date().getFullYear(); y >= 2000; y--) select.add(new Option(y, y));
});
const glassMenus = [];
const closeGlass = except => glassMenus.forEach(m => { if (m !== except) m.close(); });
document.querySelectorAll('select[data-glass]').forEach(select => {
  const wrap = document.createElement('div'); wrap.className = 'glass-select';
  const button = document.createElement('button'); button.type = 'button'; button.setAttribute('aria-haspopup', 'listbox'); button.setAttribute('aria-expanded', 'false');
  const text = document.createElement('span'); const arrow = document.createElement('i'); arrow.setAttribute('aria-hidden', 'true');
  button.append(text, arrow);
  const drop = document.createElement('div'); drop.className = 'filter-drop'; drop.setAttribute('role', 'listbox');
  const label = select.getAttribute('aria-label') || select.closest('label')?.firstChild?.textContent.trim();
  if (label) { button.setAttribute('aria-label', label); drop.setAttribute('aria-label', label); }
  select.before(wrap); wrap.append(select, button, drop);
  select.tabIndex = -1; select.setAttribute('aria-hidden', 'true');
  const draw = () => {
    drop.textContent = '';
    const add = option => {
      const item = document.createElement('button'); item.type = 'button'; item.setAttribute('role', 'option'); item.textContent = option.textContent;
      item.setAttribute('aria-selected', String(option.selected && option.value !== ''));
      item.addEventListener('click', () => { select.value = option.value; option.selected = true; select.dispatchEvent(new Event('change', {bubbles: true})); menu.close(); button.focus(); });
      drop.append(item);
    };
    [...select.children].forEach(child => {
      if (child.tagName === 'OPTGROUP') { const head = document.createElement('strong'); head.textContent = child.label; drop.append(head); [...child.children].forEach(add); }
      else if (child.value !== '' || !select.required) add(child);
    });
    const chosen = select.selectedOptions[0];
    text.textContent = chosen ? chosen.textContent : '';
    wrap.classList.toggle('is-empty', !select.value);
  };
  const menu = {
    close() { wrap.classList.remove('open'); button.setAttribute('aria-expanded', 'false'); },
    open() { closeGlass(menu); wrap.classList.add('open'); button.setAttribute('aria-expanded', 'true'); (drop.querySelector('[aria-selected="true"]') || drop.querySelector('button'))?.scrollIntoView({block: 'nearest'}); }
  };
  glassMenus.push(menu); select.glass = menu;
  button.addEventListener('click', () => wrap.classList.contains('open') ? menu.close() : menu.open());
  wrap.addEventListener('keydown', event => {
    const items = [...drop.querySelectorAll('button')];
    if (event.key === 'Escape') { menu.close(); button.focus(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!wrap.classList.contains('open')) menu.open();
      const at = items.indexOf(document.activeElement);
      items[Math.max(0, Math.min(items.length - 1, at + (event.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1)))]?.focus();
    }
  });
  select.addEventListener('change', draw);
  select.addEventListener('invalid', () => { button.focus(); menu.open(); });
  draw();
});
if (glassMenus.length) document.addEventListener('click', event => { if (!event.target.closest('.glass-select')) closeGlass(); });

// Build date: month and year menus feed the one field saved on the order.
document.querySelectorAll('[data-build-date]').forEach(box => {
  const field = box.querySelector('input[type="hidden"]'), month = box.querySelector('[data-build="month"]'), year = box.querySelector('[data-build="year"]');
  const saved = /^(\d{4})-(\d{2})$/.exec(field.value);
  if (saved) { year.value = saved[1]; month.value = saved[2]; [year, month].forEach(s => s.dispatchEvent(new Event('change'))); }
  [month, year].forEach(s => s.addEventListener('change', () => { field.value = month.value && year.value ? year.value + '-' + month.value : ''; }));
});

// Popular parts carousel: glides slowly in a loop, pauses under the pointer, and can be dragged or swiped.
document.querySelectorAll('[data-carousel] .hero-track').forEach(track => {
  const originals = [...track.children];
  if (originals.length < 2) return;
  const copy = () => originals.forEach(card => { const c = card.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; track.append(c); });
  copy();
  const loop = () => track.children[originals.length].offsetLeft - originals[0].offsetLeft;
  for (let i = 0; i < 3 && track.scrollWidth < loop() + track.clientWidth + 8; i++) copy();
  track.classList.add('is-driven');
  const cruise = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.032;   // px per ms
  let pos = 0, vel = cruise, drag = null, hover = false, idleUntil = 0, last = 0, set = 0;
  const touch = ms => { idleUntil = performance.now() + ms; };
  const place = () => { const w = loop(); if (w > 0) pos = (pos % w + w) % w; set = pos; track.scrollLeft = pos; };
  track.addEventListener('mouseenter', () => { hover = true; });
  track.addEventListener('mouseleave', () => { hover = false; touch(700); });
  track.addEventListener('focusin', () => { hover = true; });
  track.addEventListener('focusout', () => { hover = false; touch(700); });
  // Keyboard focus can scroll the row natively: follow it.
  track.addEventListener('scroll', () => { if (Math.abs(track.scrollLeft - set) > 2) { pos = track.scrollLeft; set = pos; } }, {passive: true});
  track.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault(); pos += event.deltaX; vel = 0; touch(1800); place();
  }, {passive: false});
  track.addEventListener('dragstart', event => event.preventDefault());
  track.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button) return;
    drag = {id: event.pointerId, x: event.clientX, start: pos, moved: false, t: performance.now(), px: event.clientX, v: 0};
    vel = 0;
  });
  window.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; track.classList.add('is-dragging'); }
    if (!drag.moved) return;
    const now = performance.now(), dt = Math.max(1, now - drag.t);
    drag.v = drag.v * 0.6 + ((drag.px - event.clientX) / dt) * 0.4;
    drag.t = now; drag.px = event.clientX;
    pos = drag.start - dx; place();
  });
  const release = () => {
    if (!drag) return;
    const d = drag; drag = null;
    setTimeout(() => track.classList.remove('is-dragging'), 0);
    if (d.moved) {
      track.addEventListener('click', e => e.preventDefault(), {once: true, capture: true});
      vel = performance.now() - d.t > 90 ? 0 : Math.max(-4, Math.min(4, d.v));   // fling carries on
    }
    touch(1800);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  // Nothing is moved while the row is scrolled out of view.
  let onScreen = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { onScreen = e[e.length - 1].isIntersecting; }).observe(track);
  const tick = now => {
    const dt = Math.min(64, now - (last || now)); last = now;
    if (!drag && !document.hidden && onScreen) {
      // A fling coasts to a stop; once left alone for a moment the glide eases back in.
      const resting = hover || now < idleUntil;
      const target = resting ? 0 : cruise;
      const tau = resting ? 420 : 900;
      vel += (target - vel) * (1 - Math.exp(-dt / tau));
      if (Math.abs(vel) > 0.0005) { pos += vel * dt; place(); }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

// Live store cart: suggested parts related to the first item in the cart.
document.querySelectorAll('[data-cart-recs]').forEach(box => {
  const id = box.dataset.cartRecs; if (!id) return;
  fetch('/recommendations/products.json?product_id=' + id + '&limit=4&intent=related').then(r => r.json()).then(d => {
    const items = (d.products || []).filter(p => !(p.tags || []).includes('offroad-only')).slice(0, 4);
    if (!items.length) return;
    const grid = box.querySelector('.listings');
    items.forEach(p => {
      const a = document.createElement('a'); a.className = 'listing-card'; a.href = p.url;
      if (p.featured_image) { const img = document.createElement('img'); img.className = 'photo'; img.src = p.featured_image; img.alt = ''; img.loading = 'lazy'; a.append(img); }
      const head = document.createElement('div'); head.className = 'listing-heading';
      const h = document.createElement('h3'); h.textContent = p.title; const s = document.createElement('strong'); s.textContent = 'A$' + (p.price / 100).toLocaleString('en-AU');
      head.append(h, s); a.append(head); grid.append(a);
    });
    box.hidden = false;
  }).catch(() => {});
});

// Main product photo: moving the pointer over it magnifies that spot; clicking still opens the full viewer.
if (gallery && matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const first = gallery.querySelector('figure:not(.photo-slot)');
  if (first) {
    first.classList.add('zoomable');
    first.addEventListener('mousemove', event => {
      const img = first.querySelector('img'), r = first.getBoundingClientRect();
      img.style.transformOrigin = ((event.clientX - r.left) / r.width * 100) + '% ' + ((event.clientY - r.top) / r.height * 100) + '%';
      first.classList.add('zooming');
    });
    first.addEventListener('mouseleave', () => first.classList.remove('zooming'));
  }
}

// Country and currency, in the menu under the account icon. The live store switches through its own localisation form;
// the preview remembers the choice and converts the A$ prices on the page with the indicative rates below.
const regionPreview = document.querySelector('[data-region-preview]');
if (regionPreview) {
  const rates = { AUD: [1, 'A$'], NZD: [1.09, 'NZ$'], USD: [0.65, 'US$'], CAD: [0.9, 'CA$'], GBP: [0.52, '£'], EUR: [0.61, '€'] };
  const priced = '.price, .listing-heading strong, .hero-card small, .search-row span, .cart-price strong, .cart-price small, [data-cart-total]';
  let region = { country: 'AU', currency: 'AUD' };
  try { const saved = JSON.parse(localStorage.getItem('nexg-region') || 'null'); if (saved && rates[saved.currency]) region = saved; } catch {}
  const convert = text => text.replace(/A\$([\d,]+(?:\.\d+)?)/g, (all, n) => {
    const [rate, sign] = rates[region.currency];
    if (rate === 1) return all;
    return sign + Math.round(Number(n.replace(/,/g, '')) * rate).toLocaleString('en-AU');
  });
  let painting = false;
  const paint = () => {
    painting = true;
    document.querySelectorAll(priced).forEach(el => {
      // Text that no longer matches what was last painted is a fresh A$ price from the page or another script.
      if (el.dataset.shown !== el.textContent) el.dataset.aud = el.textContent;
      const shown = convert(el.dataset.aud);
      if (el.textContent !== shown) el.textContent = shown;
      el.dataset.shown = shown;
    });
    regionPreview.querySelectorAll('button[data-currency]').forEach(b => b.setAttribute('aria-pressed', b.value === region.country));
    const code = regionPreview.querySelector('.region-toggle span'); if (code && code.textContent !== region.currency) code.textContent = region.currency;
    requestAnimationFrame(() => { painting = false; });
  };
  regionPreview.addEventListener('click', event => {
    const button = event.target.closest('button[data-currency]'); if (!button) return;
    region = { country: button.value, currency: button.dataset.currency };
    try { localStorage.setItem('nexg-region', JSON.stringify(region)); } catch {}
    paint();
  });
  new MutationObserver(() => { if (!painting) paint(); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  paint();
}

// Saved parts: a Save button on each product page, listed on the account page. Kept in this browser.
const savedKey = 'nexg-saved';
const readSaved = () => { try { return JSON.parse(localStorage.getItem(savedKey) || '[]'); } catch { return []; } };
const writeSaved = items => { try { localStorage.setItem(savedKey, JSON.stringify(items.slice(0, 60))); } catch {} document.dispatchEvent(new Event('nexg-saved')); };
// One key per product wherever it is linked from: the page name in the preview, /products/handle on the live store.
const savedUrl = href => { const path = new URL(href, location.href).pathname; const live = path.match(/\/products\/[^/]+/); return live ? live[0] : path.split('/').pop(); };
// Replays the heart's pop each time a part is saved (see .just-saved in store.css).
const popHeart = el => { el.classList.remove('just-saved'); void el.offsetWidth; el.classList.add('just-saved'); setTimeout(() => el.classList.remove('just-saved'), 650); flyHeart(el); };
// On saving, a red line swooshes from the button up into the account icon, where Saved lives.
const flyHeart = from => {
  const target = document.querySelector('.tool-menu > .tool-link');
  if (!target || !from.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = (from.querySelector('svg') || from).getBoundingClientRect(), b = target.getBoundingClientRect();
  if (!b.width) return;
  const x1 = a.left + a.width / 2, y1 = a.top + a.height / 2, x2 = b.left + b.width / 2, y2 = b.top + b.height / 2;
  // One curve: it leaves the heart going up, then bends across to the icon.
  const d = `M${x1} ${y1} Q${x1 + (x2 - x1) * 0.15} ${y2 + (y1 - y2) * 0.1} ${x2} ${y2}`;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('class', 'save-swoosh'); svg.setAttribute('aria-hidden', 'true');
  // A long faint tail under a short bright head; each is a dash sliding along the same path.
  const strokes = [[0.42, 2, 0.35, 40], [0.26, 3, 0.7, 20], [0.1, 4.5, 1, 0]].map(([length, width, opacity, lag]) => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d); path.setAttribute('pathLength', '1'); path.setAttribute('stroke-width', width); path.setAttribute('stroke-opacity', opacity);
    path.setAttribute('stroke-dasharray', length + ' 2'); path.setAttribute('stroke-dashoffset', length);
    svg.append(path);
    return path.animate([{ strokeDashoffset: length }, { strokeDashoffset: -1 }], { duration: 620, delay: 200 + lag, easing: 'cubic-bezier(.55,0,.2,1)', fill: 'forwards' });
  });
  document.body.append(svg);
  strokes[2].onfinish = () => {
    target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump');
    setTimeout(() => { svg.remove(); target.classList.remove('bump'); }, 600);
  };
};
const toggleSaved = item => { const all = readSaved(), rest = all.filter(s => s.url !== item.url); writeSaved(rest.length === all.length ? [item, ...rest] : rest); };
const heart = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 7-6.9l.4.4.4-.4a4.9 4.9 0 0 1 7 6.9z"/></svg>';
const pdpSave = document.querySelector('main.pdp[data-recent-title]');
if (pdpSave && pdpSave.querySelector('.buy-form')) {
  const item = { url: savedUrl(location.href), title: pdpSave.dataset.recentTitle, price: pdpSave.dataset.recentPrice, image: pdpSave.dataset.recentImage };
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'save-part';
  const draw = () => { const on = readSaved().some(s => s.url === item.url); button.setAttribute('aria-pressed', on); button.innerHTML = heart; button.setAttribute('aria-label', on ? 'Saved. Remove from saved parts' : 'Save for later'); button.title = on ? 'Saved' : 'Save'; };
  button.addEventListener('click', () => { const wasOn = button.getAttribute('aria-pressed') === 'true'; toggleSaved(item); if (!wasOn) popHeart(button); });
  document.addEventListener('nexg-saved', draw);
  const price = pdpSave.querySelector('.pdp-buy .price');
  if (price) { const row = document.createElement('div'); row.className = 'price-row'; price.before(row); row.append(price, button); }
  else pdpSave.querySelector('.buy-form').after(button);
  draw();
}
const savedList = document.querySelector('[data-saved-list]');
if (savedList) {
  const empty = document.querySelector('[data-saved-empty]');
  const draw = () => {
    const items = readSaved();
    savedList.textContent = ''; empty.hidden = Boolean(items.length);
    items.forEach(item => {
      const wrap = document.createElement('div'); wrap.className = 'saved-item';
      const a = document.createElement('a'); a.className = 'listing-card'; a.href = item.url;
      if (item.image) { const img = document.createElement('img'); img.className = 'photo'; img.src = item.image; img.alt = ''; img.loading = 'lazy'; a.append(img); }
      const head = document.createElement('div'); head.className = 'listing-heading';
      const h = document.createElement('h3'); h.textContent = item.title; const price = document.createElement('strong'); price.textContent = item.price || '';
      head.append(h, price); a.append(head);
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'saved-remove'; remove.textContent = 'Remove'; remove.setAttribute('aria-label', 'Remove ' + item.title);
      remove.addEventListener('click', () => { writeSaved(readSaved().filter(s => s.url !== item.url)); draw(); });
      wrap.append(a, remove); savedList.append(wrap);
    });
  };
  draw();
}

// Account page forms. My car feeds the checkout fitment fields; settings are a browser-only stand-in until accounts are on.
[['[data-car-form]', 'nexg-car'], ['[data-settings-form]', 'nexg-details']].forEach(([selector, key]) => {
  const form = document.querySelector(selector); if (!form) return;
  try { const saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; [...form.elements].forEach(el => { if (el.name && saved[el.name]) el.value = saved[el.name]; }); } catch {}
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = {}; [...form.elements].forEach(el => { if (el.name) data[el.name] = el.value.trim(); });
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
    const note = form.querySelector('.account-note'); note.textContent = 'Saved'; setTimeout(() => { note.textContent = ''; }, 2500);
  });
});

// Country / currency row in the account menu: opens its list in place.
document.querySelectorAll('.region-toggle').forEach(toggle => {
  const options = document.getElementById(toggle.getAttribute('aria-controls'));
  toggle.addEventListener('click', () => { options.hidden = !options.hidden; toggle.setAttribute('aria-expanded', !options.hidden); });
  // Choosing a country closes the list again.
  options.addEventListener('click', event => { if (!event.target.closest('button')) return; options.hidden = true; toggle.setAttribute('aria-expanded', 'false'); });
});

// Account page: the side menu shows one panel at a time, following the URL hash.
const accountNav = document.querySelector('[data-account-nav]');
if (accountNav) {
  const links = [...accountNav.querySelectorAll('a')];
  const panels = links.map(a => document.getElementById(a.hash.slice(1)));
  const show = () => {
    const current = links.find(a => a.hash === location.hash) || links[0];
    links.forEach((a, i) => { const on = a === current; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); panels[i].hidden = !on; });
  };
  addEventListener('hashchange', () => { show(); scrollTo(0, 0); });
  show();
  // Arriving with a hash, the browser jumps to the panel and hides the menu above it; go back to the top.
  if (location.hash) { const top = () => scrollTo(0, 0); requestAnimationFrame(top); addEventListener('load', () => { top(); setTimeout(top, 60); }); }
}

// Address book on the account page, kept in this browser until accounts are on.
const addressForm = document.querySelector('[data-address-form]');
if (addressForm) {
  const key = 'nexg-addresses', list = document.querySelector('[data-address-list]'), empty = document.querySelector('[data-address-empty]');
  const read = () => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  const write = items => { try { localStorage.setItem(key, JSON.stringify(items.slice(0, 10))); } catch {} };
  const draw = () => {
    const items = read();
    list.textContent = ''; empty.hidden = Boolean(items.length);
    items.forEach((item, index) => {
      const li = document.createElement('li'), address = document.createElement('address');
      [item.name, item.address, [item.suburb, item.state, item.postcode].filter(Boolean).join(' '), item.country].filter(Boolean).forEach(line => { const row = document.createElement('span'); row.textContent = line; address.append(row); });
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'saved-remove'; remove.textContent = 'Remove'; remove.setAttribute('aria-label', 'Remove address for ' + item.name);
      remove.addEventListener('click', () => { write(read().filter((_, i) => i !== index)); draw(); });
      li.append(address, remove); list.append(li);
    });
  };
  addressForm.addEventListener('submit', event => {
    event.preventDefault();
    const item = {}; [...addressForm.elements].forEach(el => { if (el.name) item[el.name] = el.value.trim(); });
    write([...read(), item]); addressForm.reset(); draw();
  });
  draw();
}

// A heart on every product card saves the part without leaving the page.
{
  const hearts = () => {
    const saved = new Set(readSaved().map(s => s.url));
    document.querySelectorAll('.listing-card[href]').forEach(card => {
      if (card.closest('[data-saved-list]')) return;  // the Saved page has its own Remove link
      let button = card.querySelector('.card-save');
      const title = card.querySelector('h3')?.textContent || '';
      if (!button) {
        button = document.createElement('button'); button.type = 'button'; button.className = 'card-save'; button.innerHTML = heart;
        button.addEventListener('click', event => {
          event.preventDefault(); event.stopPropagation();
          const price = card.querySelector('.listing-heading strong'), img = card.querySelector('img.photo');
          const wasOn = button.getAttribute('aria-pressed') === 'true';
          toggleSaved({ url: savedUrl(card.href), title, price: price ? price.dataset.aud || price.textContent : '', image: img ? img.getAttribute('src') : '' });
          if (!wasOn) popHeart(button);
        });
        card.append(button);
      }
      const on = saved.has(savedUrl(card.href));
      if (button.getAttribute('aria-pressed') !== String(on)) { button.setAttribute('aria-pressed', on); button.setAttribute('aria-label', (on ? 'Remove from saved: ' : 'Save ') + title); }
    });
  };
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; hearts(); }); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('nexg-saved', hearts);
  hearts();
}

// Saved count beside its row in the account menu.
{
  const row = document.querySelector('.tool-links a[href$="#saved"]');
  if (row) {
    const count = document.createElement('span'); count.className = 'row-count'; row.append(count);
    const draw = () => { const n = readSaved().length; count.textContent = n; count.hidden = !n; count.setAttribute('aria-label', n + ' saved'); };
    document.addEventListener('nexg-saved', draw); addEventListener('storage', draw);
    draw();
  }
}
