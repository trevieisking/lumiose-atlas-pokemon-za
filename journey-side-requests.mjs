import chapters from './journey-side-index.mjs';

const clean = text => String(text ?? '').replace(/\s+/g,' ').trim();
const make = (doc, tag, value, className) => {
  const el = doc.createElement(tag);
  if (value) el.textContent = value;
  if (className) el.className = className;
  return el;
};
const text = el => clean(el?.textContent);
const readQuest = card => {
  const notes = card.querySelector('details.side-route > div');
  const paras = [...(notes?.querySelectorAll(':scope > p') ?? [])].map(text);
  const field = name => paras.find(p=>p.startsWith(name+':'))?.slice(name.length+1).trim();
  const title = text(card.querySelector(':scope > strong'));
  const unlock = field('Unlock'), start = field('Start'), reward = field('Reward');
  const verified = paras.filter(p=>p.startsWith('Confirmed item quantities:'));
  const steps = [...(notes?.querySelectorAll('ol.answer-steps > li') ?? [])].map(text).filter(Boolean);
  const battle = [...card.querySelectorAll('.mission-battle-plan')].map(plan => [...plan.children]
    .filter(el => ['H4','H5','P','UL','OL'].includes(el.tagName))
    .map(el => [el.tagName,['UL','OL'].includes(el.tagName) ? [...el.children].map(text).filter(Boolean) : text(el)]));
  if (!title || !unlock || !start || !reward || !steps.length) throw new Error('Incomplete side mission');
  return {title,unlock,start,reward,verified,steps,battle};
};
function list(doc, name, rows, className) {
  const ul=make(doc,name,'',className);
  for (const row of rows) ul.append(make(doc,'li',row));
  return ul;
}
function buildGroup(doc, ids, records, bridge) {
  const panel = make(doc,'details','','journey-side journey-side-restored');
  const title = bridge ? 'DLC entry and EX side missions' : 'Side requests for this chapter';
  panel.append(make(doc,'summary',title+' ('+ids.length+')'));
  panel.append(make(doc,'p','Check the unlock condition before travelling. Each full side mission also opens in the index.'));
  const index = make(doc,'ul','','journey-side-list');
  for (const id of ids) {
    const record=records.get(id), item=make(doc,'li');
    const a=make(doc,'a',id+' · '+record.title);
    a.href='side-missions.html#quest-'+id;
    item.append(a,make(doc,'p','Start: '+record.start+' · Unlock: '+record.unlock));
    const answer=make(doc,'details','','route-answer');
    answer.append(make(doc,'summary','Show the answer'),make(doc,'p','Reward: '+record.reward));
    for (const extra of record.verified) answer.append(make(doc,'p',extra));
    answer.append(list(doc,'ol',record.steps,'answer-steps'));
    for (const plan of record.battle) {
      const group=make(doc,'div','','mission-battle-plan');
      for (const [tag,value] of plan) group.append(Array.isArray(value) ? list(doc,tag.toLowerCase(),value) : make(doc,tag.toLowerCase(),value));
      answer.append(group);
    }
    item.append(answer);
    index.append(item);
  }
  panel.append(index);
  return panel;
}

export async function installJourneySideRequests(doc = document, retrieve = fetch) {
  const response = await retrieve(new URL('./side-missions.html', doc.baseURI));
  if (!response.ok) throw new Error('Side mission guide not available');
  const source = new doc.defaultView.DOMParser().parseFromString(await response.text(),'text/html');
  const records=new Map();
  const needed=new Set(Object.values(chapters).flat());
  for (const card of source.querySelectorAll('article[data-quest-key]')) {
    const id=card.dataset.questKey;
    if (!needed.has(id)) continue;
    if (records.has(id)) throw new Error('Duplicate side mission');
    records.set(id,readQuest(card));
  }
  if (records.size !== needed.size) throw new Error('Side mission guide is incomplete');
  // Build everything off-screen before changing any chapter.
  const parts=Object.entries(chapters).map(([id,ids])=>{
    const bridge=id==='dlc-entry';
    const card=doc.getElementById(bridge?'dlc-start':id);
    const target=card?.querySelector(bridge?'.journey-ex-grid':'.journey-side, .journey-footer');
    if (!target) throw new Error('Expected chapter missing');
    const oldNote=bridge?target.nextElementSibling:null;
    return {target,oldNote,replace:bridge||target.classList.contains('journey-side'),panel:buildGroup(doc,ids,records,bridge)};
  });
  for(const {target,oldNote,replace,panel} of parts) {
    if(replace)target.replaceWith(panel); else target.before(panel);
    if(oldNote?.classList.contains('muted') && oldNote.textContent.includes('collapsed'))oldNote.remove();
  }
  const notice = [...doc.querySelectorAll('main .notice')].find(el=>el.textContent.includes('Recovery limit:'));
  if (notice) {
    const [indexLink, mapLink] = notice.querySelectorAll('a');
    if (indexLink && mapLink) notice.replaceChildren(make(doc,'strong','Side missions included:'), ' Open a chapter’s side requests to read each unlock, location, reward and answer. You can also use the ', indexLink, ' or the ', mapLink, '.');
  }
  const completion = [...doc.querySelectorAll('#completion .note')].find(el=>el.textContent.includes('collapsed request lists'));
  if (completion) {
    const indexLink = completion.querySelector('a');
    if (indexLink) completion.replaceChildren('All 200 numbered requests and three EX requests appear in the chapter panels above. Use the ',indexLink,' or the in-game marker to finish any outstanding requests.');
  }
  return records.size;
}
