// Shared by GitHub Pages and the original Atlas. Guide templates can opt in with
// data-atlas-read-aloud and omit private or interactive fragments with data-read-aloud-skip.
const guideSections = [
  '[data-atlas-read-aloud]', '.dex-card .dex-location', '.mission-body', '.side-route', '.hyper-card',
  '.route-index-card', '.journey-card', '.journey-stage', '.route-answer', '.route-zone',
  '.dlc-index-card', '.boss-card', '.strategy-boss', '.alpha-card', '.alpha-location', '.alpha-zone-card',
  '[data-alpha-national]', '#alphaDlc', '#alpha-benefits', '#alpha-regional-forms', '#alpha-hyperspace',
  'main > #zone-20', 'main > #anomalous', 'main > #dlc', '#rank-obedience', '.legend-card',
  '.legend-route-card', 'article[id^="legend-"]', '.map-zone-detail', '.wz-fieldbook',
  '#mapZoneDetail > .rebuild-zone-detail', '#mapZoneDetail > .route-directions', '.map-zone-card',
  '#aeSelected', '[data-area-detail]', '#aeCollectibleDetail', '#aeRouteDetail', '#aeCurrentStep',
  '.sector-card', '.wildzone-card', '.extra-sector', '.hyp-map-capture', '.hyper-layout', '.hyp-type-card',
  '.field-find', '.item-zone', '.item-ledger-zone', '.item-sector-card', '#screw-fieldbook', '.screw-fieldbook',
  '.starter-card', '.secret-card', '#essentials article', '#evolution-guide', '.donut-card',
  '.gc-card', '.fashion-card', '.shop-card', '.shop-style-card', '.royale-card', '.type-quick-card',
  '.shiny-choice', '.rank-stone', '.home-gift-section article', '#battles article', '#rewards article',
  'main > section > .step-card', 'main .step-card', 'main > section.panel', 'main > section.lead',
].join(',');

// Use only on public guide pages. A few older Workspace articles use bare article elements.
const legacyArticles = new Set([
  'walkthrough', 'side-missions', 'mega-dimension', 'maps', 'items', 'legendaries', 'rewards',
  'shiny-hunting', 'battles', 'alphas', 'journey',
]);
const omitted = [
  '[data-read-aloud-skip]', '[data-atlas-speech-controls]', '[hidden]', '[inert]', '[aria-hidden="true"]',
  'nav', 'aside[role="navigation"]', 'form', 'button', 'a[href]', 'input', 'select', 'label:not(.pickup):not(.screw-row)',
  'textarea', 'output', 'progress', 'meter', 'script', 'style', 'template', 'svg', 'audio', 'video', 'iframe', 'dialog',
  '[role="navigation"]', '[role="button"]', '[role="status"]', '[role="alert"]', '[contenteditable]',
  '.site-feedback', '.guide-link-panel', '.atlas-guide-links', '.article-nav', '.tabs', '.kicker', '.eyebrow',
  '.quest-completion-state', '.ae-collectible-progress', '.ae-collectible-identity', '.ae-collectible-evidence-links',
  '.aa-source-notes', '.legend-progress-panel', '.gc-tools', '.screw-progress', '.mission-progress', '.stat-row',
  '.empty', '.home-species-card', '.sr-only', '.visually-hidden', '#odds-calculator', '#mega-budget', '#research-rewards',
  '#mega-budget-result', '#aeRouteProgress', '[data-collectible-progress]', '[data-player-progress]',
].join(',');

// Explorer placeholders and overlap choices are interface text. Their
// panels only get a player once they contain a selected guide record.
const selectedGuideContent = new Map([
  ['aeSelected', 'a[href^="atlas-explorer.html?place="]'],
  ['aeCollectibleDetail', '[data-collectible-progress]'],
  ['aeRouteDetail', 'strong'],
]);

const paragraphs = 'address,article,dd,div,dl,dt,figcaption,h1,h2,h3,h4,h5,h6,li,ol,p,section,small,summary,table,td,th,tr,ul';
const rates = [[0.75, '0.75×'], [1, '1×'], [1.25, '1.25×'], [1.5, '1.5×']];
const noSpeech = 'Read Aloud is unavailable in this browser. You can still read the guide below.';
const noVoice = 'No English device voice is available. Enable an English text-to-speech voice in your device settings and try again.';
const sentenceSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', { granularity: 'sentence' }) : null;
const normalize = text => text.replace(/\s+/g, ' ').trim();

