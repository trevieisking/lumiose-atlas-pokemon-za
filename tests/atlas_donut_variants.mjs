import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=process.argv[2]?.endsWith('/dist') ? process.argv[2] : '_site/workspace-v48/dist';
const db=JSON.parse(fs.readFileSync(root+'/donut-berries.json','utf8'));
const js=fs.readFileSync(root+'/donuts.js','utf8').split('export async function initDonuts')[0];
const get=vm.runInNewContext(js+`
db=>Object.entries(specialAlternatives).map(([title, order])=>({
 id:order.id,minimum:order.min,rendered:renderAlternative({title},db),
 options:order.options.map(v=>({id:v.id,...result(ingredientsFor(v),db)})),
 original:result(ingredientsFor(presets.find(p=>p.title===title)),db).totals}))
`);
const expected={
 cruller:[310,100,310,40,40], omega:[260,160,160,20,260],
 alpha:[50,50,210,180,370], delta:[120,40,340,40,390], plasma:[40,200,400,280,40]
};
const rows=get(db);
assert.equal(rows.length,5);
for(const row of rows){
 const count=['delta','plasma'].includes(row.id)?7:6;
 assert.equal(row.options.length,count);
 assert.deepEqual([...row.minimum],expected[row.id]);
 assert.ok(row.minimum.every((min,i)=>row.original[i]>=min),row.id);
 assert.equal(new Set(row.options.map(opt=>[...opt.list].sort().join(','))).size,count);
 for(const opt of row.options){
   assert.ok(opt.list.length===7||opt.list.length===8,opt.id);
   assert.ok(opt.list.every(name=>db.some(v=>v.name===name)),opt.id);
   assert.ok(row.minimum.every((min,i)=>opt.totals[i]>=min),opt.id);
   assert.ok(row.rendered.includes('data-load-alternate="'+opt.id+'"'),opt.id);
 }
}
const option=id=>rows.flatMap(row=>[...row.options]).find(v=>v.id===id);
assert.equal(option('omega-3').list.length,7);
assert.equal(option('alpha-3').list.length,7);
assert.equal(option('delta-2').list.filter(n=>n==='Hyper Colbur Berry').length,1);
assert.deepEqual([...option('delta-2').totals],[120,75,360,50,395]);
const highEnergy=[
 ['delta-7',[175,65,355,180,395],4380,105,'7:18'],
 ['plasma-7',[85,215,430,405,65],4530,109,'7:33']
];
for(const [id,totals,energy,boost,timer] of highEnergy){
 const opt=option(id);
 const row=rows.find(row=>row.options.some(o=>o.id===id));
 assert.deepEqual([...opt.totals],totals);
 assert.equal(opt.energy,energy);
 assert.equal(opt.boost,boost);
 assert.equal(opt.stars,5);
 assert.ok(row.rendered.includes(timer+' at ordinary 5★ drain'));
}
const hint=vm.runInNewContext(js+`
 (list,db,isSpecial)=>powerHint(result(list,db),isSpecial ? specialAlternatives['Delta Old-Fashioned · Rayquaza'] : null)
`);
assert.match(hint(option('delta-7').list,db,true),/meets all five flavor minimums/);
assert.match(hint(option('delta-7').list,db,true),/cannot roll Catching Power/);
assert.match(hint(['Hyper Payapa Berry'],db,true),/does not meet/);
assert.match(hint(option('delta-7').list,db,false),/encounter frequency and catching/i);
console.log('All 32 recipe-card variants and the five existing presets meet all five flavor minimums');
