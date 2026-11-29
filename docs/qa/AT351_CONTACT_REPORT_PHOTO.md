# AT-351 Atlas contact report photo

Add one optional photo to the existing Atlas contact form. Players can choose a screenshot or use the rear camera on supported mobile browsers. Keep the text-only submission, guide-page context and existing Stream Bandit owner sign-in working.

- Use the existing private Stream Bandit profile gallery bucket under `atlas-contact-reports/`. The public Stream Bandit image bucket serves public assets. Existing private-bucket policies and profile gallery path constraints keep this prefix outside user galleries.
- Compress browser-decoded images to JPEG with a 1,280-pixel long edge and a 1 MiB upload cap. Keep the chosen photo and written report available after a failure. A stable submission identifier and unique attachment path make photo retries idempotent.
- Store the object path with the report in `public.atlas_reports.photo_path`. The owner inbox requests existing owner authorization and time-limited photo links. Existing text-only reporter and rating flows retain their current endpoints.
- Verify the form in desktop and mobile browsers, the original text path, the attachment path, retry behavior and private access. Keep the GitHub release separate from PR #233. Apply the migration and feedback function changes, check GitHub Pages, then publish the confined Workspace update from v45.

GitHub rollback baseline is `bdfce92bfa7324517d0a1e2f8db7eec84983eefb`. Workspace rollback baseline is v45, source `730748b9568bedb70e5803ee3996794a3eb0647f`. Edge rollback uses the previous versions of the feedback writer and owner relay. Keep any uploaded files and the nullable column when reverting the UI so already received attachments can be recovered.