export function speechChunks(text) {
  const sections = [];
  for (const line of text.split('\n').map(normalize).filter(Boolean)) {
    const sentences = sentenceSegmenter
      ? Array.from(sentenceSegmenter.segment(line), ({ segment }) => segment.trim())
      : line.match(/[^.!?]+[.!?]*|[.!?]+/g).map(normalize);
    for (let sentence of sentences) {
      while (sentence.length > 220) {
        const space = sentence.lastIndexOf(' ', 220);
        const end = space > 0 ? space : 220;
        sections.push(sentence.slice(0, end));
        sentence = sentence.slice(end).trimStart();
      }
      if (sentence) sections.push(sentence);
    }
  }
  return sections;
}

export function mountReadAloud(doc = document) {
  const win = doc.defaultView;
  const synth = win.speechSynthesis;
  const Utterance = win.SpeechSynthesisUtterance;
  const root = doc.querySelector('main');
  if (!root || root.dataset.atlasSpeechMounted !== undefined) return;
  const page = win.location.pathname.split('/').pop().replace(/\.html$/, '');
  if (['coverage', 'guide', 'feedback', 'feedback-owner', 'feedback-admin'].includes(page)) return;
  root.dataset.atlasSpeechMounted = '';
  // Some browsers populate the local voice list after the first query.
  synth?.getVoices?.();
  let stylesheet = doc.querySelector('link[href$="atlas-read-aloud.css"]');
  if (!stylesheet) {
    stylesheet = doc.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('./atlas-read-aloud.css', import.meta.url);
    doc.head.append(stylesheet);
  }
  const selector = legacyArticles.has(page) ? guideSections + ', main:not(.atlas-article-main) article' : guideSections;
  const controls = new WeakMap();
  let active = null;
  let rate = 1;

  const visible = node => {
    if (!node.isConnected || node.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
    for (let parent = node; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS' && !parent.open) return false;
      const style = win.getComputedStyle(parent);
      if (style.opacity === '0' || style.contentVisibility === 'hidden') return false;
    }
    const style = win.getComputedStyle(node);
    return style.visibility === 'visible' && (style.display === 'contents' || node.getClientRects().length > 0);
  };

  function readText(scope) {
    if (!visible(scope)) return '';
    const parts = [];
    if (scope.matches('.mission-body')) {
      const title = scope.previousElementSibling?.querySelector('.mission-title strong');
      if (title && visible(title)) parts.push(title.textContent, '\n');
    }
    if (scope.matches('.side-route')) {
      const title = scope.parentElement.querySelector('strong');
      if (title && !scope.contains(title) && visible(title)) parts.push(title.textContent, '\n');
    }

    function visit(node) {
      if (node.nodeType === 3) {
        parts.push(node.nodeValue);
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.matches('.dex-location-links button[data-open-zone]') &&
          /^Wild Zone \d+/.test(node.textContent.trim()) && visible(node)) {
        parts.push('\n', node.textContent, '\n');
        return;
      }
      if (node !== scope && (node.matches(omitted) || node.hasAttribute('aria-live'))) return;
      const style = win.getComputedStyle(node);
      if (style.display === 'none' || style.contentVisibility === 'hidden' || style.opacity === '0') return;
      const block = node.matches(paragraphs);
      if (block || node.tagName === 'BR') parts.push('\n');
      if (node.tagName === 'DETAILS' && !node.open) return;
      for (const child of node.childNodes) {
        if (child.nodeType !== 3 || style.visibility === 'visible') visit(child);
      }
      if (block) parts.push('\n');
    }

    visit(scope);
    return parts.join('').split('\n').map(normalize).filter(Boolean).join('\n');
  }

  function deviceVoice() {
    const locale = doc.documentElement.lang.toLowerCase();
    const english = synth.getVoices().filter(voice => voice.localService && /^en(?:[-_]|$)/i.test(voice.lang));
    return english.find(voice => voice.lang.toLowerCase() === locale)
      || english.find(voice => voice.default) || english[0];
  }

  function cancel(session) {
    const utterance = session.utterance;
    if (!utterance) return;
    session.utterance = null;
    win.clearTimeout(session.startTimeout);
    synth.cancel();
  }

  function stop(message = 'Playback stopped.') {
    if (!active) return;
    const session = active;
    active = null;
    cancel(session);
    session.ui.update('idle', message);
  }

  function speak(session) {
    const chunk = session.chunks[session.index];
    if (!chunk) {
      stop('Finished reading.');
      return;
    }
    const start = session.offset;
    const utterance = new Utterance(chunk.slice(start));
    utterance.voice = session.voice;
    utterance.lang = session.voice.lang;
    utterance.rate = rate;
    session.utterance = utterance;
    const current = () => active === session && session.utterance === utterance;
    utterance.onstart = () => { if (current()) win.clearTimeout(session.startTimeout); };
    utterance.onboundary = event => {
      if (current() && event.name === 'word' && event.charIndex >= 0 && start + event.charIndex < chunk.length) {
        session.offset = start + event.charIndex;
      }
    };
    utterance.onend = () => {
      if (!current()) return;
      win.clearTimeout(session.startTimeout);
      session.utterance = null;
      session.index++;
      session.offset = 0;
      speak(session);
    };
    utterance.onerror = () => {
      if (!current()) return;
      stop('Your device could not read this section. Try again or check its text-to-speech settings.');
    };
    session.startTimeout = win.setTimeout(() => {
      if (current()) stop('Your device did not start reading. Try again or check its text-to-speech settings.');
    }, 8000);
    try {
      synth.speak(utterance);
    } catch {
      stop('Your device could not start reading. You can still read this guide on screen.');
    }
  }

  function start(scope, ui) {
    stop();
    ui.show();
    if (!synth || !Utterance || typeof synth.getVoices !== 'function') {
      ui.update('idle', noSpeech);
      return;
    }
    const voice = deviceVoice();
    if (!voice) {
      ui.update('idle', noVoice);
      return;
    }
    const text = readText(scope);
    if (!text) {
      ui.update('idle', 'Open the guide details to read this section aloud.');
      return;
    }
    active = { scope, ui, text, chunks: speechChunks(text), voice, index: 0, offset: 0, paused: false };
    ui.update('playing', 'Reading aloud.');
    speak(active);
  }

  function install(scope) {
    const requiredContent = scope.hasAttribute('data-area-detail')
      ? '.aa-encounter-list, [data-area-focus]' : selectedGuideContent.get(scope.id);
    if (requiredContent && !scope.querySelector(requiredContent)) {
      controls.get(scope)?.panel.remove();
      return;
    }
    if (scope.closest(omitted) || scope.parentElement?.closest('[aria-live]') ||
        scope.id === 'alpha-catalogue' || controls.get(scope)?.panel.isConnected) return;
    if (scope.matches('article') && scope.querySelector(':scope > .side-route')) return;
    const panel = doc.createElement('div');
    panel.dataset.atlasSpeechControls = '';
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'Read aloud controls');
    const actions = doc.createElement('div');
    actions.className = 'atlas-speech-actions';
    const status = doc.createElement('span');
    status.className = 'atlas-speech-status';
    status.setAttribute('role', 'status');
    const speedLabel = doc.createElement('label');
    speedLabel.textContent = 'Speed';
    const speed = doc.createElement('select');
    for (const [value, label] of rates) {
      const option = doc.createElement('option');
      option.value = value;
      option.textContent = label;
      speed.append(option);
    }
    speedLabel.append(speed);

    function button(label, action) {
      const node = doc.createElement('button');
      node.type = 'button';
      node.textContent = label;
      node.addEventListener('click', action);
      actions.append(node);
      return node;
    }

    const play = button('Read Aloud', () => start(scope, ui));
    const pause = button('Pause', () => {
      if (active?.scope !== scope || active.paused) return;
      active.paused = true;
      // Some Android engines end the utterance on pause. Keep our own position
      // and resume at the last reported word, or at the current short sentence.
      cancel(active);
      ui.update('paused', 'Paused.');
    });
    const resume = button('Resume', () => {
      if (active?.scope !== scope || !active.paused) return;
      active.paused = false;
      ui.update('playing', 'Reading aloud.');
      speak(active);
    });
    const stopButton = button('Stop', () => { if (active?.scope === scope) stop(); });
    const restart = button('Restart', () => start(scope, ui));
    actions.append(speedLabel);
    panel.append(actions, status);

    const ui = {
      panel,
      show() {
        restart.hidden = false;
      },
      update(state, message) {
        const previousFocus = doc.activeElement;
        pause.hidden = state !== 'playing';
        resume.hidden = state !== 'paused';
        stopButton.hidden = state === 'idle';
        play.disabled = state !== 'idle';
        status.textContent = message;
        if (previousFocus === pause && !resume.hidden) resume.focus();
        else if (previousFocus === resume && !pause.hidden) pause.focus();
        else if (state === 'idle' && [pause, resume, stopButton].includes(previousFocus)) play.focus();
        else if (previousFocus === play && state === 'playing') pause.focus();
      },
    };

    speed.value = String(rate);
    speed.addEventListener('focus', () => { speed.value = String(rate); });
    speed.addEventListener('change', () => {
      rate = Number(speed.value);
      for (const select of root.querySelectorAll('[data-atlas-speech-controls] select')) select.value = String(rate);
      if (active && !active.paused) {
        cancel(active);
        speak(active);
      }
    });

    restart.hidden = true;
    ui.update('idle', '');
    controls.set(scope, ui);
    const summary = scope.matches('details') ? scope.querySelector(':scope > summary') : null;
    const copy = scope.matches('.rank-stone, .reward-grid > article') ? scope.lastElementChild : null;
    if (summary) summary.after(panel);
    else if (copy?.tagName === 'DIV') copy.append(panel);
    // Keep an existing live region from announcing the new playback controls.
    else if (scope.hasAttribute('aria-live')) scope.after(panel);
    else scope.prepend(panel);
  }

  function scan(node) {
    if (node.nodeType !== 1 || node.closest('[data-atlas-speech-controls]')) return;
    if (node.matches(selector)) install(node);
    for (const scope of node.querySelectorAll(selector)) install(scope);
  }

  scan(root);
  // Inserting controls changes the height of long guide indexes. Resolve
  // their inbound fragment again after the playback stylesheet is ready.
  const fragment = win.location.hash;
  const anchor = doc.getElementById(fragment.slice(1));
  if (anchor && root.contains(anchor) && !anchor.classList.contains('view')) {
    const alignAnchor = () => win.requestAnimationFrame(() => {
      if (win.location.hash !== fragment || !visible(anchor)) return;
      anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
      win.requestAnimationFrame(() => {
        if (win.location.hash === fragment && Math.abs(anchor.getBoundingClientRect().top) > 160) {
          anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      });
    });
    if (stylesheet.sheet) alignAnchor();
    else stylesheet.addEventListener('load', alignAnchor, { once: true });
  }
  // Existing guide renderers replace whole lists and selected map panels.
  // Mount the same control on their new entries and invalidate stale speech.
  new win.MutationObserver(records => {
    let checkActive = false;
    for (const record of records) {
      const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (!target || target.closest('[data-atlas-speech-controls]')) continue;
      if (active && (active.scope.contains(target) || target.contains(active.scope) || !active.scope.isConnected)) {
        checkActive = true;
      }
      if (record.type !== 'childList') continue;
      const scope = target.closest(selector);
      if (scope && root.contains(scope)) install(scope);
      for (const node of record.addedNodes) scan(node);
    }
    if (checkActive && active && (!active.ui.panel.isConnected || readText(active.scope) !== active.text)) stop();
  }).observe(root, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'open', 'aria-hidden', 'inert'],
  });

  doc.addEventListener('click', event => {
    if (!active || !(event.target instanceof win.Element)) return;
    const action = event.target.closest('a[href],button,summary');
    if (!action || action.closest('[data-atlas-speech-controls]')) return;
    const section = action.closest(selector);
    const navigation = action.matches('[data-view],[data-go],[data-dex-name],.dex-toggle,[data-dex-source],a[href^="#"]');
    if (navigation || (section && !active.scope.contains(action) && !section.contains(active.scope))) stop();
  }, true);
  win.addEventListener('hashchange', () => stop());
  win.addEventListener('popstate', () => stop());
  win.addEventListener('pagehide', () => stop());
}

if (typeof document !== 'undefined') mountReadAloud();
