# Atlas mobile dock and guide Like

- Atlas mobile dock now meets the bottom of the web viewport. The system navigation area remains outside the webpage. Safe-area spacing is kept inside the dock on devices that report it; desktop spacing is unchanged.
- The native hostname uses the existing origin-scoped `lumiose-atlas-signal` event route with `page: '/'`, `action: 'click'`, `target: 'atlas-guide-like'`. No new service or schema; it is not a rating or a report. A confirmed like is remembered by the browser; this is not a count of unique people. No public count. The GitHub mirror does not send likes from its different origin.
- Native integration diff over v83 (the native feedback adapter is distinct from the GitHub Pages adapter):

```diff
diff --git a/dist/site-feedback.js b/dist/site-feedback.js
index a8b27ec..788ca8c 100644
--- a/dist/site-feedback.js
+++ b/dist/site-feedback.js
@@ -31,6 +31,7 @@
     if (!response.ok) throw Error(data.error || 'Could not save');
     return data;
   };
+  import('./atlas-guide-like.mjs').then(({installGuideLike}) => installGuideLike(root, review, post)).catch(() => {});
   function showScore(data) {
     if (data?.count) {
       score.textContent = `★ ${data.average} (${data.count})`;
```
- Browser regression exercises a mocked transport and does not create production votes. Narrow phone alignment, search and report controls, and the before/after confirmation on reload are checked separately.
