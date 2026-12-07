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
const preview = document.querySelector('form[data-preview]');
if (preview) {
  preview.addEventListener('submit', event => {
    event.preventDefault();
    const enquiry = Array.from(new FormData(preview), ([field, value]) =>
      field.replace(/^contact\[(.*)\]$/, '$1') + ': ' + value
    ).join('\n');
    const url = URL.createObjectURL(new Blob(['NEXG enquiry\n' + enquiry], {type: 'text/plain'}));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'NEXG-enquiry.txt';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    document.querySelector('#status').textContent = 'Enquiry saved to your downloads. This preview keeps your details on your device.';
  });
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

const cartPreview = document.querySelector('form[data-cart-preview]');
if (cartPreview) {
  cartPreview.addEventListener('submit', event => {
    event.preventDefault();
    let note = cartPreview.querySelector('.preview-note');
    if (!note) { note = document.createElement('p'); note.className = 'preview-note'; note.setAttribute('role', 'status'); cartPreview.append(note); }
    note.textContent = 'Fitment details look complete. On the live store this adds the part to your cart.';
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
    if (!platform) { select.focus(); return; }
    const type = finder.elements.type.value;
    try { localStorage.setItem('nexg-car', JSON.stringify({ model: select.selectedOptions[0].dataset.model || '' })); } catch {}
    location.href = isStatic
      ? 'collection-' + platform + '.html'
      : '/collections/' + platform + (type ? '/type-' + type : '');
  });
}
// Prefill the fitment check with the car chosen in the finder.
const fitModel = document.querySelector('.fitment-check input[name="properties[Model]"]');
if (fitModel && !fitModel.value) {
  try { const car = JSON.parse(localStorage.getItem('nexg-car') || 'null'); if (car && car.model) fitModel.value = car.model; } catch {}
}
