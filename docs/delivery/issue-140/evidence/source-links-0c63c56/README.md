# Repository source links in the real architecture reader

The generated Explorer previously linked **Open source** to a repository-relative Markdown path absent from its output directory. Publication units now reuse the guarded GitHub source-link resolver already used by narrative links. Both reader formats preserve the repository, explicit source ref and encoded path. Without supported repository context, the action is absent and the published source body remains readable offline.

The [receipt](receipt.json) binds the CLI implementation `0c63c568c93391bf57417162b4f1410d28dbb5e7` to ArcShape's real architecture at `6dd95b8318901e5c320c683c2d96f63aed42dae0`. All 413 packed files match Git byte for byte. Archive SHA-256: `a698c14de25b6e37fb4b0bc78d2cc85db04a2a4fd3c0d72030c6a8976ec79046`. Dependencies were reused locally; this is not a clean installation.

Chromium and Firefox each passed folder and snapshot checks at 1920 × 1080: selected BLK-QUERIES body, exact GitHub source URL, seven visible nodes/seven edges, pointer hover on BLK-CLI and trusted keyboard focus on BLK-QUERIES, and zero browser/request errors. The GitHub connector independently returned source text matching the pinned Git object. The browser checks inspected the URL without navigating externally.

![Real architecture reader with repository source link](chromium-desktop.png)

The new focused regression fails against the old relative-link implementation and passes with the fix; existing source-link tests also pass (6/6). These are functional results, not performance or human acceptance. The initial renderer setup failure and private-oracle mismatch remain recorded locally with their corrected attempts. The original owner review build/server remains unchanged.
