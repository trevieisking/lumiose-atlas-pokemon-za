# Atlas editing and progress migration

Baseline: public Workspace v48 (source 6e3ff70d672efee8aa810e0a646412ffcbca9ec4) and GitHub PR #235 (main c7935ef3f549d6868e521cc6ce739ca0be2f4e78, Manifest 215 / Joint Ledger 223 at that release).

## Editing Atlas together
- In GitHub, open the relevant file and select the pencil (Edit). Use a new branch and Propose changes. GitHub is the shared editing copy; the public site is the output. Keep PR #226 open for photo intake.
- Edit homepage guide text in `src/sections/`, not generated `index.html`. Regenerate the homepage with `python3 scripts/build.py` and check it with `python3 tests/validate_static.py`. Standalone guides can be edited in their own HTML. Include the page or mission name and evidence in the PR. Review changes on a branch before main; an approved merge to main can go to GitHub Pages via the existing deployment.
- Workspace v48 remains the reference for the separate content/feature comparison. This handoff does not claim parity or authorize a domain cutover.

## Move progress without accounts or a database
1. From the original address and the browser the player used, open the transfer page and choose **Download progress backup**.
2. Open `progress-transfer.html` at the root of the intended GitHub Pages project, not under `workspace-v48/dist/`. Pick the JSON file and select **Add checkmarks**. Reopen the **root GitHub guide** and check one known mission and one pickup there. A positive count or a HOME check alone is not proof of the transfer.
3. Keep the file and the old address until the player has checked the destination. Repeat on each browser profile/device that has progress to move. No file is uploaded.

The two GitHub Pages paths share a browser origin, but the root guide reads a single progress record and the Workspace-style guide reads five separate lists. Both read the same manual HOME key on that origin. This candidate deliberately imports into the root format only; it provides no Workspace-style import and does not synchronize the two guides. The page rejects a root-mode configuration at `workspace-v48/dist/`. Workspace mode is export-only. To stage that mode on the existing native site, copy `progress-transfer.html`, `progress-transfer.css`, `atlas-progress-transfer.mjs` and `atlas-progress-ids.mjs` to the native `dist/`; change the new page's `data-edition` from `github` to `workspace`. Link it from the existing native homepage. Save a preview for QA before any production release. A GitHub-hosted page cannot read the native host’s storage. Run the exporter as a top-level page at the original address; do not depend on iframe storage access. Players already using the GitHub Pages address likewise need to download on that address before moving to a custom hostname.

The file includes checked IDs only. Workspace mission (42), side/EX (203), pickup (264), screw (100), shared legendary and manual HOME IDs were matched against the two released checklists. Workspace has 18 legendary IDs, all on GitHub; GitHub also backs up its own additional legendary and Mable reward entries. Import unions checkmarks and does not clear existing checks. In a changed game-data schema keep IDs stable or explicitly version the format. Do not bundle feedback, private reports, files, access data, or other browser state.

## Same-origin acceptance check
Use a fresh browser profile with fictional data, never the owner's saved progress. Seed a distinct mission and pickup in each GitHub renderer and one shared manual HOME check. On the root transfer page, import the Workspace-style export and reopen both guide paths. The root must show both sets; the Workspace-style page still shows only its own mission and pickup; both show the shared HOME mark. Import the same file again and require zero additions. Do not treat unit-test success as verification on either hosted address.

### 21 December offline verification
Seven transfer tests passed against the current GitHub guide checklists. A fresh local Chromium context used the root and Workspace-style renderers from `8cff67df4d0d59aa943fa2d0f41087f715588f79` and the candidate transfer UI from `4efaa8572c67c504b52d33df84d443dcb17a2cdf`. External requests were blocked. Before import, the root showed mission 1 and pickup 1-1; Workspace-style showed mission 42 and pickup 1-0. Both rendered the same manual HOME marker. Import via the root file picker added exactly two checks to the root; on reopening, the Workspace-style pair and HOME remained unchanged. Reimport added zero. Neither live site, browser account data, nor hosting was touched. The native host's export remains untested. Draft #236 is not a release or a cutover.

## Cutover gate
- Confirm the target subdomain and verified ownership. Keep Workspace v48 and its original URL online until the export page is available to players and their migration is tested. Do not touch the Stream Bandit apex or its mail DNS.
- Check walkthrough, Pokédex, maps, all photo links, Read Aloud on desktop and Android, and photo-report and plain-report submissions. Current Supabase feedback allowlists include the existing hosts and use an existing GitHub project-path check. Verify the new host/path in both routes with narrowly scoped allowances; do not weaken privacy, write privileges, size validation, or abuse controls.
- Confirm GitHub Pages DNS and HTTPS only after these prerequisites have an owner, rollback and test record. Do not confuse a code PR, a saved Workspace version and a production deploy.
