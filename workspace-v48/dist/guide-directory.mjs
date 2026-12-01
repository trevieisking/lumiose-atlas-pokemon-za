const box=document.querySelector(".atlas-directory-search");
const query=document.querySelector("#guide-directory-query");
const count=document.querySelector("#guide-directory-count");
const empty=document.querySelector("#guide-directory-empty");
const groups=[...document.querySelectorAll("[data-guide-group]")].map(group=>({group,entries:[...group.querySelectorAll("[data-guide-result]")]}));
const normalize=s=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
function filter(){
 const terms=normalize(query.value.trim()).split(/\s+/).filter(Boolean);
 let shown=0;
 for(const {group,entries} of groups){
  let n=0;
  for(const entry of entries){
   const text=normalize(group.querySelector("h2").textContent+" "+entry.textContent+" "+entry.dataset.keywords);
   const visible=terms.every(word=>text.includes(word));
   entry.hidden=!visible;
   if(visible)n++;
  }
  group.hidden=!n;
  shown+=n;
 }
 count.textContent=shown+(shown===1?" topic":" topics");
 empty.hidden=shown!==0;
}
query.addEventListener("input",filter);
box.hidden=false;
filter();
