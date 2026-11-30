# AI Interaction Log

This log records key prompts and decisions made while developing Welcome Wall. It distinguishes tool limitations and AI mistakes from application bugs.

| # | Prompt or interaction | Outcome | Verification or correction |
|---|---|---|---|
| 1 | "Design and build an application using AI tools" | Scoped the project as a static visitor kiosk and chose a polished desktop-first layout. | Confirmed the app renders and no framework setup was required. |
| 2 | "Ask for a name and photos; uploaded photos should start a slideshow; returning visitors show previous photos" | Implemented a name/photo modal, IndexedDB storage, and sliding queue. | Browser test submitted Maya Chen and started the slideshow. |
| 3 | "Document every assumption" | Created ASSUMPTIONS.md with identity, persistence, display, privacy, and concurrency assumptions. | Reviewed assumptions against implemented behavior. |
| 4 | "How should we identify return visitors?" | Chose normalized name matching rather than biometrics or accounts. | Tested `maya chen` and `  ari   singh ` against prior records; they reused existing visitors. |
| 5 | **Wrong case:** A browser automation attempt used `Buffer` inside a Playwright wrapper where it was undefined. | The test failed before it reached the app. | Detected the wrapper environment error, removed `Buffer`, and submitted a browser-native `File` through `DataTransfer`. |
| 6 | **Wrong case:** A later automation attempt used `atob` in the same wrapper and it was also unavailable. | The upload test did not execute. | Replaced encoded/base64 data with a direct `Uint8Array` and dispatched a real `change` event in the page. |
| 7 | "Address privacy and consent, file validation, and simultaneous uploads" | Added explicit consent, 20 MB/20 file/100 MB limits, type checks, and a FIFO in-memory upload queue. | Tested consent gating, text-file rejection, two distinct names, and a normalized-name return. |
| 8 | "Create README, assumptions, AI log, architecture, tests, env template, and commit history" | Added repository documentation and test evidence, then prepared meaningful source history. | Files and git state checked at repository root. |

## Mistake Handling Summary

1. **Automation wrapper API mismatch:** The AI assumed Node globals such as `Buffer` and `atob` existed in the browser automation wrapper. They did not. The fix used browser-native `Uint8Array`, `File`, and `DataTransfer`, so the test exercised the app itself.
2. **Static app concurrency assumption:** The first submission implementation wrote photos directly and did not queue complete submissions. The AI corrected this by introducing `uploadQueue` and `processingUploads`, with visitor lookup and photo writes completed serially.
3. **Consent-state bug risk:** The initial submit availability only considered name and files. The AI added the consent checkbox to the shared submit-state function and reset it when opening a modal.

## AI Usage Boundary

No AI API or external model is used by the application. AI tools were used during development for planning, implementation, test interaction, and documentation; the final runtime has no dependency on them.
