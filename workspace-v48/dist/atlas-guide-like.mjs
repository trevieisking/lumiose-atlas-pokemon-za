// Sitewide, one-way thank-you; it does not submit a rating or report.
export const guideLikeKey = 'atlas:guide-liked:v1';

export function createGuideLike({send, storage}) {
  let liked = false;
  let pending = false;
  const hasLike = () => {
    try { return liked || storage?.getItem(guideLikeKey) === '1'; }
    catch { return liked; }
  };
  return {
    hasLike,
    async submit() {
      if (pending || hasLike()) return false;
      pending = true;
      try {
        if ((await send({kind:'event', page:'/', action:'click', target:'atlas-guide-like'}))?.saved !== true) {
          throw new Error('Like was not confirmed');
        }
        liked = true;
        try { storage?.setItem(guideLikeKey, '1'); } catch {}
        return true;
      } finally { pending = false; }
    }
  };
}

export function installGuideLike(root, review, send) {
  let storage;
  try { storage = window.localStorage; } catch {}
  const state = createGuideLike({send, storage});
  const button = document.createElement('button');
  const status = document.createElement('span');
  button.type = 'button';
  button.dataset.atlasLike = '';
  status.className = 'atlas-like-status';
  status.setAttribute('role', 'status');
  root.insertBefore(button, review);
  root.after(status);
  const render = () => {
    const liked = state.hasLike();
    button.textContent = liked ? 'Liked' : 'Like';
    button.setAttribute('aria-label', liked ? 'Guide liked on this browser' : 'Like this guide');
    button.setAttribute('aria-disabled', String(liked));
  };
  let hideStatus;
  const announce = (message, duration = 0) => {
    clearTimeout(hideStatus);
    status.textContent = message;
    if (duration) hideStatus = setTimeout(() => { status.textContent = ''; }, duration);
  };
  render();
  button.addEventListener('click', async () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    button.setAttribute('aria-disabled','true');
    announce('Saving your like…');
    try {
      await state.submit();
      render();
      announce('Thanks for liking Atlas.', 2600);
    } catch {
      render();
      announce('Could not save your like. Tap to try again.', 4500);
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === guideLikeKey || event.key === null) render();
  });
}
