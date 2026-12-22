import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { chromium, devices } from 'playwright';
import { writeFileSync } from 'node:fs';

const suppliedURL = process.env.ATLAS_TEST_URL;
const server = suppliedURL ? null : spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1']);
// Drain the child server's bounded stderr pipe: HTTP request logs must not block
// serving additional guide pages as the regression suite grows. Keep a diagnostic tail.
let serverLog = '';
server?.stderr.on('data', chunk => { serverLog = (serverLog + chunk.toString()).slice(-16000); });
const address = suppliedURL || 'http://127.0.0.1:' + (await once(server.stdout, 'data'))[0].toString().match(/port (\d+)/)[1];
server?.stdout.resume();
let browser;
const controls = '[data-atlas-speech-controls]';
const accessDialog = page => page.getByRole('dialog', { name: 'Accessibility' });
const openAccess = async page => {
  await page.getByRole('button', { name: 'Accessibility settings' }).click();
  return accessDialog(page);
};
const closeAccess = page => accessDialog(page).getByRole('button', {name: 'Close accessibility settings'}).click();
async function setReaderSpeed(page, value) {
  const settings = await openAccess(page);
  await settings.getByRole('combobox', {name: 'Speed'}).selectOption(value);
  await closeAccess(page);
}
const browserBinary = process.env.ATLAS_CHROMIUM || execFileSync('which', ['google-chrome'], { encoding: 'utf8' }).trim();

