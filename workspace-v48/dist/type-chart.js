const TYPES=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];
// Attacking type: [super-effective, resisted, no-effect]. All other matchups are neutral.
const MATCHUPS={
 Normal:[[],['Rock','Steel'],['Ghost']],
 Fire:[['Grass','Ice','Bug','Steel'],['Fire','Water','Rock','Dragon'],[]],
 Water:[['Fire','Ground','Rock'],['Water','Grass','Dragon'],[]],
 Electric:[['Water','Flying'],['Electric','Grass','Dragon'],['Ground']],
 Grass:[['Water','Ground','Rock'],['Fire','Grass','Poison','Flying','Bug','Dragon','Steel'],[]],
 Ice:[['Grass','Ground','Flying','Dragon'],['Fire','Water','Ice','Steel'],[]],
 Fighting:[['Normal','Ice','Rock','Dark','Steel'],['Poison','Flying','Psychic','Bug','Fairy'],['Ghost']],
 Poison:[['Grass','Fairy'],['Poison','Ground','Rock','Ghost'],['Steel']],
 Ground:[['Fire','Electric','Poison','Rock','Steel'],['Grass','Bug'],['Flying']],
 Flying:[['Grass','Fighting','Bug'],['Electric','Rock','Steel'],[]],
 Psychic:[['Fighting','Poison'],['Psychic','Steel'],['Dark']],
 Bug:[['Grass','Psychic','Dark'],['Fire','Fighting','Poison','Flying','Ghost','Steel','Fairy'],[]],
 Rock:[['Fire','Ice','Flying','Bug'],['Fighting','Ground','Steel'],[]],
 Ghost:[['Psychic','Ghost'],['Dark'],['Normal']],
 Dragon:[['Dragon'],['Steel'],['Fairy']],
 Dark:[['Psychic','Ghost'],['Fighting','Dark','Fairy'],[]],
 Steel:[['Ice','Rock','Fairy'],['Fire','Water','Electric','Steel'],[]],
 Fairy:[['Fighting','Dragon','Dark'],['Fire','Poison','Steel'],[]]
};
function effectiveness(attack,defend){const [strong,weak,immune]=MATCHUPS[attack];return immune.includes(defend)?0:strong.includes(defend)?2:weak.includes(defend)?.5:1}
const names={0:'No damage',0.5:'Resisted',1:'Normal damage',2:'Super effective'};
const table=document.querySelector('#typeTable');
table.innerHTML=`<caption>Attack type down the left, defending type across the top. Scroll sideways on a phone.</caption><thead><tr><th scope="col">Attack ↓<br>Defence →</th>${TYPES.map(t=>`<th scope="col" title="Defending ${t}">${t}</th>`).join('')}</tr></thead><tbody>${TYPES.map(a=>`<tr><th scope="row">${a}</th>${TYPES.map(d=>{const n=effectiveness(a,d);return `<td class="type-${n===.5?'half':n}" title="${a} against ${d}: ${names[n]}">${n===.5?'½':n}×</td>`}).join('')}</tr>`).join('')}</tbody>`;
const summary=document.querySelector('#typeSummary');
summary.innerHTML=TYPES.map(t=>{
 const against=(v)=>TYPES.filter(a=>effectiveness(a,t)===v).join(', ')||'None';
 const hits=(v)=>TYPES.filter(d=>effectiveness(t,d)===v).join(', ')||'None';
 return `<article class="type-note" id="type-${t.toLowerCase()}"><span class="type-token">${t}</span><p><b>Attack for 2×:</b> ${hits(2)}</p><p><b>Receives 2× from:</b> ${against(2)}</p><p><b>Immune to:</b> ${against(0)}</p></article>`
}).join('');
const pick=document.querySelector('#typePick');pick.innerHTML='<option value="">Choose a type…</option>'+TYPES.map(t=>`<option value="${t}">${t}</option>`).join('');
pick.addEventListener('change',()=>{document.querySelectorAll('#typeTable th,#typeTable td').forEach(el=>el.classList.remove('selected'));const index=TYPES.indexOf(pick.value);if(index<0)return;table.tHead.rows[0].cells[index+1].classList.add('selected');for(const row of table.tBodies[0].rows)row.cells[index+1].classList.add('selected');document.querySelector(`#type-${pick.value.toLowerCase()}`)?.scrollIntoView({block:'nearest',behavior:'smooth'})});
