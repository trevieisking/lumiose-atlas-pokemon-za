import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=process.argv[2]?.endsWith('/dist') ? process.argv[2] : '_site/workspace-v48/dist';
const db=JSON.parse(fs.readFileSync(root+'/donut-berries.json','utf8'));
const js=fs.readFileSync(root+'/donuts.js','utf8').split('export async function initDonuts')[0];
const get=vm.runInNewContext(js+`
db=>Object.entries(specialAlternatives).map(([title, v])=>({id:v.id,minimum:v.min,list:ingredientsFor(v),rendered:renderAlternative({title},db),totals:result(ingredientsFor(v),db).totals,original:result(ingredientsFor(presets.find(p=>p.title===title)),db).totals}))
`);
const expected={
 cruller:[[310,100,310,40,40],[330,115,340,75,60]],
 omega:[[260,160,160,20,260],[300,160,230,45,285]],
 alpha:[[50,50,210,180,370],[110,90,220,220,380]],
 delta:[[120,40,340,40,390],[140,80,345,40,425]],
 plasma:[[40,200,400,280,40],[40,200,450,310,50]]
};
const rows=get(db);
assert.equal(rows.length,5);
for(const row of rows){
 assert.equal(row.list.length,8);
 assert.deepEqual([...row.minimum],expected[row.id][0]);
 assert.deepEqual([...row.totals],expected[row.id][1]);
 assert.ok(row.minimum.every((min,i)=>row.totals[i]>=min&&row.original[i]>=min),row.id);
 assert.ok(row.rendered.includes('data-load-alternate="'+row.id+'"'));
}
assert.equal(rows.find(r=>r.id==='delta').list.filter(n=>n==='Hyper Colbur Berry').length,2);
console.log('Five original and five alternate special orders meet all five minimums');
