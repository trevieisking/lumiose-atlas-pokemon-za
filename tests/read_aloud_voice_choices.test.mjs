import test from 'node:test';
import assert from 'node:assert/strict';
import * as source from '../atlas-read-aloud.mjs';
import * as published from '../workspace-v48/dist/atlas-read-aloud.mjs';

for (const [surface, api] of [['source', source], ['Pages', published]]) {
  const { getLocalVoiceChoices, selectDeviceVoice } = api;
  const uk = { name: 'UK voice', voiceURI: 'local:UK', lang: 'en-GB', localService: true };
  const us = { name: 'US voice', voiceURI: 'local:US', lang: 'en-US', localService: true, default: true };
  const remote = { ...uk, name: 'Remote voice', localService: false };
  const other = { ...uk, name: 'French voice', lang: 'fr-FR' };
  test(surface + ': shows only unique on-device English voices', () => {
    const choices = getLocalVoiceChoices({ getVoices: () => [uk, remote, other, {...uk}, us] });
    assert.deepEqual([...choices.values()], [uk, us]);
    assert.equal(selectDeviceVoice(choices, '', 'en-gb'), uk);
    assert.equal(selectDeviceVoice(choices, '', 'en-au'), us);
  });
  test(surface + ': respects a saved voice regardless of list order; recovers if it is missing', () => {
    const first = getLocalVoiceChoices({ getVoices: () => [uk, us] });
    const key = [...first.keys()][1];
    const reordered = getLocalVoiceChoices({ getVoices: () => [us, uk] });
    assert.equal(selectDeviceVoice(reordered, key, 'en-gb'), us);
    assert.equal(selectDeviceVoice(getLocalVoiceChoices({ getVoices: () => [uk] }), key, 'en-gb'), uk);
  });
  test(surface + ': an empty or failed system catalogue permits offline fallback', () => {
    assert.equal(selectDeviceVoice(getLocalVoiceChoices({ getVoices() { throw Error('unavailable'); } }), '', 'en-gb'), undefined);
    assert.equal(selectDeviceVoice(getLocalVoiceChoices(), '', 'en-gb'), undefined);
  });
}
