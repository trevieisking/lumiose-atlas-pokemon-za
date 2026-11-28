import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';

const suppliedURL = process.env.ATLAS_TEST_URL;
const server = suppliedURL ? null : spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1']);
const address = suppliedURL || 'http://127.0.0.1:' + (await once(server.stdout, 'data'))[0].toString().match(/port (\d+)/)[1];
let browser;
const controls = '[data-atlas-speech-controls]';
const browserBinary = process.env.ATLAS_CHROMIUM || execFileSync('which', ['google-chrome'], { encoding: 'utf8' }).trim();

try {
  browser = await chromium.launch({ executablePath: browserBinary });
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width === 390 });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://raw.githubusercontent.com/**', route => route.abort());
    await page.addInitScript(({ testSentenceFallback }) => {
      if (testSentenceFallback) Object.defineProperty(Intl, 'Segmenter', { value: undefined });
      // The headless CI browser has no installed device voice. Capture the actual
      // utterances and exercise the platform's asynchronous events deterministically.
      const device = { lang: 'en-GB', localService: true, name: 'Local English' };
      const remote = { lang: 'en', localService: false, default: true };
      const speech = window.speechTest = { voices: [remote, device], voiceReads: 0, calls: [], utterance: null };
      window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => ++speech.voiceReads === 1 ? [] : speech.voices,
        speak(utterance) {
          if (speech.utterance) throw new Error('Overlapping utterances');
          speech.utterance = utterance;
          speech.calls.push([utterance.text, utterance.rate, utterance.voice.name]);
          utterance.onstart();
        },
        cancel() {
          const old = speech.utterance;
          speech.utterance = null;
          // Real browsers can report an interrupted utterance after replacement.
          queueMicrotask(() => old?.onerror?.({ error: 'interrupted' }));
        },
      } });
    }, { testSentenceFallback: width === 390 });
    const spoken = () => page.evaluate(() => speechTest.calls);
    const complete = () => page.evaluate(() => {
      for (let count = 0; count < 300 && speechTest.utterance; count++) {
        const current = speechTest.utterance;
        speechTest.utterance = null;
        current.onend();
      }
      if (speechTest.utterance) throw new Error('Speech did not finish');
      return speechTest.calls.map(([text]) => text).join(' ');
    });

    await page.goto(address + '/index.html#pokedex');
    const first = page.locator('.dex-card').filter({ has: page.getByRole('button', { name: /^Weedle, show/ }) });
    await first.getByRole('button', { name: /^Weedle, show/ }).click();
    const player = first.locator(controls).first();
    const play = player.getByRole('button', { name: 'Read Aloud', exact: true });
    assert.deepEqual(await spoken(), []);
    assert.ok((await play.boundingBox()).height >= 44);
    const speed = player.getByRole('combobox', { name: 'Speed' });
    assert.deepEqual(await speed.locator('option').allTextContents(), ['0.75×', '1×', '1.25×', '1.5×']);
    assert.equal(await speed.inputValue(), '1');
    if (width === 390) await play.tap();
    else await play.press('Enter');
    assert.deepEqual((await spoken())[0], ['Where to get Weedle', 1, 'Local English']);
    await page.evaluate(() => speechTest.utterance.onboundary({ name: 'word', charIndex: 6 }));
    await player.getByRole('button', { name: 'Pause', exact: true }).click();
    assert.equal(await page.evaluate(() => speechTest.utterance), null);
    await speed.selectOption('0.75');
    await player.getByRole('button', { name: 'Resume', exact: true }).click();
    assert.deepEqual((await spoken()).at(-1), ['to get Weedle', 0.75, 'Local English']);
    await speed.selectOption('1.25');
    assert.deepEqual((await spoken()).at(-1), ['to get Weedle', 1.25, 'Local English']);
    await player.getByRole('button', { name: 'Restart', exact: true }).click();
    assert.deepEqual((await spoken()).at(-1), ['Where to get Weedle', 1.25, 'Local English']);
    await player.getByRole('button', { name: 'Stop', exact: true }).click();
    assert.equal(await page.evaluate(() => speechTest.utterance), null);
    assert.equal(await player.getByRole('status').textContent(), 'Playback stopped.');
    await speed.selectOption('1.5');
    await play.click();
    const second = page.locator('.dex-card').filter({ has: page.getByRole('button', { name: /^Kakuna, show/ }) });
    await second.getByRole('button', { name: /^Kakuna, show/ }).click();
    assert.equal(await page.evaluate(() => speechTest.utterance), null);
    await second.getByRole('button', { name: 'Read Aloud', exact: true }).first().click();
    assert.deepEqual((await spoken()).at(-1), ['Where to get Kakuna', 1.5, 'Local English']);
    const dexText = await complete();
    assert.match(dexText, /Evolve Weedle|Magenta Sector 9/i);
    assert.doesNotMatch(dexText, /Read Aloud|BASE STAT TOTAL|Open HOME checklist/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

    // A future entry mounts automatically, and hidden/private fragments stay silent.
    await page.evaluate(() => {
      const entry = document.createElement('article');
      entry.id = 'new-guide-entry';
      entry.dataset.atlasReadAloud = '';
      entry.innerHTML = '<h3>New route.</h3><p>Head north.</p><p hidden>Hidden directions.</p>' +
        '<p style="display:none">CSS hidden.</p><p data-read-aloud-skip>Private notes.</p>' +
        '<nav>Navigation labels.</nav><button>Unrelated action.</button>' +
        '<details><summary>Extra</summary><p>Closed disclosure.</p></details>';
      document.querySelector('#pokedex').append(entry);
      speechTest.calls.length = 0;
    });
    const newEntry = page.locator('#new-guide-entry');
    await newEntry.getByRole('button', { name: 'Read Aloud', exact: true }).click();
    assert.equal(await complete(), 'New route. Head north.');
    await page.evaluate(() => { speechTest.voices = [{ lang: 'en', localService: false }]; });
    await newEntry.getByRole('button', { name: 'Read Aloud', exact: true }).click();
    assert.match(await newEntry.getByRole('status').textContent(), /No English device voice/);
    assert.equal(await page.evaluate(() => speechTest.utterance), null);

    for (const view of ['rewards', 'battles']) {
      await page.goto(address + '/index.html#' + view);
      await page.locator('#' + view + ' ' + controls + ':visible').first().waitFor();
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1), view + ' width');
    }
    await page.goto(address + '/walkthrough.html#mission-1');
    assert.ok(await page.locator('#mission-1').locator(controls).count());
    await page.goto(address + '/alphas.html');
    await page.locator('[data-alpha-national]').first().waitFor();
    assert.ok(await page.locator('[data-alpha-national]').first().locator(controls).isVisible());
    await page.goto(address + '/atlas-explorer.html');
    await page.locator('#aeViewport img').first().waitFor();
    assert.equal(await page.locator('#aeSelected').locator(controls).count(), 0);
    assert.equal(await page.locator('#aeCollectibleDetail + ' + controls).count(), 0);
    await page.locator('#aeCollectibleDirectory:not([open]) > summary').click();
    await page.locator('#aeCollectibleResults button[data-collectible-id]:visible').first().click();
    await page.locator('#aeCollectibleDetail + ' + controls).getByRole('button', { name: 'Read Aloud', exact: true }).click();
    assert.doesNotMatch(await complete(), /Original checklist ID|already collected/i);
    assert.equal(await page.locator('#aeViewport').locator(controls).count(), 0);
    await page.goto(address + '/journey.html#journey-dlc-14');
    await page.waitForFunction(() => {
      const top = document.getElementById('journey-dlc-14')?.getBoundingClientRect().top;
      return top >= -20 && top < 160;
    });
    await page.goto(address + '/feedback.html');
    assert.equal(await page.locator(controls).count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Read Aloud behavior and guide integration passed at ' + width + 'px.');
  }
} finally {
  await browser?.close();
  server?.kill();
}
