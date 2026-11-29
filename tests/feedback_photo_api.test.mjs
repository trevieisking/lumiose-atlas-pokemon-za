import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../supabase/functions/lumiose-atlas-feedback/index.ts', import.meta.url), 'utf8');
const project = 'https://example.supabase.co';
const endpoint = project + '/functions/v1/lumiose-atlas-feedback';
const site = 'https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site';
const pages = 'https://trevieisking.github.io';
const storageObject = '/storage/v1/object/stream-bandit-profile-gallery/atlas-contact-reports/';
const photoId = 'b0a8b924-9e9c-4a21-8f7d-a4991c5d7746';
const photoPath = 'atlas-contact-reports/' + photoId + '.jpg';
const payload = {kind:'report', page:'/lumiose-atlas-pokemon-za/index.html', category:'missing', details:'A route signpost is missing from this page.', honey:''};
const jpeg = new File([Uint8Array.of(255, 216, 255, 224, 255, 217)], 'test.jpg', {type:'image/jpeg'});

function serve(fetch) {
  let handle;
  runInNewContext(source, {
    Deno: {serve(fn) {handle = fn;}, env: {get(key) {return key === 'SUPABASE_URL' ? project : 'test-key';}}},
    URL, Request, Response, Blob, File, AbortSignal, Uint8Array, RangeError,
    console: {error() {}}, fetch
  });
  return handle;
}

function multipart(origin = site, report = payload, photo = jpeg) {
  const form = new FormData();
  for (const [name, value] of Object.entries({...report, photoId})) form.set(name, value);
  form.set('photo', photo);
  return new Request(endpoint, {method:'POST', headers:{origin}, body:form});
}

test('rejects oversized, invalid and cross-origin uploads before any write', async () => {
  const handle = serve(() => assert.fail('Invalid reports must cause no writes'));
  const forged = new File(['<html>'], 'test.jpg', {type:'image/jpeg'});
  const large = new File([new Uint8Array(2 * 1024 * 1024)], 'test.jpg', {type:'image/jpeg'});
  assert.equal((await handle(multipart('https://elsewhere.example'))).status, 403);
  assert.equal((await handle(multipart(site, {...payload, honey:'bot'}))).status, 400);
  assert.equal((await handle(multipart(pages, {...payload, page:'/index.html'}))).status, 400);
  assert.equal((await handle(multipart(site, payload, forged))).status, 400);
  assert.equal((await handle(multipart(site, payload, large))).status, 413);
});

test('uploads privately, links one report on retry, and keeps text-only posts working', async () => {
  const calls = [];
  let duplicate = false;
  const handle = serve(async (url, options) => {
    calls.push({url, options});
    if (url.includes(storageObject)) return new Response(null, {status:duplicate ? 409 : 200});
    return Response.json(duplicate ? [] : [{id:23}], {status:201});
  });
  const done = await handle(multipart(pages));
  assert.equal(done.status, 201);
  assert.equal(done.headers.get('access-control-allow-origin'), pages);
  assert.equal((await done.json()).saved, true);
  assert.equal(calls[0].url, project + storageObject + photoId + '.jpg');
  assert.equal(calls[0].options.headers['x-upsert'], 'false');
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    page:payload.page, category:payload.category, details:payload.details, email_status:'stored_directly', photo_path:photoPath
  });
  duplicate = true;
  assert.equal((await handle(multipart(pages))).status, 201);
  assert.equal(calls[2].url, calls[0].url);
  assert.match(calls[3].options.headers.prefer, /ignore-duplicates/);
  duplicate = false;
  const text = new Request(endpoint, {method:'POST', headers:{origin:site,'content-type':'application/json'},body:JSON.stringify(payload)});
  assert.equal((await handle(text)).status, 201);
  assert.equal(calls.length, 5);
  assert.equal(JSON.parse(calls[4].options.body).photo_path, undefined);
});

test('removes a new upload after a definite database rejection', async () => {
  const calls = [];
  const handle = serve(async (url, options) => {
    calls.push({url, method:options.method});
    return new Response(null, {status:url.includes(storageObject) ? 200 : 400});
  });
  assert.equal((await handle(multipart())).status, 500);
  assert.deepEqual(calls.map(call => call.method), ['POST', 'POST', 'DELETE']);
  assert.equal(calls[2].url, calls[0].url);
});

test('only the authorised owner receives short-lived signed links', async () => {
  const calls = [];
  const handle = serve(async (url, options) => {
    calls.push(url);
    if (url.includes('/auth/v1/user')) return Response.json({id:photoId});
    if (url.includes('/sb_profiles?')) return Response.json([{id:photoId}]);
    if (url.includes('/rest/v1/atlas_reports')) return Response.json([{id:23, photo_path:photoPath}, {id:22, photo_path:null}]);
    assert.deepEqual(JSON.parse(options.body), {paths:[photoPath], expiresIn:900});
    return Response.json([{path:photoPath, signedURL:'/object/sign/stream-bandit-profile-gallery/' + photoPath + '?token=abc'}]);
  });
  assert.equal((await handle(new Request(endpoint + '?view=admin_reports'))).status, 401);
  assert.equal(calls.length, 0);
  const owner = await handle(new Request(endpoint + '?view=admin_reports', {headers:{authorization:'Bearer ' + 'a'.repeat(50)}}));
  assert.equal(owner.status, 200);
  const {reports} = await owner.json();
  assert.equal(reports[0].photo_url, project + '/storage/v1/object/sign/stream-bandit-profile-gallery/' + photoPath + '?token=abc');
  assert.equal(reports[0].photo_path, undefined);
  assert.deepEqual(reports[1], {id:22});
});
