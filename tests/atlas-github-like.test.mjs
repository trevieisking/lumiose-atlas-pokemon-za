import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const origin = 'https://trevieisking.github.io';
const root = '/lumiose-atlas-pokemon-za/workspace-v48/dist/';
const relay=readFileSync(new URL('../supabase/functions/lumiose-atlas-feedback-github/index.ts',import.meta.url),'utf8');
const site=readFileSync(new URL('../workspace-v48/dist/site-feedback.js',import.meta.url),'utf8');

test('GitHub installs the existing durable Like UI and asks only for a site like',()=>{
  assert.match(site,/import\('\.\/atlas-guide-like\.mjs'\)/);
  assert.match(site,/installGuideLike\(tools, review, async/);
  assert.match(site,/JSON\.stringify\(\{kind:'like', page:feedbackPage\(\)\}\)/);
  assert.match(site,/response\.status !== 201/);
});
test('Pages likes use the existing anonymous signal, and reports stay separate', async () => {
  let handler, receipt = {status:201,saved:true};
  const calls=[];
  vm.runInNewContext(relay,{Deno:{serve(fn){handler=fn;}},Request,Response,Headers,AbortSignal,
    fetch: async (url,req)=>{calls.push({url,body:JSON.parse(req.body)});return new Response(JSON.stringify({saved:receipt.saved}),{status:receipt.status});}});
  const call = (body, customOrigin=origin, method='POST')=>handler(new Request('https://example.invalid/feedback',{method,headers:{origin:customOrigin,'content-type':'application/json'},...(method==='POST'?{body:JSON.stringify(body)}:{})}));
  const response = await call({kind:'like',page:root+'type-chart.html'});
  assert.equal(response.status,201);
  assert.equal(response.headers.get('access-control-allow-origin'),origin);
  assert.deepEqual(calls.splice(0),[{url:'https://xzxqfrvqdgkzwujbkdbk.supabase.co/functions/v1/lumiose-atlas-signal',body:{kind:'event',page:'/',action:'click',target:'atlas-guide-like'}}]);
  for (const body of [{kind:'event',page:root+'index.html'}, {kind:'like',page:'/unrelated/index.html'}, {kind:'like',page:root+'index.html',country:'US'}, {kind:'like',page:root+'index.html',target:'atlas-share-copy'}]) assert.equal((await call(body)).status,400);
  assert.equal((await call({kind:'like',page:root+'index.html'},'https://unrelated.invalid')).status,403);
  assert.equal((await call(null,origin,'OPTIONS')).status,204);
  assert.equal(calls.length,0);
  assert.equal((await call({kind:'report',page:root+'index.html',category:'other',details:'Example to check, not submitted in production.'})).status,201);
  assert.match(calls.pop().url,/\/lumiose-atlas-feedback$/);
  receipt={status:201,saved:false};
  assert.equal((await call({kind:'like',page:root+'index.html'})).status,502);
});
