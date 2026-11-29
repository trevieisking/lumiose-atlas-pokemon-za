import assert from 'node:assert/strict';
import {chromium, devices} from 'playwright';

const base = process.env.ATLAS_FEEDBACK_BROWSER_BASE;
const workspace = process.env.ATLAS_FEEDBACK_EDITION === 'workspace';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const browser = await chromium.launch({
  ...(executablePath ? {executablePath} : {channel:'chrome'}),
  headless:true, args:['--no-sandbox']
});

try {
  for (const device of ['Desktop Chrome', 'Pixel 7']) {
    const page = await browser.newPage(devices[device]);
    const reports = [];
    let failPhotoOnce = true;
    await page.route('https://xzxqfrvqdgkzwujbkdbk.supabase.co/functions/v1/**', async route => {
      const request = route.request();
      const headers = {'access-control-allow-origin':new URL(base).origin, 'access-control-allow-headers':'content-type'};
      if (request.method() === 'OPTIONS') return route.fulfill({status:204, headers:{...headers, 'access-control-allow-methods':'POST, OPTIONS'}});
      if (request.url().includes('lumiose-atlas-signal')) return route.fulfill({headers, json:{count:0}});
      const contentType = request.headers()['content-type'];
      if (contentType.startsWith('multipart/')) {
        const form = await new Response(request.postDataBuffer(), {headers:{'content-type':contentType}}).formData();
        const photo = form.get('photo');
        assert.equal(photo.type, 'image/jpeg');
        assert.ok(photo.size < 1024 * 1024);
        assert.equal(form.get('details'), 'The rooftop directions need another landmark.');
        reports.push({photoId:form.get('photoId'), photo:Buffer.from(await photo.arrayBuffer())});
        if (failPhotoOnce) {
          failPhotoOnce = false;
          return route.fulfill({status:503, headers, json:{error:'Please try again.'}});
        }
      } else {
        reports.push(JSON.parse(request.postData()));
      }
      return route.fulfill({status:201, headers, json:{saved:true}});
    });
    await page.goto(workspace ? base : base + '/feedback.html');
    if (workspace) await page.getByRole('button', {name:'Rate / report'}).click();
    await page.getByRole('group', {name:'Add a photo (optional)'}).waitFor();
    const details = page.locator(workspace ? '#atlas-details' : '#details');
    const send = page.getByRole('button', {name:workspace ? 'Send report' : 'Send feedback'});
    assert.equal(await page.getByRole('button', {name:'Take photo'}).isVisible(), device !== 'Desktop Chrome');
    assert.equal(await page.locator('[data-photo-capture]').getAttribute('capture'), 'environment');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await details.fill('A written report without an attachment.');
    await send.click();
    await page.getByText(/thank you.*feedback.*saved/i).waitFor();
    assert.equal(reports[0].details, 'A written report without an attachment.');
    assert.equal(reports[0].photoId, undefined);

    const screenshot = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 900;
      return canvas.toDataURL().split(',')[1];
    });
    const upload = {name:'map-screenshot.png', mimeType:'image/png', buffer:Buffer.from(screenshot,'base64')};
    await page.locator('[data-photo-file]').setInputFiles(upload);
    await page.getByText('Selected: map-screenshot.png').waitFor();
    await page.getByRole('button', {name:'Remove photo'}).click();
    assert.equal(await page.getByText('Selected: map-screenshot.png').isVisible(), false);
    await page.locator(device === 'Desktop Chrome' ? '[data-photo-file]' : '[data-photo-capture]').setInputFiles(upload);
    await details.fill('The rooftop directions need another landmark.');
    await send.click();
    await page.getByText(/please try again/i).waitFor();
    assert.equal(await details.inputValue(), 'The rooftop directions need another landmark.');
    assert.equal(await page.getByText('Selected: map-screenshot.png').isVisible(), true);
    await send.click();
    await page.getByText(/thank you.*feedback.*saved/i).waitFor();
    assert.equal(await details.inputValue(), '');
    assert.equal(await page.getByText('Selected: map-screenshot.png').isVisible(), false);
    assert.deepEqual(reports[1], reports[2], 'Retry uses the same compressed file and request ID');
    assert.match(reports[2].photoId, /^[a-f0-9-]{36}$/);
    await page.close();
  }
} finally {
  await browser.close();
}

console.log('Photo and text-only reports passed on desktop and emulated Pixel 7.');
