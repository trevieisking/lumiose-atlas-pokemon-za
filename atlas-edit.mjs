import topics from './atlas-edit-topics.mjs';

const repository = 'https://github.com/trevieisking/lumiose-atlas-pokemon-za';
const byId = id => document.getElementById(id);
const topic = byId('topic'), mission = byId('mission'), draft = byId('correction');
const clean = text => text?.replace(/\s+/g,' ').trim() ?? '';
function readableStep(node) {
  const blocks = /^(?:P|DIV|SECTION|ARTICLE|UL|OL|LI|ASIDE|DETAILS|SUMMARY|H[1-6]|BR)$/;
  const collect = child => {
    if (child.nodeType === 3) return child.textContent;
    if (child.nodeType !== 1 || child.matches('script, style, template, [hidden]')) return '';
    const content = [...child.childNodes].map(collect).join('');
    return blocks.test(child.tagName) ? ' ' + content + ' ' : content;
  };
  return clean(collect(node));
}
const urlFor = (mode, path) => repository + '/' + mode + '/main/' + path.split('/').map(encodeURIComponent).join('/');
let records = new Map(), loadFailed = false;
for (const item of topics) topic.add(new Option(item.label, item.id));
for (let i = 1; i <= 42; i++) mission.add(new Option('Main Mission ' + String(i).padStart(2, '0'), String(i)));
const selected = () => topics.find(x=>x.id===topic.value) ?? topics[0];
function render() {
  const item = selected(), main = item.id === 'mission', id = mission.value;
  const record = main ? records.get(id) : null;
  byId('mission-choice').hidden = !main;
  byId('open-guide').href = item.view + (main ? '#mission-' + id : '');
  byId('edit-source').href = urlFor('edit', item.edit);
  byId('edit-source').textContent = 'Edit ' + item.edit + ' on GitHub';
  const related = byId('related-source'); related.replaceChildren();
  if (item.related.length) {
    related.append('Also check: ');
    item.related.forEach((file, index) => {
      if (index) related.append(' · ');
      const link = document.createElement('a');
      link.href = urlFor('blob', file); link.textContent = file; related.append(link);
    });
  }
  byId('current-guide').hidden = !record;
  byId('preview-status').textContent = main && !record
    ? loadFailed ? 'Could not load the mission text here. Use “Open the readable guide”.' : 'Loading current mission text…' : '';
  byId('current-title').textContent = record?.title ?? '';
  byId('current-steps').replaceChildren(...(record?.steps ?? []).map(step => {
    const li = document.createElement('li'); li.textContent = step; return li;
  }));
}
function progressDraft() {
  byId('copy-draft').disabled = !draft.value.trim();
  byId('copy-fallback').hidden = true;
  byId('draft-status').textContent = '';
}
topic.addEventListener('change', ()=>{render();progressDraft();});
mission.addEventListener('change', ()=>{render();progressDraft();});
draft.addEventListener('input', progressDraft);
byId('evidence').addEventListener('input', progressDraft);
byId('copy-draft').addEventListener('click', async () => {
  if (!draft.value.trim()) return;
  const item = selected(), id = mission.value;
  const target = item.id === 'mission' ? 'Main Mission '+id+(records.has(id)?' · '+records.get(id).title:'') : item.label;
  const text = ['Atlas edit proposal', 'Guide entry: '+target, 'Guide page: '+byId('open-guide').href,
    'Proposed wording: '+draft.value.trim(), 'Evidence: '+(byId('evidence').value.trim()||'Not supplied')].join('\n\n');
  try {
    await navigator.clipboard.writeText(text);
    byId('draft-status').textContent = 'Draft copied. Paste it into your chat with Buddy. Nothing has been published.';
  } catch {
    const fallback=byId('copy-fallback');
    fallback.hidden=false;fallback.value=text;fallback.focus();fallback.select();
    byId('draft-status').textContent = 'Select and copy the draft below, then paste it into your chat.';
  }
});
render();
try {
  const response = await fetch('walkthrough.html');
  if (!response.ok) throw new Error('Walkthrough could not load.');
  const doc = new DOMParser().parseFromString(await response.text(),'text/html');
  for (const card of doc.querySelectorAll('#missionIndexCards > [data-mission]')) {
    const id=card.dataset.mission;
    if (!/^(?:[1-9]|[1-3][0-9]|4[0-2])$/.test(id)) continue;
    const title=clean(card.querySelector('.route-index-card-heading h3')?.textContent);
    const steps=[...card.querySelectorAll('.route-index-copy ol > li')].map(readableStep).filter(Boolean);
    if (title && steps.length) records.set(id,{title,steps});
  }
  if (records.size !== 42) throw new Error('Walkthrough index incomplete.');
  for (const option of mission.options) option.textContent += ' · '+records.get(option.value).title;
} catch { records = new Map(); loadFailed=true; }
render();
