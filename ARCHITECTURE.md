# Architecture

## Stack Choice

The application uses static HTML, CSS, and vanilla JavaScript with browser IndexedDB. This removes framework, build, server, and API dependencies and makes the display easy to deploy on a kiosk computer or smart-TV browser.

The tradeoff is that browser-local data does not synchronize across devices or browsers. A future shared deployment should add a server, authenticated moderation, object storage, and deletion APIs.

## Request Flow

```mermaid
sequenceDiagram
    actor Visitor
    participant UI as Upload UI
    participant Queue as FIFO Queue
    participant DB as IndexedDB
    participant Wall as Slideshow

    Visitor->>UI: Enter name and select photos
    UI->>UI: Validate type, size, count, name, consent
    Visitor->>UI: Submit
    UI->>Queue: Enqueue submission
    Queue->>DB: Write or reuse visitor
    loop Each accepted photo
        Queue->>DB: Convert to data URL and store photo
    end
    Queue->>DB: Reload visitor and photos
    Queue->>Wall: Start or refresh slideshow
```

## Component Diagram

```mermaid
flowchart LR
    A[Visitor Modal] --> B[Validation]
    B --> C[FIFO Upload Queue]
    C --> D[(IndexedDB visitors)]
    C --> E[(IndexedDB photos)]
    D --> F[Visitor Sidebar]
    E --> F
    D --> G[Slideshow Queue]
    E --> G
    H[Display Settings] --> G
```

## Data Model

### Visitor

| Field | Type | Purpose |
|---|---|---|
| `id` | UUID or fallback string | Unique IndexedDB key |
| `key` | string | Case-insensitive normalized name |
| `name` | string | Display name |
| `createdAt` | timestamp | First check-in |
| `updatedAt` | timestamp | Latest check-in |

### Photo

| Field | Type | Purpose |
|---|---|---|
| `id` | number | IndexedDB auto-increment key |
| `visitorId` | Visitor ID | Foreign-key relationship |
| `url` | data URL | Browser-stored image representation |
| `name` | string | Original file name |
| `createdAt` | timestamp | Upload time |

## Return-Visitor Identification

Names are trimmed, repeated whitespace is collapsed, and text is converted to lowercase for matching. This is intentionally simple and avoids biometric or account-based identification. It also means common names collide; this limitation is disclosed in the form and assumptions document.

## Validation and Concurrency

Accepted files are JPEG, PNG, or WebP. Each file is limited to 20 MB, each batch to 20 files or 100 MB, and all submissions require a name and consent. Rejected files never enter IndexedDB.

Submissions are queued in memory and processed serially. This prevents separate submissions from racing during visitor lookup and photo writes. The queue lasts only while the page is open; it is not a durable server-side upload queue.
