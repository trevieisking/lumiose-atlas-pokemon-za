/* GitHub edition toolbar. Only explicit likes and reports are sent. */
(() => {
  const pages = new URL('https://trevieisking.github.io/lumiose-atlas-pokemon-za/');
  const endpoint = 'https://xzxqfrvqdgkzwujbkdbk.supabase.co/functions/v1/lumiose-atlas-feedback-github';
  const post = (url, data) => fetch(url, {method: 'POST', ...data});
  const pagePattern = /^\/(?:[a-z0-9-]+(?:\.html)?\/)*[a-z0-9-]+\.html(?:#[a-z0-9-]+)?$/i;
  const feedbackPage = () => {
    const root = pages.pathname + 'workspace-v48/dist/';
    const path = location.pathname.endsWith('/') ? location.pathname + 'index.html' : location.pathname;
    const hash = location.hash.split(':')[0];
    const candidate = path + hash;
    if (candidate.length <= 160 && candidate.startsWith(root) && pagePattern.test(candidate)) return candidate;
    return root + 'index.html';
  };

  const tools = document.createElement('div');
  tools.className = 'atlas-tools';
  tools.setAttribute('aria-label', 'Share and review this guide');
  tools.innerHTML = '<img src="atlas-logo.png" alt=""><button type="button" data-atlas-share aria-label="Share this guide page">Share</button><button type="button" data-atlas-review aria-controls="atlas-feedback" aria-expanded="false">Rate / report</button>';
  const panel = document.createElement('section');
  panel.className = 'atlas-feedback-panel';
  panel.id = 'atlas-feedback';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'atlas-feedback-title');
  panel.innerHTML = `
    <button type="button" class="atlas-close" aria-label="Close feedback">×</button>
    <h2 id="atlas-feedback-title">Help us improve the guide</h2>
    <p>Tell Trev what needs fixing. You can also send a private rating.</p>
    <div class="atlas-stars" role="group" aria-label="Optional guide rating"></div>
    <form novalidate>
      <label for="atlas-category">What happened?</label>
      <select id="atlas-category" name="category" required><option value="stuck">I’m stuck</option><option value="missing">Something is missing</option><option value="incorrect">Something is incorrect</option><option value="other">Other suggestion</option></select>
      <label for="atlas-details">Where, and what should we check?</label>
      <textarea id="atlas-details" name="details" maxlength="1500" placeholder="For example: Wild Zone 8, the ladder beside the eastern roof…"></textarea>
      <label class="atlas-honey" aria-hidden="true">Leave blank<input name="honey" tabindex="-1" autocomplete="off"></label>
      <button class="atlas-submit" type="submit">Send report</button>
    </form>
    <p class="atlas-status" role="status"></p>
    <p>Reports and ratings are private. No account is needed.</p>
    <p><a data-private-admin>Private feedback admin</a> (owner sign-in).</p>`;
  panel.querySelector('[data-private-admin]').href = new URL('feedback-owner.html', pages);
  document.body.append(tools, panel);

  const review = tools.querySelector('[data-atlas-review]');
  const share = tools.querySelector('[data-atlas-share]');
  const report = panel.querySelector('form');
  const status = panel.querySelector('.atlas-status');
  const detailsField = report.elements.namedItem('details');
  const send = report.querySelector('[type=submit]');
  const stars = panel.querySelector('.atlas-stars');
  import('./atlas-guide-like.mjs').then(({installGuideLike}) => {
    installGuideLike(tools, review, async () => {
      const response = await post(endpoint, {
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({kind:'like', page:feedbackPage()})
      });
      if (response.status !== 201) throw new Error('Like could not be saved');
      return response.json();
    });
  }).catch(() => {});

  let rating = 0;
  let busy = false;
  let photoModule;

  function setRating(value) {
    rating = value;
    for (const button of stars.children) {
      button.setAttribute('aria-pressed', String(Number(button.value) === rating));
    }
  }
  for (let n = 1; n <= 5; n++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = String(n);
    button.textContent = '★';
    button.setAttribute('aria-label', 'Rate ' + n + ' out of 5');
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => setRating(rating === n ? 0 : n));
    stars.append(button);
  }

  function show(open) {
    panel.hidden = !open;
    review.setAttribute('aria-expanded', String(open));
    if (!open) { review.focus(); return; }
    report.elements.namedItem('category').focus();
    photoModule ??= import('./feedback-photo.mjs').then(module => ({
      controls: module.addReportPhoto(report), endpoint: module.photoEndpoint
    })).catch(() => null);
  }
  review.addEventListener('click', () => show(panel.hidden));
  panel.querySelector('.atlas-close').addEventListener('click', () => show(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); show(false); }
  });
  share.addEventListener('click', async () => {
    try {
      if (navigator.share) await navigator.share({title: document.title, url: location.href});
      else {
        await navigator.clipboard.writeText(location.href);
        share.textContent = 'Copied!';
        setTimeout(() => { share.textContent = 'Share'; }, 1600);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        share.textContent = 'Copy link';
        share.title = 'Copy the link from your browser’s address bar.';
      }
    }
  });

  report.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(report);
    const message = detailsField.value.trim();
    const selectedRating = rating;
    const details = [message, selectedRating ? 'Guide rating: ' + selectedRating + '/5.' : ''].filter(Boolean).join('\n\n');
    if ((!message && !selectedRating) || (message && message.length < 10) || details.length > 1500) {
      status.textContent = 'Write a message of 10 to 1,500 characters or select a rating. Leave a little room if sending both.';
      detailsField.focus();
      return;
    }

    busy = true;
    send.disabled = true;
    status.textContent = 'Saving feedback…';
    const photo = await photoModule;
    if (photo) photo.controls.field.disabled = true;
    try {
      const payload = {kind: 'report', page: feedbackPage(), category: message ? form.get('category') : 'other', details, honey: String(form.get('honey') || '')};
      const body = photo ? await photo.controls.request(payload) : null;
      const response = await post(body ? photo.endpoint : endpoint, {
        ...(body ? {body} : {headers: {'content-type': 'application/json'}, body: JSON.stringify(payload)})
      });
      const saved = await response.json();
      if (response.status !== 201 || saved.saved !== true) throw new Error('The save could not be confirmed. Please try again.');
      status.textContent = 'Thank you! Your feedback was saved.';
      photo?.controls.clear();
      report.reset();
      setRating(0);
    } catch (error) {
      status.textContent = 'Your feedback is still here. ' + (error instanceof Error ? error.message : 'Please try again.');
    } finally {
      if (photo) photo.controls.field.disabled = false;
      busy = false;
      send.disabled = false;
    }
  });
})();
