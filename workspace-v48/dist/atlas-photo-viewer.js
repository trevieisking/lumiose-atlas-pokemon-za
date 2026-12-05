const dialog = document.createElement('dialog');
dialog.className = 'atlas-photo-viewer';
dialog.setAttribute('aria-labelledby', 'atlas-photo-title');
dialog.innerHTML = `
  <div class="atlas-photo-toolbar">
    <h2 id="atlas-photo-title">Photograph</h2>
    <button type="button" class="atlas-photo-size" aria-pressed="false" disabled>Actual size</button>
    <form method="dialog"><button type="submit" autofocus>Close</button></form>
  </div>
  <div class="atlas-photo-frame"></div>
  <p class="atlas-photo-status" role="status"></p>
`;
document.body.append(dialog);

const frame = dialog.querySelector('.atlas-photo-frame');
const status = dialog.querySelector('.atlas-photo-status');
const sizeButton = dialog.querySelector('.atlas-photo-size');
let opener;

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href]');
  const thumbnail = link?.querySelector('img');
  if (!thumbnail || link.hasAttribute('download') || typeof dialog.showModal !== 'function') return;
  const url = new URL(link.href);
  const schematic = link.hasAttribute('data-atlas-step-schematic') &&
    url.pathname === new URL('assets/atlas/sewers/main-access/sewer-map.svg', location.href).pathname;
  if (url.origin !== location.origin || (!schematic && !/\.(?:jpe?g|png|webp|gif|avif)$/i.test(url.pathname))) return;

  event.preventDefault();
  opener = link;
  dialog.querySelector('#atlas-photo-title').textContent = schematic ? 'Sewer map' : 'Photograph';
  status.textContent = 'Loading photograph…';
  status.hidden = false;
  const image = new Image();
  image.alt = thumbnail.alt || 'Original photograph';
  image.hidden = true;
  if(schematic)image.setAttribute('data-atlas-step-schematic','');
  image.addEventListener('load', () => {
    if (!image.isConnected) return;
    image.hidden = false;
    status.hidden = true;
    sizeButton.disabled = false;
  }, {once: true});
  image.addEventListener('error', () => {
    if (!image.isConnected) return;
    status.textContent = 'This photograph could not load. Close the viewer and try again.';
  }, {once: true});
  frame.replaceChildren(image);
  image.src = url.href;
  dialog.showModal();
});

sizeButton.addEventListener('click', () => {
  const actual = frame.classList.toggle('is-actual-size');
  sizeButton.setAttribute('aria-pressed', String(actual));
  sizeButton.textContent = actual ? 'Fit to screen' : 'Actual size';
  frame.scrollTo(0, 0);
});

dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

dialog.addEventListener('close', () => {
  frame.replaceChildren();
  frame.classList.remove('is-actual-size');
  sizeButton.disabled = true;
  sizeButton.setAttribute('aria-pressed', 'false');
  sizeButton.textContent = 'Actual size';
  opener?.focus({preventScroll: true});
});

// A gallery deep link opens its photo card, not the separate image dialog.
function revealFieldFind(){
  let id;
  try { id=decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const card=document.getElementById(id);
  if(!card?.matches('details.field-find'))return;
  card.open=true;
  card.scrollIntoView({block:'start',behavior:'instant'});
}
if(document.querySelector('details.field-find')){
  revealFieldFind();
  window.addEventListener('hashchange',revealFieldFind);
}
