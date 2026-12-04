import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,existsSync } from 'node:fs';
import topics from '../atlas-edit-topics.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('editing pathways identify real guide routes, fragments and source files',()=>{
  assert.equal(new Set(topics.map(t=>t.id)).size,8);
  for (const item of topics) {
    const [path, id] = item.view.split('#');
    assert.ok(existsSync(new URL('../'+item.edit,import.meta.url)),item.edit);
    for (const source of item.related) assert.ok(existsSync(new URL('../'+source,import.meta.url)),source);
    const page=read(path);
    if (id) assert.ok(page.includes('id="'+id+'"'));
  }
  const guide=read('walkthrough.html');
  assert.equal([...guide.matchAll(/class="route-index-card" id="mission-\d+"/g)].length,42);
  assert.equal([...guide.matchAll(/<ol class="route-index-steps">/g)].length,42);
  assert.match(read('guide.html'),/href="atlas-edit\.html"/);
  assert.match(read('atlas-edit.mjs'),/navigator\.clipboard\.writeText\(text\)/);
  assert.doesNotMatch(read('atlas-edit.mjs'),/innerHTML\s*=/);
});
test('Workspace photo viewer is limited to public image links and direct originals stay available',()=>{
  const gallery=read('collectible-fieldbook.html');
  assert.match(gallery,/id="magenta-9-wild-zone-18-gate-colorful-screw"/);
  assert.match(gallery,/href="assets\/atlas\/collectibles\/magenta-9-wild-zone-18-gate-colorful-screw\/approach.jpg"/);
  assert.match(read('recovered-articles.js'),/import\("\.\/atlas-photo-viewer\.js"\)/);
  assert.match(read('atlas-photo-viewer.js'),/url\.origin !== location\.origin/);
  assert.match(read('atlas-photo-viewer.js'),/opener\?\.focus/);
});
test('the existing public speech boot remains active without mounting on report admin',()=>{
  for (const path of ['app.js','recovered-articles.js']) assert.match(read(path),/import\("\.\/atlas-read-aloud\.mjs"\)/);
  assert.match(read('atlas-read-aloud.mjs'),/'feedback-owner'/);
});

test('the Side/EX editor links both editable surfaces for the same 203 stable mission IDs',()=>{
  const topic=topics.find(t=>t.id==='side');
  assert.equal(topic.edit,'side-missions.html');
  assert.deepEqual(topic.related,['src/sections/sidequests.html']);
  const ids=(text,pattern)=>[...text.matchAll(pattern)].map(m=>m[1]).sort();
  const standalone=ids(read(topic.edit),/data-quest-key="([^"]+)"/g);
  const home=ids(read(topic.related[0]),/<article\b[^>]*id="quest-([^"]+)"/g);
  assert.deepEqual(standalone,[...Array.from({length:200},(_,i)=>String(i+1)),'EX1','EX2','EX3'].sort());
  assert.deepEqual(home,standalone.map(id=>id.startsWith('EX')?String(200+Number(id.slice(2))):id).sort());
  for (const id of ['EX1','EX2','EX3']) assert.match(read(topic.edit),new RegExp('id="quest-'+id+'"'));
  const editor=read('atlas-edit.mjs');
  assert.match(editor,/'#quest-' \+ id/);
  assert.match(editor,/card\.id !== sideCardId\(id\)/);
  assert.doesNotMatch(editor,/localStorage|sessionStorage|supabase/);
});
