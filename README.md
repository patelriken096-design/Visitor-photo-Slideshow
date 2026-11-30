# Welcome Wall

Welcome Wall is a browser-based visitor photo kiosk. Visitors enter a name, provide photos, confirm public-display consent, and see accepted photos in a timed slideshow. Returning names reuse the visitor record and include previously accepted photos.

## Features

- Name-based repeat visitor matching
- Immediate slideshow playback after successful upload
- Previous photos included for returning visitors
- Configurable photo duration and optional shuffle
- Public-display consent confirmation
- JPEG, PNG, and WebP validation
- Local IndexedDB persistence
- Full-screen display control
- FIFO handling for sequential submissions
- Responsive desktop and mobile layouts

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Browser IndexedDB
- Browser FileReader and File APIs
- No runtime framework, build step, backend, external AI API, or secret is required

Vanilla JavaScript was chosen because the prototype must run from a static host or directly from a browser, is easy to inspect, and has no dependency-install requirement.

## Run Locally

1. Open [index.html](index.html) in a modern browser.
2. For a production-like static host, serve the folder with any static server, for example:
   ```powershell
   python -m http.server 4173
   ```
3. Visit `http://localhost:4173`.

The app can also be opened directly as `file:///D:/riken/index.html`, though a static HTTP server is preferable for consistent browser storage behavior.

## Deploy

No deployed link is currently available. The app is deployment-ready as static files and can be hosted by GitHub Pages, Netlify, or an equivalent static host.

Placeholder environment settings are documented in [.env.example](.env.example). The app does not currently read environment variables.

## Data and Privacy

Visitor and photo records remain in IndexedDB in the current browser profile. They are not sent to a server or third-party AI service. Clearing browser storage removes the local records. Public display consent is required before submission.

See [ASSUMPTIONS.md](ASSUMPTIONS.md) for gaps resolved during design and [ARCHITECTURE.md](ARCHITECTURE.md) for stack and data details.

## Tests

Manual browser tests and observed results are recorded in [Tests/manual-test-plan.md](Tests/manual-test-plan.md).
