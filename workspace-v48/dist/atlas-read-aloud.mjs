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
const voiceSample = 'This is Lumiose Atlas. You can listen to the guide as you play.';
const publicDetails = '.dex-location details, .route-index-details, .journey-note, .legend-steps, .wz-fieldbook details, .dlc-index-detail';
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

const voicePreferenceKey = 'atlas-read-aloud-voice-v1';
const voiceId = voice => JSON.stringify([voice.voiceURI, voice.name, voice.lang]);

export function getLocalVoiceChoices(synth) {
  try {
    const choices = new Map();
    for (const candidate of synth?.getVoices?.() || []) {
      if (candidate.localService === true && /^en(?:[-_]|$)/i.test(candidate.lang) &&
          candidate.name && !choices.has(voiceId(candidate))) choices.set(voiceId(candidate), candidate);
    }
    return choices;
  } catch {
    return new Map();
  }
}

export function selectDeviceVoice(choices, preference, locale) {
  return choices.get(preference) ||
    [...choices.values()].find(candidate => candidate.lang.toLowerCase() === locale) ||
    [...choices.values()].find(candidate => candidate.default) ||
    choices.values().next().value;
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
  function readSetting(key) {
    try { return win.localStorage.getItem('atlas-reading-' + key + '-v1'); } catch { return null; }
  }
  function saveSetting(key, value) {
    try { win.localStorage.setItem('atlas-reading-' + key + '-v1', String(value)); } catch { /* session only */ }
  }
  const savedRate = Number(readSetting('speed'));
  let rate = rates.some(([value]) => value === savedRate) ? savedRate : 1;
  const savedText = readSetting('text');
  let readingText = ['large', 'larger'].includes(savedText) ? savedText : 'default';
  let readingSpacing = readSetting('spacing') === 'roomy' ? 'roomy' : 'default';
  let voice;
  let voiceChoices = new Map();
  let preferredVoice = '';
  try { preferredVoice = win.localStorage.getItem(voicePreferenceKey) || ''; } catch { /* session only */ }
  let context;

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
      if (node.tagName === 'DETAILS' && !node.open && !node.matches(publicDetails)) return;
      for (const child of node.childNodes) {
        if (child.nodeType !== 3 || style.visibility === 'visible') visit(child);
      }
      if (block) parts.push('\n');
    }

    visit(scope);
    return parts.join('').split('\n').map(normalize).filter(Boolean).join('\n');
  }

  function syncVoicePicker(select) {
    const options = [[ '', voiceChoices.size ? 'Automatic' : 'Automatic (offline voice)' ],
      ...[...voiceChoices].map(([id, candidate]) => [id, candidate.name + ' (' + candidate.lang + ')'])];
    if (select.options.length !== options.length ||
        options.some(([value, label], i) => select.options[i].value !== value || select.options[i].textContent !== label)) {
      select.replaceChildren(...options.map(([value, label]) => {
        const option = doc.createElement('option');
        option.value = value;
        option.textContent = label;
        return option;
      }));
    }
    select.value = voiceChoices.has(preferredVoice) ? preferredVoice : '';
    select.disabled = !voiceChoices.size;
  }

  function updateVoice() {
    voiceChoices = Utterance ? getLocalVoiceChoices(synth) : new Map();
    const locale = (doc.documentElement.lang || win.navigator.language || 'en').toLowerCase();
    voice = selectDeviceVoice(voiceChoices, preferredVoice, locale);
    for (const picker of doc.querySelectorAll('[data-atlas-speech-voice]')) syncVoicePicker(picker);
  }

  synth?.addEventListener?.('voiceschanged', updateVoice);
  updateVoice();

  // Unlock Web Audio during the same tap that starts the device voice.
  // An unavailable or interrupted device voice can then recover on that tap.
  function unlockAudio() {
    try {
      const Audio = win.AudioContext || win.webkitAudioContext;
      if (!Audio) return Promise.resolve(null);
      context ||= new Audio();
      return context.resume().then(() => context, () => null);
    } catch {
      return Promise.resolve(null);
    }
  }

  function cancel(session) {
    const part = session.part;
    if (!part) return;
    session.part = null;
    win.clearTimeout(part.timer);
    if (part.utterance) synth.cancel();
    if (part.node) {
      session.seconds += Math.max(0, context.currentTime - part.started) * part.rate;
      part.node.stop();
      part.node.disconnect();
    }
  }

  function stop(message = 'Playback stopped.') {
    if (!active) return;
    const session = active;
    active = null;
    cancel(session);
    session.ui.update('idle', message);
  }

  function isCurrent(session, part) {
    return active === session && session.part === part;
  }

  function advance(session) {
    win.clearTimeout(session.part.timer);
    session.part.node?.disconnect();
    session.part = null;
    session.index++;
    session.offset = 0;
    session.seconds = 0;
    session.buffer = null;
    speak(session);
  }

  async function playLocal(session, part, text) {
    const failed = () => {
      if (isCurrent(session, part)) stop('Tap Read Aloud again. If you still hear nothing, try Chrome.');
    };
    part.timer = win.setTimeout(failed, 15000);
    try {
      const audio = await session.audio;
      if (!isCurrent(session, part)) return;
      if (!audio) {
        failed();
        return;
      }
      if (!session.buffer) {
        const { synthesizeGuideAudio } = await import('./atlas-local-voice.mjs');
        if (!isCurrent(session, part)) return;
        const { samples, sampleRate } = await synthesizeGuideAudio(text);
        if (!isCurrent(session, part)) return;
        const buffer = audio.createBuffer(1, samples.length, sampleRate);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768;
        session.buffer = buffer;
      }
      win.clearTimeout(part.timer);
      if (session.seconds >= session.buffer.duration) {
        advance(session);
        return;
      }
      const node = audio.createBufferSource();
      node.buffer = session.buffer;
      node.playbackRate.value = rate;
      node.connect(audio.destination);
      part.node = node;
      part.rate = rate;
      part.started = audio.currentTime;
      node.onended = () => { if (isCurrent(session, part)) advance(session); };
      node.start(0, session.seconds);
      session.ui.update('playing', 'Reading aloud.');
    } catch {
      failed();
    }
  }

  function speak(session) {
    const chunk = session.chunks[session.index];
    if (!chunk) {
      stop(session.sample ? 'Voice test finished.' : 'Finished reading.');
      return;
    }
    const start = session.offset;
    const text = chunk.slice(start);
    const part = {};
    session.part = part;
    if (!session.voice) {
      if (!session.buffer) session.ui.update('playing', 'Getting the voice ready…');
      void playLocal(session, part, text);
      return;
    }

    const fallback = reason => {
      if (!isCurrent(session, part)) return;
      // Keep diagnostics local and independent of the guide text.
      win.console.debug('Atlas device voice:', reason);
      cancel(session);
      session.voice = null;
      speak(session);
    };
    try {
      const utterance = new Utterance(text);
      utterance.voice = session.voice;
      utterance.lang = session.voice.lang;
      utterance.rate = rate;
      part.utterance = utterance;
      part.timer = win.setTimeout(() => fallback('start-timeout'), 3000);
      utterance.onstart = () => {
        if (!isCurrent(session, part)) return;
        part.started = true;
        win.clearTimeout(part.timer);
        part.timer = win.setTimeout(() => fallback('chunk-timeout'), Math.max(9000, text.length * 180 / rate));
        session.ui.update('playing', 'Reading aloud.');
      };
      utterance.onboundary = event => {
        if (isCurrent(session, part) && event.name === 'word' && event.charIndex >= 0 && start + event.charIndex < chunk.length) {
          session.offset = start + event.charIndex;
        }
      };
      utterance.onend = event => {
        if (!isCurrent(session, part)) return;
        if (!part.started || (text.length >= 20 && Number.isFinite(event?.elapsedTime) && event.elapsedTime < 0.12)) {
          fallback('premature-end');
          return;
        }
        advance(session);
      };
      utterance.onerror = event => fallback(event.error || 'speech-error');
      synth.speak(utterance);
    } catch {
      fallback('speech-initialization');
    }
  }

  function start(scope, ui, sample = false) {
    stop();
    ui.show();
    const text = sample ? voiceSample : readText(scope);
    if (!text) {
      ui.update('idle', 'Open the guide details, then tap Read Aloud.');
      return;
    }
    updateVoice();
    const audio = unlockAudio();
    active = {
      scope, ui, sample, text, audio, chunks: speechChunks(text), voice: Utterance && voice,
      index: 0, offset: 0, seconds: 0, paused: false,
    };
    ui.update('playing', 'Getting the voice ready…');
    speak(active);
  }

  function chooseVoice(requested) {
    if (requested && !voiceChoices.has(requested)) return;
    preferredVoice = requested;
    try { win.localStorage.setItem(voicePreferenceKey, preferredVoice); } catch { /* session only */ }
    updateVoice();
  }

  function changeSpeed(requested) {
    const next = Number(requested);
    if (!rates.some(([value]) => value === next)) return;
    const changed = rate !== next;
    rate = next;
    saveSetting('speed', rate);
    for (const select of doc.querySelectorAll('[data-atlas-speech-speed]')) select.value = String(rate);
    if (changed && active && !active.paused) { cancel(active); speak(active); }
  }

  function setupAccessibility() {
    const panel = doc.createElement('dialog');
    panel.id = 'atlas-accessibility';
    panel.setAttribute('aria-labelledby', 'atlas-accessibility-title');
    panel.setAttribute('data-read-aloud-skip', '');
    panel.innerHTML = `<div class="atlas-accessibility-body">
      <header><h2 id="atlas-accessibility-title">Accessibility</h2><button type="button" data-close aria-label="Close accessibility settings">Close</button></header>
      <p>Make Atlas easier to read and listen to. Settings stay in this browser.</p>
      <div class="atlas-accessibility-settings">
        <label>Text size<select data-text><option value="default">Default</option><option value="large">Large</option><option value="larger">Extra large</option></select></label>
        <label>Line spacing<select data-spacing><option value="default">Default</option><option value="roomy">More space</option></select></label>
        <label>Voice<select data-atlas-speech-voice></select></label>
        <label>Speed<select data-atlas-speech-speed></select></label>
      </div>
      <p data-voice-help></p>
      <div class="atlas-accessibility-actions"><button type="button" data-test>Test Voice</button><button type="button" data-reset>Reset settings</button></div>
      <p role="status" data-status></p>
    </div>`;
    if (typeof panel.showModal !== 'function') return;
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'atlas-accessibility-launcher';
    button.setAttribute('aria-label', 'Accessibility settings');
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<span aria-hidden="true" class="atlas-accessibility-short">Aa</span><span aria-hidden="true" class="atlas-accessibility-long">Accessibility</span>';
    const close = panel.querySelector('[data-close]');
    const voicePicker = panel.querySelector('[data-atlas-speech-voice]');
    const speed = panel.querySelector('[data-atlas-speech-speed]');
    const size = panel.querySelector('[data-text]');
    const spacing = panel.querySelector('[data-spacing]');
    const sound = panel.querySelector('[data-test]');
    const status = panel.querySelector('[data-status]');
    const setReading = () => {
      size.value = readingText;
      spacing.value = readingSpacing;
      doc.documentElement.dataset.atlasReadingText = readingText;
      doc.documentElement.dataset.atlasReadingSpacing = readingSpacing;
    };
    const setInfo = () => {
      panel.querySelector('[data-voice-help]').textContent = voiceChoices.size
        ? 'Choose from the on-device English voices your browser offers.'
        : 'No on-device English voices were found. The built-in offline voice still works.';
    };
    const ui = { panel, show() {}, update(state, message) {
      sound.disabled = state === 'playing';
      status.textContent = message;
    } };
    for (const [value, label] of rates) {
      const option = doc.createElement('option');
      option.value = value;
      option.textContent = label;
      speed.append(option);
    }
    setReading();
    doc.body.append(panel);
    const getDock = () => doc.querySelector('.atlas-tools');
    const mountButton = () => {
      const dock = getDock();
      if (dock) {
        const share = dock.querySelector('[data-atlas-share]');
        if (button.parentElement !== dock) {
          if (share) share.after(button);
          else dock.append(button);
        }
      } else if (!button.isConnected) {
        (doc.querySelector('.guide-subpage-actions') || doc.querySelector('header')).append(button);
      }
    };
    mountButton();
    if (!getDock()) {
      const observer = new win.MutationObserver(() => {
        if (getDock()) { mountButton(); observer.disconnect(); }
      });
      observer.observe(doc.body, { childList: true });
    }
    let opener;
    button.addEventListener('click', () => {
      if (panel.open) return;
      const feedback = getDock()?.querySelector('[data-atlas-review][aria-expanded="true"]');
      if (feedback) feedback.click();
      opener = button;
      updateVoice();
      speed.value = String(rate);
      syncVoicePicker(voicePicker);
      setInfo();
      status.textContent = '';
      panel.showModal();
      button.setAttribute('aria-expanded', 'true');
      close.focus();
    });
    close.addEventListener('click', () => panel.close());
    panel.addEventListener('click', event => { if (event.target === panel) panel.close(); });
    panel.addEventListener('close', () => {
      if (active?.ui === ui) stop();
      button.setAttribute('aria-expanded', 'false');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    synth?.addEventListener?.('voiceschanged', () => {
      syncVoicePicker(voicePicker);
      setInfo();
    });
    voicePicker.addEventListener('change', () => {
      chooseVoice(voicePicker.value);
      syncVoicePicker(voicePicker);
      status.textContent = 'Voice saved. Use Test Voice to hear it.';
    });
    speed.addEventListener('change', () => changeSpeed(speed.value));
    size.addEventListener('change', () => { readingText = size.value; saveSetting('text', readingText); setReading(); });
    spacing.addEventListener('change', () => { readingSpacing = spacing.value; saveSetting('spacing', readingSpacing); setReading(); });
    sound.addEventListener('click', () => start(root, ui, true));
    panel.querySelector('[data-reset]').addEventListener('click', () => {
      if (active?.ui === ui) stop();
      readingText = readingSpacing = 'default';
      saveSetting('text', readingText);
      saveSetting('spacing', readingSpacing);
      setReading();
      chooseVoice('');
      syncVoicePicker(voicePicker);
      changeSpeed('1');
      status.textContent = 'Accessibility settings reset.';
    });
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
    speed.dataset.atlasSpeechSpeed = '';

    const voiceLabel = doc.createElement('label');
    voiceLabel.textContent = 'Voice';
    voiceLabel.className = 'atlas-speech-voice-label';
    const voicePicker = doc.createElement('select');
    voicePicker.dataset.atlasSpeechVoice = '';
    syncVoicePicker(voicePicker);
    voicePicker.addEventListener('focus', updateVoice);
    voicePicker.addEventListener('change', () => {
      chooseVoice(voicePicker.value);
      if (!active || active.scope !== scope) status.textContent = 'Voice set. Try Test Voice.';
      else status.textContent = 'Voice set for the next reading. Use Test Voice to hear it now.';
    });
    voiceLabel.append(voicePicker);


    function button(label, action, icon) {
      const node = doc.createElement('button');
      node.type = 'button';
      if (icon) {
        const symbol = doc.createElement('span');
        symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = icon + ' ';
        node.append(symbol);
      }
      node.append(label);
      node.addEventListener('click', action);
      actions.append(node);
      return node;
    }

    const play = button('Read Aloud', () => start(scope, ui), '🔊');
    const pause = button('Pause', () => {
      if (active?.scope !== scope || active.paused) return;
      active.paused = true;
      // Some Android engines end the utterance on pause. Keep our own position
      // and resume at the last reported word, or at the current short sentence.
      cancel(active);
      ui.update('paused', 'Paused.');
    }, '⏸️');
    const resume = button('Resume', () => {
      if (active?.scope !== scope || !active.paused) return;
      active.paused = false;
      active.audio = unlockAudio();
      ui.update('playing', 'Reading aloud.');
      speak(active);
    }, '▶️');
    const stopButton = button('Stop', () => { if (active?.scope === scope) stop(); }, '⏹️');
    const restart = button('Restart', () => start(scope, ui, active?.scope === scope && active.sample), '🔄');
    button('Test Voice', () => start(scope, ui, true));
    actions.append(voiceLabel, speedLabel);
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
    speed.addEventListener('change', () => changeSpeed(speed.value));

    restart.hidden = true;
    ui.update('idle', '');
    controls.set(scope, ui);
    const summary = scope.matches('details') ? scope.querySelector(':scope > summary') : null;
    const copy = scope.matches('.rank-stone, .reward-grid > article') ? scope.lastElementChild : null;
    // Keep the tracker controls in its one positioned Field notes body.
    const trackerBody = scope.matches('details.side-route') ? scope.querySelector(':scope > div') : null;
    if (trackerBody) trackerBody.prepend(panel);
    else if (summary) summary.after(panel);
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
  if (doc.querySelector('header')) setupAccessibility();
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
    if (checkActive && active && (!active.ui.panel.isConnected || (!active.sample && readText(active.scope) !== active.text))) stop();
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

// Load the optional player search independently so a failed index or search
// request cannot disable Read Aloud on any existing guide page.
if (typeof document !== 'undefined') {
  import('./atlas-search-overlay.mjs').catch(() => {});
}
