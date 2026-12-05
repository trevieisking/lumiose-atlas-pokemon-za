import assert from 'node:assert/strict';
import { shinyOdds, berryOrder } from '../workspace-v48/dist/atlas-calculators.mjs';
assert.equal(shinyOdds(0,false).chance, 0);
assert.ok(Math.abs(shinyOdds(1,false).chance-1/4096)<1e-15);
assert.ok(Math.abs(shinyOdds(1,true).chance-(1-(4095/4096)**4))<1e-15);
for(const hasCharm of [true,false]) for(const t of [.5,.9,.95]){
 const n=shinyOdds(1,hasCharm).checksAt(t);
 assert.ok(shinyOdds(n-1,hasCharm).chance<t && shinyOdds(n,hasCharm).chance>=t);
}
const list=[{berry:'Cheri',need:20,inBag:0},{berry:'Tamato',need:5,inBag:0},{berry:'Occa',need:5,inBag:0}];
assert.equal(berryOrder(list).total,3600);
assert.equal(berryOrder([{...list[0],inBag:8},list[1],list[2]]).total,2960);
assert.equal(berryOrder([{berry:'Cheri',need:4,inBag:5},{berry:'Cheri',need:4,inBag:5}]).total,240);
assert.equal(berryOrder([{berry:'Cheri',need:4,inBag:9}]).total,0);
assert.equal(berryOrder([{berry:'Hyper Cheri',need:20,inBag:0}]).total,0);
console.log('Atlas calculator math checks passed');