try {
  browser = await chromium.launch({ executablePath: browserBinary, ignoreDefaultArgs: ['--mute-audio'] });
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
      const alternate = { lang: 'en-US', localService: true, name: 'Alternate English voice with a very long device name' };
      const remote = { lang: 'en', localService: false, default: true, name: 'Remote voice' };
      const speech = window.speechTest = { voices: [], voiceReads: 0, calls: [], utterance: null };
      const events = new EventTarget();
      window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => { speech.voiceReads++; return speech.voices; },
        addEventListener: events.addEventListener.bind(events),
        loadVoices() { speech.voices = [remote, device, alternate]; events.dispatchEvent(new Event('voiceschanged')); },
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
    assert.ok(await page.evaluate(() => speechTest.voiceReads > 0));
    await page.evaluate(() => speechSynthesis.loadVoices());
    assert.deepEqual(await spoken(), []);
    assert.ok((await play.boundingBox()).height >= 44);
    assert.deepEqual(await player.getByRole('button').allTextContents().then(list => list.map(text => text.trim())), ['🔊 Read Aloud']);
    assert.equal(await player.getByRole('combobox').count(), 0);
    const settings = await openAccess(page);
    const speed = settings.getByRole('combobox', { name: 'Speed' });
    assert.deepEqual(await speed.locator('option').allTextContents(), ['0.75×', '1×', '1.25×', '1.5×']);
    assert.equal(await speed.inputValue(), '1');
    await closeAccess(page);
    if (width === 390) await play.tap();
    else await play.press('Enter');
    assert.deepEqual((await spoken())[0], ['Where to get Weedle', 1, 'Local English']);
    await page.evaluate(() => speechTest.utterance.onboundary({ name: 'word', charIndex: 6 }));
    await player.getByRole('button', { name: 'Pause', exact: true }).click();
    assert.equal(await page.evaluate(() => speechTest.utterance), null);
    const pausedSettings = await openAccess(page);
    assert.equal(await pausedSettings.getByRole('button', {name: 'Test Voice'}).isDisabled(), true);
    await pausedSettings.getByRole('combobox', {name: 'Line spacing'}).selectOption('roomy');
    await pausedSettings.getByRole('combobox', {name: 'Line spacing'}).selectOption('default');
    await pausedSettings.getByRole('combobox', {name: 'Speed'}).selectOption('0.75');
    await closeAccess(page);
    await player.getByRole('button', { name: 'Resume', exact: true }).click();
    assert.deepEqual((await spoken()).at(-1), ['to get Weedle', 0.75, 'Local English']);
    const playingSettings = await openAccess(page);
    assert.equal(await playingSettings.getByRole('button', {name: 'Test Voice'}).isDisabled(), true);
    const beforeTextPreference = (await spoken()).length;
    await playingSettings.getByRole('combobox', {name: 'Text size'}).selectOption('large');
    await playingSettings.getByRole('combobox', {name: 'Text size'}).selectOption('default');
    assert.equal((await spoken()).length, beforeTextPreference);
    await playingSettings.getByRole('combobox', {name: 'Speed'}).selectOption('1.25');
    await closeAccess(page);
    assert.deepEqual((await spoken()).at(-1), ['to get Weedle', 1.25, 'Local English']);
    await player.getByRole('button', { name: 'Restart', exact: true }).click();
    assert.deepEqual((await spoken()).at(-1), ['Where to get Weedle', 1.25, 'Local English']);
    await player.getByRole('button', { name: 'Stop', exact: true }).click();
    assert.equal(await page.evaluate(() => speechTest.utterance), null);
    assert.equal(await player.getByRole('status').textContent(), 'Playback stopped.');
    await setReaderSpeed(page, '1.5');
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


    // New catch copy is visible in the original card and read by the existing player.
    const staryu = page.locator('#dex-base-36');
    await staryu.locator('.dex-toggle').click();
    const brief = staryu.locator('[data-atlas-catch-brief="36"]');
    assert.ok(await brief.isVisible());
    assert.match(await brief.innerText(), /8 pm to 4 am/);
    await page.evaluate(() => { speechTest.calls.length = 0; });
    await staryu.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first().click();
    const catchText = await complete();
    assert.match(catchText, /Check the water around the island/);
    assert.match(catchText, /follow the lower canal path east/);
    assert.doesNotMatch(catchText, /BASE STAT TOTAL/);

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
    const voiceSettings = await openAccess(page);
    const sample = voiceSettings.getByRole('button', {name: 'Test Voice'});
    await sample.click();
    assert.match(await complete(), /This is Lumiose Atlas/);
    const voicePicker = voiceSettings.getByRole('combobox', {name: 'Voice'});
    const alternateLabel = 'Alternate English voice with a very long device name (en-US)';
    assert.deepEqual(await voicePicker.locator('option').allTextContents(), ['Automatic', 'Local English (en-GB)', alternateLabel]);
    await voicePicker.selectOption({label: alternateLabel});
    const selectedVoice = await voicePicker.inputValue();
    await voiceSettings.getByRole('combobox', {name: 'Speed'}).selectOption('1.25');
    await sample.click();
    assert.equal((await spoken()).at(-1)[2], 'Alternate English voice with a very long device name');
    await complete();
    await closeAccess(page);
    await page.reload();
    await page.evaluate(() => speechSynthesis.loadVoices());
    const reloadSettings = await openAccess(page);
    const reloadedPicker = reloadSettings.getByRole('combobox', {name: 'Voice'});
    assert.equal(await reloadedPicker.inputValue(), selectedVoice);
    await reloadedPicker.selectOption('');
    await closeAccess(page);
    await page.goto(address + '/walkthrough.html#mission-6');
    const accessButton = page.getByRole('button', { name: 'Accessibility settings' });
    const box = page.getByRole('dialog', { name: 'Accessibility' });
    // The root and Workspace editions mount different action surfaces.
    assert.ok(await accessButton.isVisible());
    await page.goto(address + (suppliedURL ? '' : '/workspace-v48/dist') + '/walkthrough.html#mission-6');
    const dock = page.locator('.atlas-tools');
    const beforeSize = await page.locator('#mission-6 li').first().evaluate(el => getComputedStyle(el).fontSize);
    await dock.locator('[data-atlas-share]').waitFor({state: 'visible'});
    await dock.getByRole('button', {name: 'Search Atlas'}).waitFor({state: 'visible'});
    assert.ok(await dock.getByRole('button', {name: 'Accessibility settings'}).isVisible());
    assert.ok(await dock.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
    await accessButton.click();
    await box.getByRole('combobox', { name: 'Text size' }).selectOption('larger');
    await box.getByRole('combobox', { name: 'Line spacing' }).selectOption('roomy');
    await box.getByRole('combobox', { name: 'Speed' }).selectOption('1.25');
    assert.ok(parseFloat(await page.locator('#mission-6 li').first().evaluate(el => getComputedStyle(el).fontSize)) > parseFloat(beforeSize));
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1));
    await page.keyboard.press('Escape');
    assert.ok(await accessButton.evaluate(el => el === document.activeElement));
    assert.ok((await page.url()).endsWith('#mission-6'));
    await page.reload();
    await accessButton.click();
    assert.equal(await box.getByRole('combobox', { name: 'Text size' }).inputValue(), 'larger');
    assert.equal(await box.getByRole('combobox', { name: 'Speed' }).inputValue(), '1.25');
    await box.getByRole('button', { name: 'Reset settings' }).click();
    assert.equal(await box.getByRole('combobox', { name: 'Text size' }).inputValue(), 'default');
    await box.getByRole('button', { name: 'Close accessibility settings' }).click();

    for (const view of ['rewards', 'battles']) {
      await page.goto(address + '/index.html#' + view);
      await page.locator('#' + view + ' ' + controls + ':visible').first().waitFor();
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1), view + ' width');
    }
    await page.goto(address + '/walkthrough.html#mission-1');
    assert.ok(await page.locator('#mission-1').locator(controls).count());
    for (const [url, missionSelector] of [
      ['/index.html#walkthrough:mission-4', '#mission-4'],
      ['/walkthrough.html#mission-4', '#mission-4'],
      ['/journey.html#journey-mission-4', '#journey-mission-4'],
    ]) {
      await page.goto(address + url);
      const mission = page.locator(missionSelector);
      console.log('Checking mission ' + url + ' at ' + width + 'px');
      await mission.waitFor({ state: 'visible' });
      if (await mission.locator('button[data-expand="4"][aria-expanded="false"]').isVisible()) {
        await mission.locator('button[data-expand="4"]').click();
      }
      const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
      if (await disclosure.isVisible()) await disclosure.click();
      const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
      await playMission.waitFor();
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      const plan = mission.locator('[data-mission-battle="4"]');
      assert.ok(await plan.isVisible());
      assert.equal(await plan.locator('img').count(), 7);
      if (width === 390) await playMission.tap();
      else await playMission.press('Enter');
      const transcript = await complete();
      assert.match(transcript, /Thunder Shock against Slowpoke.*again against Pidgey.*After Pidgey faints, switch to Bunnelby.*Mud Shot against Pikachu.*540 Pokédollars.*Rank Y/is);
      assert.match(transcript, /Zach’s team in order.*Thunder Wave.*Erica.*Daniel.*Jean/is);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
    }
    for (const [url, missionSelector] of [
      ['/index.html#walkthrough:mission-5', '#mission-5'],
      ['/walkthrough.html#mission-5', '#mission-5'],
      ['/journey.html#journey-mission-5', '#journey-mission-5'],
    ]) {
      await page.goto(address + url);
      const mission = page.locator(missionSelector);
      console.log('Checking mission ' + url + ' at ' + width + 'px');
      await mission.waitFor({ state: 'visible' });
      if (await mission.locator('button[data-expand="5"][aria-expanded="false"]').isVisible()) {
        await mission.locator('button[data-expand="5"]').click();
      }
      const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
      if (await disclosure.isVisible()) await disclosure.click();
      const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
      await playMission.waitFor();
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      const plan = mission.locator('[data-mission-battle="5"]');
      assert.ok(await plan.isVisible());
      assert.equal(await plan.locator('img').count(), 8);
      if (width === 390) await playMission.tap();
      else await playMission.press('Enter');
      const transcript = await complete();
      assert.match(transcript, /Fletchling with Peck against Josée.*request 002 first.*Heracross with Rock Smash.*Alpha Bunnelby.*Sableye.*Bunnelby with Mud Shot against Emma’s Mareep/is);
      assert.match(transcript, /Machop, level 10.*Meditite, level 11.*528 Pokédollars.*Mareep, level 15.*900 Pokédollars/is);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
    }

    // The revised team advice must remain in the same visible, spoken walkthrough.
    await page.goto(address + '/index.html#walkthrough:mission-33');
    const tyranitar = page.locator('#mission-33');
    if (await tyranitar.locator('button[data-expand="33"][aria-expanded="false"]').isVisible()) {
      await tyranitar.locator('button[data-expand="33"]').click();
    }
    await tyranitar.locator('[data-mission-battle="33"]').waitFor();
    await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
    const playTyranitar = tyranitar.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
    if (width === 390) await playTyranitar.tap();
    else await playTyranitar.press('Enter');
    assert.match(await complete(), /Start with a Fighting move you already have.*Aura Sphere.*Alpha Heracross is a chance spawn.*not a requirement/is);

    await page.goto(address + '/index.html#walkthrough:mission-34');
    const starmieMission = page.locator('#mission-34');
    if (await starmieMission.locator('button[data-expand="34"][aria-expanded="false"]').isVisible()) {
      await starmieMission.locator('button[data-expand="34"]').click();
    }
    await starmieMission.locator('[data-mission-battle="34"]').waitFor();
    await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
    const playStarmie = starmieMission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
    if (width === 390) await playStarmie.tap();
    else await playStarmie.press('Enter');
    assert.match(await complete(), /With Victreebel, open with Energy Ball from range.*wait for Hydro Pump to end.*land Power Whip while it recovers/is);

    // AT-350: the same visible and spoken battle advice on every guide surface.
    for (const number of [6,7]) {
      for (const [url, missionSelector] of [
        ['/index.html#walkthrough:mission-' + number, '#mission-' + number],
        ['/walkthrough.html#mission-' + number, '#mission-' + number],
        ['/journey.html#journey-mission-' + number, '#journey-mission-' + number],
      ]) {
        await page.goto(address + url);
        const mission = page.locator(missionSelector);
        console.log('Checking mission ' + url + ' at ' + width + 'px');
        await mission.waitFor({ state: 'visible' });
        const expand = mission.locator('button[data-expand="' + number + '"][aria-expanded="false"]');
        if (await expand.isVisible()) await expand.click();
        const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
        if (await disclosure.isVisible()) await disclosure.click();
        const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
        await playMission.waitFor();
        await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
        const plan = mission.locator('[data-mission-battle="' + number + '"]');
        assert.ok(await plan.isVisible());
        assert.equal(await plan.locator('img').count(), 5);
        if (number === 7) {
          const promotion = mission.locator('[data-mission-battle="7-promotion"]');
          assert.ok(await promotion.isVisible());
          assert.equal(await promotion.locator('img').count(), 6);
        }
        if (width === 390) await playMission.tap();
        else await playMission.press('Enter');
        const transcript = await complete();
        if (number === 6) {
          assert.match(transcript, /Poison Sting against Spritzee and Swirlix.*switch to Binacle.*Rock Throw against Vivillon.*960 Pokédollars.*Rank X/is);
          assert.match(transcript, /3,000 Ticket Points.*Spritzee, level 15.*Swirlix, level 15.*Vivillon, level 16/is);
        } else {
          assert.match(transcript, /Fletchinder with Ember against Spinarak.*Fairy Wind for Sableye and Scraggy.*952 Pokédollars.*4,000 Ticket Points.*Ember against Venipede and Roselia.*Bite against Kadabra.*Rock Smash against Furfrou.*1,260 Pokédollars.*Rank W/is);
          assert.match(transcript, /Sources disagree whether Roselia or Kadabra comes out second/is);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
      }
    }

    // AT-350: check the complete spoken instructions for both promotion and boss encounters.
    for (const number of [8,9]) {
      for (const [url, missionSelector] of [
        ['/index.html#walkthrough:mission-' + number, '#mission-' + number],
        ['/walkthrough.html#mission-' + number, '#mission-' + number],
        ['/journey.html#journey-mission-' + number, '#journey-mission-' + number],
      ]) {
        await page.goto(address + url);
        const mission = page.locator(missionSelector);
        console.log('Checking mission ' + url + ' at ' + width + 'px');
        await mission.waitFor({ state: 'visible' });
        const expand = mission.locator('button[data-expand="' + number + '"][aria-expanded="false"]');
        if (await expand.isVisible()) await expand.click();
        const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
        if (await disclosure.isVisible()) await disclosure.click();
        const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
        await playMission.waitFor();
        await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
        const plan = mission.locator('[data-mission-battle="' + number + '"]');
        assert.ok(await plan.isVisible());
        assert.equal(await plan.locator('img').count(), number === 8 ? 5 : 3);
        if (number === 8) {
          const promotion = mission.locator('[data-mission-battle="8-promotion"]');
          assert.ok(await promotion.isVisible());
          assert.equal(await promotion.locator('img').count(), 4);
        }
        if (width === 390) await playMission.tap();
        else await playMission.press('Enter');
        const transcript = await complete();
        if (number === 8) {
          assert.match(transcript, /Thunder Shock against Clauncher.*Rock Throw against Vanillite.*Flaaffy back for Staryu.*1,288 Pokédollars.*5,000 Ticket Points.*Wing Attack or Ember against Simisage.*Thunder Shock against Simipour.*Rock Throw against Simisear.*1,440 Pokédollars.*Rank V/is);
          assert.match(transcript, /Each opponent can use Plus Protect/is);
        } else {
          assert.match(transcript, /AZ’s borrowed Lucario, not your own party.*Aura Sphere and Rock Smash.*Mega Power orbs.*right stick.*Mega Evolve Lucario.*Dark Pulse.*Absolite.*level 30 Absol/is);
          assert.match(transcript, /Rogue Mega Absol, level 25, Dark.*Borrowed Lucario, Fighting and Steel/is);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
      }
    }

    // AT-350: verify that all Mission 10 encounters and the Slowbro plan are spoken.
    for (const number of [10,11]) {
      for (const [url, missionSelector] of [
        ['/index.html#walkthrough:mission-' + number, '#mission-' + number],
        ['/walkthrough.html#mission-' + number, '#mission-' + number],
        ['/journey.html#journey-mission-' + number, '#journey-mission-' + number],
      ]) {
        await page.goto(address + url);
        const mission = page.locator(missionSelector);
        console.log('Checking mission ' + url + ' at ' + width + 'px');
        await mission.waitFor({ state: 'visible' });
        const expand = mission.locator('button[data-expand="' + number + '"][aria-expanded="false"]');
        if (await expand.isVisible()) await expand.click();
        const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
        if (await disclosure.isVisible()) await disclosure.click();
        const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
        await playMission.waitFor();
        await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
        const plans = number === 10 ? [['10',5],['10-security',2],['10-promotion',4],['10-zygarde',2]] : [['11',3]];
        for (const [id,count] of plans) {
          const plan = mission.locator('[data-mission-battle="' + id + '"]');
          assert.ok(await plan.isVisible(), url + ' ' + id);
          assert.equal(await plan.locator('img').count(), count);
        }
        if (width === 390) await playMission.tap();
        else await playMission.press('Enter');
        const transcript = await complete();
        if (number === 10) {
          assert.match(transcript, /Give Absol its Absolite.*Diggersby against Manectric.*1,560 Pokédollars.*both level 30 Dedenne.*6,000 Ticket Points.*Bubble Beam against Houndoom.*Thunder Shock against Sharpedo.*Brick Break against Buneary and Mega Drampa.*2,048 Pokédollars.*Rank F.*TM051 Safeguard.*Complete Missions 11, 12 and 13 first.*Vanillite with Icy Wind against level 33 Zygarde.*mysterious Pebble/is);
        } else {
          assert.match(transcript, /Heracross with Bug Buzz.*special attacks against Mega Slowbro.*Mega Power orbs.*Water Pulse, Psybeam and the water tornadoes.*Slowbronite/is);
          assert.match(transcript, /Rogue Mega Slowbro, level 34.*Bug Buzz at level 30/is);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
      }
    }

    // AT-350: verify the access battle and both Rogue Mega plans are spoken.
    for (const number of [12,13]) {
      for (const [url, missionSelector] of [
        ['/index.html#walkthrough:mission-' + number, '#mission-' + number],
        ['/walkthrough.html#mission-' + number, '#mission-' + number],
        ['/journey.html#journey-mission-' + number, '#journey-mission-' + number],
      ]) {
        await page.goto(address + url);
        const mission = page.locator(missionSelector);
        console.log('Checking mission ' + url + ' at ' + width + 'px');
        await mission.waitFor({ state: 'visible' });
        const expand = mission.locator('button[data-expand="' + number + '"][aria-expanded="false"]');
        if (await expand.isVisible()) await expand.click();
        const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
        if (await disclosure.isVisible()) await disclosure.click();
        const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
        await playMission.waitFor();
        await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
        const plans = number === 12 ? [['12-access',4],['12',1]] : [['13',3]];
        for (const [id,count] of plans) {
          const plan = mission.locator('[data-mission-battle="' + id + '"]');
          assert.ok(await plan.isVisible(), url + ' ' + id);
          assert.equal(await plan.locator('img').count(), count);
        }
        if (width === 390) await playMission.tap();
        else await playMission.press('Enter');
        const transcript = await complete();
        if (number === 12) {
          assert.match(transcript, /Mud Shot against Tynamo.*Bubble Beam against Numel.*1,536 Pokédollars.*opens the scaffolding route.*Bubble Beam against level 34 Mega Camerupt.*four times damage.*Mega Power orbs.*Earth Power.*Cameruptite/is);
        } else {
          assert.match(transcript, /Fletchinder with Ember, Flame Wheel or Wing Attack against level 34 Mega Victreebel.*poison pools.*Antidotes.*Victreebelite/is);
          assert.match(transcript, /you do not have to complete Mission 12 before Mission 13/is);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
      }
    }

    // AT-350: Mission 14 — four battles in the spoken route.
    for (const [url, missionSelector] of [
      ['/index.html#walkthrough:mission-14', '#mission-14'],
      ['/walkthrough.html#mission-14', '#mission-14'],
      ['/journey.html#journey-mission-14', '#journey-mission-14'],
    ]) {
      await page.goto(address + url);
      const mission = page.locator(missionSelector);
      console.log('Checking mission ' + url + ' at ' + width + 'px');
      await mission.waitFor({ state: 'visible' });
      const expand = mission.locator('button[data-expand="14"][aria-expanded="false"]');
      if (await expand.isVisible()) await expand.click();
      const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
      if (await disclosure.isVisible()) await disclosure.click();
      const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
      await playMission.waitFor();
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      for (const [id,count] of [['14',5],['14-mani',4],['14-tarragon',4],['14-promotion',6]]) {
        const plan = mission.locator('[data-mission-battle="' + id + '"]');
        assert.ok(await plan.isVisible(), url + ' ' + id);
        assert.equal(await plan.locator('img').count(), count);
      }
      if (width === 390) await playMission.tap();
      else await playMission.press('Enter');
      const transcript = await complete();
      assert.match(transcript, /Psybeam against Ariados.*Dazzling Gleam against Sableye and Scraggy.*1,848 Pokédollars.*32,000 Ticket Points.*Rock Slide against Emolga.*1,680 Pokédollars.*Bubble Beam against Hippowdon, Diggersby and Mega Excadrill.*2,368 Pokédollars.*Dig or Bulldoze against Heliolisk, Ampharos and Mega Eelektross.*2,808 Pokédollars.*TM066 Volt Switch.*Autographed Plush/is);
      assert.match(transcript, /Ordinary Levitate is not active.*Ground moves work/is);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
    }

    // AT-350: Mission 15 preparation plus each of the three Rogue Mega battles.
    for (const number of [15,16,17,18]) {
      for (const [url, missionSelector] of [
        ['/index.html#walkthrough:mission-' + number, '#mission-' + number],
        ['/walkthrough.html#mission-' + number, '#mission-' + number],
        ['/journey.html#journey-mission-' + number, '#journey-mission-' + number],
      ]) {
        await page.goto(address + url);
        const mission = page.locator(missionSelector);
        console.log('Checking mission ' + url + ' at ' + width + 'px');
        await mission.waitFor({ state: 'visible' });
        const expand = mission.locator('button[data-expand="' + number + '"][aria-expanded="false"]');
        if (await expand.isVisible()) await expand.click();
        const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
        if (await disclosure.isVisible()) await disclosure.click();
        const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
        await playMission.waitFor();
        await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
        const id = number === 15 ? '15-prep' : String(number);
        const plan = mission.locator('[data-mission-battle="' + id + '"]');
        assert.ok(await plan.isVisible(), url + ' ' + id);
        assert.equal(await plan.locator('img').count(), number === 18 ? 2 : 4);
        if (width === 390) await playMission.tap();
        else await playMission.press('Enter');
        const transcript = await complete();
        if (number === 15) assert.match(transcript, /no separate boss battle in Mission 15.*three level 41 Rogue Mega battles.*Talonflame for Beedrill, Ampharos for Hawlucha and Mega Absol for Banette.*level 35 for Ice Beam.*Missions 16, 17 and 18 in any order/is);
        if (number === 16) assert.match(transcript, /Talonflame with Air Slash or Flame Wheel against level 41 Mega Beedrill.*Mega Camerupt with Lava Plume.*Pin Missile volleys.*Beedrillite.*web bridges.*level 7 summoned/is);
        if (number === 17) assert.match(transcript, /Ampharos with Thunderbolt against level 41 Mega Hawlucha.*charged Flying Press attack.*Hawluchanite.*Holovator.*scaffold.*Ampharosite comes from Mission 23.*Slowbronite from Mission 11/is);
        if (number === 18) assert.match(transcript, /Mega Absol with Night Slash and Knock Off against level 41 Mega Banette.*lack of a small overhead health bar.*Banettite.*Double Team.*Phantom Force.*Shadow Claw/is);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
      }
    }

    // AT-350: Mission 19 — every encounter spoken in route order.
    for (const [url, missionSelector] of [
      ['/index.html#walkthrough:mission-19', '#mission-19'],
      ['/walkthrough.html#mission-19', '#mission-19'],
      ['/journey.html#journey-mission-19', '#journey-mission-19'],
    ]) {
      await page.goto(address + url);
      const mission = page.locator(missionSelector);
      console.log('Checking mission ' + url + ' at ' + width + 'px');
      await mission.waitFor({ state: 'visible' });
      const expand = mission.locator('button[data-expand="19"][aria-expanded="false"]');
      if (await expand.isVisible()) await expand.click();
      const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
      if (await disclosure.isVisible()) await disclosure.click();
      const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
      await playMission.waitFor();
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      for (const [id,count] of [['19',4],['19-canari',6],['19-fountain',1],['19-klefki',1],['19-gwynn',4],['19-promotion',6]]) {
        const plan = mission.locator('[data-mission-battle="' + id + '"]');
        assert.ok(await plan.isVisible(), url + ' ' + id);
        assert.equal(await plan.locator('img').count(), count);
      }
      if (width === 390) await playMission.tap();
      else await playMission.press('Enter');
      const transcript = await complete();
      assert.match(transcript, /35,000 Ticket Points.*Psychic against Machoke.*Dazzling Gleam against Medicham.*Drill Run against Heliolisk, Ampharos and Mega Eelektross.*3,168 Pokédollars.*Equip Ice Beam.*10 Ultra Balls.*mandatory capture.*Mega Absol with Night Slash and Knock Off against Banette, Gourgeist and Mega Chandelure.*2,880 Pokédollars.*Air Slash against Heracross.*Psychic against Machamp and Mega Falinks.*3,384 Pokédollars.*TM011 Bulk Up.*Performance Sneakers/is);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
    }

    // AT-350: Mission 20 — five trainer battles and both cleanup tasks, in spoken order.
    for (const [url, missionSelector] of [
      ['/index.html#walkthrough:mission-20', '#mission-20'],
      ['/walkthrough.html#mission-20', '#mission-20'],
      ['/journey.html#journey-mission-20', '#journey-mission-20'],
    ]) {
      await page.goto(address + url);
      const mission = page.locator(missionSelector);
      await mission.waitFor({ state: 'visible' });
      const expand = mission.locator('button[data-expand="20"][aria-expanded="false"]');
      if (await expand.isVisible()) await expand.click();
      const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
      if (await disclosure.isVisible()) await disclosure.click();
      const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
      await playMission.waitFor();
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      for (const [id,count] of [["20-grunt",3],["20-philippe",5],["20-ghosts",3],["20-crystals",0],["20-sbc",6],["20-safety",3]]) {
        const plan = mission.locator('[data-mission-battle="' + id + '"]');
        assert.ok(await plan.isVisible(), url + ' ' + id);
        assert.equal(await plan.locator('img').count(), count);
      }
      if (width === 390) await playMission.tap();
      else await playMission.press('Enter');
      const transcript = await complete();
      assert.match(transcript, /Earth Power against Garbodor and Lairon.*2,112 Pokédollars.*Earth Power against Steelix.*3,008 Pokédollars.*Catch them before ending the job.*Two Gengar, level 42 each.*27 Mega Crystals.*TM013 Ice Beam against Gabite and Sliggoo.*without a healing break.*3,196 and 3,264 Pokédollars.*Bubble Beam against Onix.*2,352 Pokédollars.*Rank D remains unchanged/is);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
    }

    // AT-350: Missions 21–23 — each battle's spoken plan matches all guide views.
    for (const number of [21,22,23]) {
      for (const [url,missionSelector] of [
        ['/index.html#walkthrough:mission-' + number, '#mission-' + number],
        ['/walkthrough.html#mission-' + number, '#mission-' + number],
        ['/journey.html#journey-mission-' + number, '#journey-mission-' + number],
      ]) {
        await page.goto(address + url);
        const mission = page.locator(missionSelector);
        await mission.waitFor({ state: 'visible' });
        const expand = mission.locator('button[data-expand="' + number + '"][aria-expanded="false"]');
        if (await expand.isVisible()) await expand.click();
        const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
        if (await disclosure.isVisible()) await disclosure.click();
        const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
        await playMission.waitFor();
        await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
        for (const [id,count] of number === 21 ? [['21',3]] : number === 22 ? [['22',3]] : [['23-gwynn',5],['23',3]]) {
          const plan = mission.locator('[data-mission-battle="' + id + '"]');
          assert.ok(await plan.isVisible(), url + ' ' + id);
          assert.equal(await plan.locator('img').count(), count);
        }
        if (width === 390) await playMission.tap();
        else await playMission.press('Enter');
        const transcript = await complete();
        if (number === 21) assert.match(transcript,/Earth Power or Lava Plume against level 48 Mega Mawile.*Mawilite.*Roto-Glide across the gap.*tracking orbs/is);
        if (number === 22) assert.match(transcript,/Psychic or Dazzling Gleam against level 48 Mega Barbaracle.*Rock and Fighting, not Rock and Water.*Grass is only twice effective.*Electric is neutral.*Barbaracite.*Summoned Binacle, level 23.*four times damage.*Fire move on the ice block.*punch barrage/is);
        if (number === 23) assert.match(transcript,/Mega Absol with Night Slash and Knock Off.*3,008 Pokédollars.*Banette, level 45.*Gourgeist, level 46.*Gengar, level 46.*Chandelure, level 47.*Phantump.*Holovator.*scaffolding.*Toxic Spikes.*Drill Run or Earthquake against level 48 Mega Ampharos.*Ampharosite.*resume Mission 20/is);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
      }
    }

    // AT-350: Missions 24–25 — battle guidance and the Hotel Z handoff in spoken order.
    for (const number of [24,25]) {
      for (const [url,missionSelector] of [
        ['/index.html#walkthrough:mission-' + number, '#mission-' + number],
        ['/walkthrough.html#mission-' + number, '#mission-' + number],
        ['/journey.html#journey-mission-' + number, '#journey-mission-' + number],
      ]) {
        await page.goto(address + url);
        const mission = page.locator(missionSelector);
        await mission.waitFor({ state: 'visible' });
        const expand = mission.locator('button[data-expand="' + number + '"][aria-expanded="false"]');
        if (await expand.isVisible()) await expand.click();
        const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
        if (await disclosure.isVisible()) await disclosure.click();
        const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
        await playMission.waitFor();
        await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
        for (const [id,count] of number === 24 ? [['24',7]] : [['25-lida',6],['25-naveen',6]]) {
          const plan = mission.locator('[data-mission-battle="' + id + '"]');
          assert.ok(await plan.isVisible(), url + ' ' + id);
          assert.equal(await plan.locator('img').count(), count);
        }
        if (width === 390) await playMission.tap();
        else await playMission.press('Enter');
        const transcript = await complete();
        if (number === 24) assert.match(transcript,/38,000 Ticket Points.*Drill Run against Arbok.*Thunderbolt against Gyarados.*Air Slash against Roserade and Mega Scolipede.*3,744 Pokédollars.*Ground is neutral.*Return to Hotel Z.*following morning/is);
        if (number === 25) assert.match(transcript,/Thunderbolt against Clawitzer and Staryu.*Power Gem against Emolga and Vanillish.*2,688 Pokédollars.*Heal and change your party first.*Air Slash against Ariados.*Dazzling Gleam or Moonblast against Sableye, Krookodile and Mega Scrafty.*2,800 Pokédollars.*Fairy deals four times damage.*Rank C remains unchanged/is);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
      }
    }

    // AT-350: the optional Pichu route must be read aloud in all mission views.
    for (const [url, missionSelector] of [
      ['/index.html#walkthrough:mission-3', '#mission-3'],
      ['/walkthrough.html#mission-3', '#mission-3'],
      ['/journey.html#journey-mission-3', '#journey-mission-3'],
    ]) {
      await page.goto(address + url);
      const mission = page.locator(missionSelector);
      await mission.waitFor({ state: 'visible' });
      const expand = mission.locator('button[data-expand="3"][aria-expanded="false"]');
      if (await expand.isVisible()) await expand.click();
      const disclosure = mission.locator('details.route-index-details:not([open]) > summary');
      if (await disclosure.isVisible()) await disclosure.click();
      const playMission = mission.locator(controls).getByRole('button', { name: 'Read Aloud', exact: true }).first();
      await playMission.waitFor();
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      assert.ok(await mission.locator('[data-owner-route="wz1-pichu"]').isVisible());
      if (width === 390) await playMission.tap();
      else await playMission.press('Enter');
      const transcript = await complete();
      assert.match(transcript, /Turn right and leave through the zone exit.*Turn left outside the zone.*follow the alleyway.*next green Wild Zone 1 gate.*Crouch in the tall grass/is);
      assert.match(transcript, /once the side gate is open.*exact earliest gate unlock is disputed.*return after Mission 4/is);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
    }
    // Read the visible guide, not a second speech-only script.
    for (const [url, card, planSelector, expected] of [
      ['/walkthrough.html#mission-42', '#mission-42', '[data-mission-battle="42"]', /Beat L and heal.*an Ice move.*Core Enforcer.*throw a ball.*catch is guaranteed.*Icy Wind.*Side Mission 120 untouched/is],
      ['/mega-dimension.html#hyper-13', '#hyper-13', '[data-hyperspace-battle="13"]', /Omega Old-Fashioned Donut.*switch away from Water.*Desolate Land blocks Water damage/is],
      ['/side-missions.html#quest-4', '#quest-4', '[data-side-battle="4"]', /Battle preparation.*Sommi.*Moves:/is],
    ]) {
      await page.goto(address + url);
      const entry = page.locator(card);
      const summary = entry.locator('details:not([open]) > summary').first();
      if (await summary.isVisible()) await summary.click();
      const plan = entry.locator(planSelector);
      await plan.waitFor({state:'visible'});
      assert.match(await plan.innerText(), expected);
      const playEntry = entry.locator(controls).getByRole('button', {name:'Read Aloud', exact:true}).first();
      await playEntry.waitFor();
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      if (width === 390) await playEntry.tap(); else await playEntry.press('Enter');
      assert.match(await complete(),expected);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url + ' width');
    }
    await page.goto(address + '/index.html#pokedex');
    for (const [number, cue] of [[41, 'southwest corner of the plaza'], [42, 'An XL Gogoat is enough'], [181, 'an enclosed courtyard on the left'], [87, '20–22'], [89, '62–63'], [90, 'where the Venipede group usually gathers'], [116, 'not a fixed spawn'], [117, 'fixed level'], [134, 'drop right onto the lower roof'], [135, 'Passage Ombrage'], [136, 'stay at least 10 seconds'], [145, 'Restaurant Le Nah'], [146, 'Alpha Dratini'], [147, 'in the rotating pool'], [202, 'sandy patches around the edge'], [204, 'for Jumbo Variety go at night'], [209, 'central stone plinth'], [210, 'Alpha status carries over'], [211, 'Infinite Z-A Royale do not award it'], [216, 'return after the weather clears'], [224, 'central pavilion in Wild Zone 19']]) {
      const card = page.locator('#dex-base-' + number);
      if ((await card.locator('.dex-toggle').getAttribute('aria-expanded')) === 'false') await card.locator('.dex-toggle').click();
      const habitat = card.locator('.dex-location');
      assert.ok((await habitat.innerText()).includes(cue), 'Visible habitat for ' + number);
      const play = habitat.locator(controls).getByRole('button', {name:'Read Aloud', exact:true});
      await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
      if (width === 390) await play.tap(); else await play.press('Enter');
      const transcript = await complete();
      assert.ok(transcript.toLowerCase().includes(cue.toLowerCase()), 'Spoken habitat for ' + number);
      const matchup = habitat.locator('[data-dex-matchups]');
      await matchup.waitFor();
      assert.match(transcript, /Battle matchups/i);
      if (number === 117 || number === 147) {
        const expected = number === 117 ? /four times damage: Water/is : /four times damage: Ice/is;
        assert.match(await matchup.innerText(), expected);
        assert.match(transcript, expected);
        assert.match(transcript, number === 117 ? /Fire moves are strong against: Grass/is : /Immune to: Ground/is);
      }
      await card.locator('.dex-toggle').click();
    }
    await page.locator('[data-dex-source="Hyperspace"]').click();
    const meowth = page.locator('#dex-hyperspace-4');
    await meowth.locator('.dex-toggle').click();
    const hyperHabitat = meowth.locator('.dex-location');
    const hyperMatchup = hyperHabitat.locator('[data-dex-matchups]');
    await hyperMatchup.waitFor();
    assert.match(await hyperMatchup.innerText(), /double damage:\s+Fighting.*Immune to:\s+Ghost/is);
    assert.equal(await meowth.locator('.stat-row').count(), 6);
    assert.match(await hyperHabitat.innerText(), /Alolan Meowth/);
    await page.evaluate(() => { speechSynthesis.loadVoices(); speechTest.calls.length = 0; });
    await hyperHabitat.locator(controls).getByRole('button', {name:'Read Aloud', exact:true}).click();
    assert.match(await complete(), /Battle matchups.*Immune to: Ghost.*non-Mega typing shown/is);
    await meowth.locator('.dex-toggle').click();
    await meowth.locator('.dex-toggle').click();
    assert.equal(await hyperMatchup.count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.goto(address + '/alphas.html');
    await page.locator('[data-alpha-national]').first().waitFor();
    assert.ok(await page.locator('[data-alpha-national]').first().locator(controls).isVisible());
    // Large map page exceeded the 8-second navigation budget twice in CI. Retain full load and all assertions; allow a bounded 30s navigation and verify decoded map pixels.
    await page.goto(address + '/atlas-explorer.html', { timeout: 30000 });
    await page.locator('#aeViewport img').first().waitFor();
    await page.waitForFunction(() => { const image = document.querySelector('#aeViewport img'); return image?.complete && image.naturalWidth > 0; });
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

  for (const profile of [{ viewport: { width: 1366, height: 900 } }, devices['Pixel 7']]) {
    const page = await browser.newPage(profile);
    page.setDefaultTimeout(18000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://raw.githubusercontent.com/**', route => route.abort());
    await page.addInitScript(({ interrupted }) => {
      // Remove the OS voice in one profile and inject a native interruption in
      // the other. Keep the worker, WASM and Web Audio graph real in both.
      window.atlasDeviceCalls = 0;
      if (interrupted) {
        window.SpeechSynthesisUtterance = class {};
        const voice = { lang: 'en-GB', localService: true, name: 'Interrupted device voice', voiceURI: 'fixture:interrupted-voice' };
        Object.defineProperty(window, 'speechSynthesis', { value: {
          getVoices: () => [voice],
          speak(utterance) {
            atlasDeviceCalls++;
            queueMicrotask(() => utterance.onerror({ error: 'interrupted' }));
          },
          cancel() {},
        } });
      } else {
        Object.defineProperty(window, 'speechSynthesis', { value: undefined });
      }
      window.atlasSound = [];
      const original = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const analyser = this.context.createAnalyser();
        this.connect(analyser);
        const event = {
          offset: args[1] || 0, rate: this.playbackRate.value, duration: this.buffer.duration,
          ended: false, peak: 0, buffer: this.buffer,
        };
        atlasSound.push(event);
        const frame = new Float32Array(analyser.fftSize);
        const timer = setInterval(() => {
          analyser.getFloatTimeDomainData(frame);
          for (const value of frame) event.peak = Math.max(event.peak, Math.abs(value));
        }, 16);
        this.addEventListener('ended', () => {
          event.ended = true;
          clearInterval(timer);
        }, { once: true });
        return original.apply(this, args);
      };
    }, { interrupted: Boolean(profile.isMobile) });

    await page.goto(address + '/index.html#pokedex');
    const openCard = async name => {
      const card = page.locator('.dex-card').filter({ has: page.getByRole('button', { name: new RegExp('^' + name + ', show') }) });
      await card.getByRole('button', { name: new RegExp('^' + name + ', show') }).click();
      return card.locator(controls).first();
    };
    const first = await openCard('Weedle');
    assert.equal(await page.evaluate(() => atlasSound.length), 0);
    const audioSettings = await openAccess(page);
    await audioSettings.getByRole('button', {name: 'Test Voice'}).click();
    await page.waitForFunction(() => atlasSound[0]?.peak > 0.008);
    assert.equal(await page.evaluate(() => atlasDeviceCalls), profile.isMobile ? 1 : 0);

    if (!profile.isMobile && process.env.ATLAS_VOICE_PROOF) {
      const sample = await page.evaluate(() => {
        const buffer = atlasSound[0].buffer;
        const wave = new Uint8Array(44 + buffer.length * 2);
        const header = new DataView(wave.buffer);
        for (const [at, label] of [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']]) {
          wave.set(new TextEncoder().encode(label), at);
        }
        for (const [at, value] of [[4, wave.length - 8], [16, 16], [24, buffer.sampleRate], [28, buffer.sampleRate * 2], [40, wave.length - 44]]) {
          header.setUint32(at, value, true);
        }
        for (const [at, value] of [[20, 1], [22, 1], [32, 2], [34, 16]]) header.setUint16(at, value, true);
        buffer.getChannelData(0).forEach((value, i) => header.setInt16(44 + i * 2, value * 32767, true));
        return Array.from(wave);
      });
      writeFileSync(process.env.ATLAS_VOICE_PROOF, Buffer.from(sample));
    }

    await closeAccess(page);
    await page.waitForFunction(() => atlasSound.every(part => part.ended));
    const playbackCount = await page.evaluate(() => atlasSound.length);
    await first.getByRole('button', { name: 'Read Aloud', exact: true }).click();
    await page.waitForFunction(count => atlasSound.slice(count).some(part => part.peak > 0.008), playbackCount);
    await first.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.waitForFunction(() => atlasSound.every(part => part.ended));
    const pausedCount = await page.evaluate(() => atlasSound.length);
    await setReaderSpeed(page, '1.25');
    assert.equal(await page.evaluate(() => atlasSound.length), pausedCount);
    await first.getByRole('button', { name: 'Resume', exact: true }).click();
    await page.waitForFunction(() => atlasSound.at(-1)?.rate === 1.25 && atlasSound.at(-1)?.peak > 0.008);
    assert.ok(await page.evaluate(() => atlasSound.at(-1).offset > 0));
    await first.getByRole('button', { name: 'Restart', exact: true }).click();
    await page.waitForFunction(() => atlasSound.at(-1)?.offset === 0 && atlasSound.at(-1)?.peak > 0.008);
    const second = await openCard('Kakuna');
    await page.waitForFunction(() => atlasSound.every(part => part.ended));

    const countBeforeGuide = await page.evaluate(() => atlasSound.length);
    const read = second.getByRole('button', { name: 'Read Aloud', exact: true });
    if (profile.isMobile) await read.tap();
    else await read.click();
    await page.waitForFunction(count => atlasSound.length >= count + 2 && atlasSound[count]?.peak > 0.008 && atlasSound[count + 1]?.peak > 0.008, countBeforeGuide);
    await second.getByRole('button', { name: 'Stop', exact: true }).click();
    await page.waitForFunction(() => atlasSound.every(part => part.ended));

    const beforeComplete = await page.evaluate(() => {
      const entry = document.createElement('article');
      entry.id = 'audio-completion-test';
      entry.dataset.atlasReadAloud = '';
      entry.innerHTML = '<p>Follow the path.</p><p>Look up.</p><p>Cross the bridge.</p><p>Turn left.</p><p>Go north.</p><p>You have arrived.</p>';
      document.querySelector('#pokedex').prepend(entry);
      return atlasSound.length;
    });
    const endToEnd = page.locator('#audio-completion-test');
    await endToEnd.getByRole('button', { name: 'Read Aloud', exact: true }).click();
    await endToEnd.getByText('Finished reading.', { exact: true }).waitFor();
    const chunks = await page.evaluate(count => atlasSound.slice(count).map(({ peak, ended }) => ({ peak, ended })), beforeComplete);
    assert.equal(chunks.length, 6);
    assert.ok(chunks.every(part => part.peak > 0.008 && part.ended));
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Real Flite speech reached the audio graph with playback controls in ' + (profile.isMobile ? 'Android-emulated Chromium.' : 'desktop Chromium.'));
  }
} catch (error) {
  if (serverLog) console.error('Local server request log tail:\n' + serverLog);
  throw error;
} finally {
  await browser?.close();
  server?.kill();
}
