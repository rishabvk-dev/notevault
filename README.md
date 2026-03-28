# ◈ NoteVault

> **Your ideas, elevated.** A premium Notes & Blog application built with pure HTML, CSS, and JavaScript — no frameworks, no dependencies, no nonsense.

![NoteVault](https://img.shields.io/badge/NoteVault-v1.0.0-4af0c8?style=flat-square&labelColor=0d1320)
![License](https://img.shields.io/badge/License-MIT-3d8bff?style=flat-square&labelColor=0d1320)
![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-f0b44a?style=flat-square&labelColor=0d1320)

---

## ✦ Description

NoteVault is a fully featured, offline-first notes and blog application with a dark, editorial developer aesthetic. It stores all your notes persistently in `localStorage` — meaning your ideas survive page refreshes, browser restarts, and late-night coding sessions.

---

## ✦ Features

### Core
- ✅ **Create** notes with a title and freeform content
- ✅ **Edit** any note — reopen and update instantly
- ✅ **Delete** notes with a confirmation guard (no accidental deletions)
- ✅ **Persistent storage** — localStorage keeps data across sessions
- ✅ **Live search** — filter notes by title or content in real time
- ✅ **Timestamps** — relative time labels (e.g., "3m ago", "2d ago")
- ✅ **Card layout** — clean grid display with accent color strips

### Advanced
- ✅ **Auto-save** — changes to existing notes save automatically after 800ms
- ✅ **Pin notes** — mark important notes; pinned notes always appear first
- ✅ **Sort** — toggle between Newest First / Oldest First
- ✅ **Filter** — switch between All Notes and Pinned Notes
- ✅ **Character limit indicator** — visual progress bar with 2000-char cap (color shifts amber → pink as you approach the limit)
- ✅ **Grid / List view toggle** — switch layout without losing state
- ✅ **Sidebar stats** — total notes, word count, last updated
- ✅ **Toast notifications** — non-intrusive feedback for every action
- ✅ **Keyboard shortcuts**:
  - `Ctrl/Cmd + N` — New note
  - `Ctrl/Cmd + Enter` — Save note (while editor is open)
  - `Escape` — Close modal
- ✅ **Responsive** — fully functional on mobile, tablet, and desktop
- ✅ **Ambient background** — animated gradient blobs + noise texture

---

## ✦ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Semantic structure |
| CSS3 | Custom properties, Grid, Flexbox, animations |
| Vanilla JavaScript (ES6+) | All app logic |
| localStorage API | Client-side data persistence |
| Google Fonts | Syne, DM Mono, Instrument Serif |

Zero external JavaScript dependencies. Zero build tools required.

---

## ✦ Folder Structure

```
NoteVault/
├── index.html      # App structure and markup
├── style.css       # All styling, themes, animations
├── script.js       # All JavaScript logic
├── README.md       # Documentation (you're reading it)
└── LICENSE         # MIT License
```

---

## ✦ How to Run

1. **Download or clone** this repository
2. Open the `NoteVault/` folder
3. **Double-click `index.html`** — it opens directly in your browser

No server required. No `npm install`. No build step. Just open and use.

```bash
# Optional: serve with a local server for best experience
npx serve .
# or
python3 -m http.server 8080
```

Then visit `http://localhost:8080` in your browser.

---

## ✦ How to Use

| Action | How |
|---|---|
| Create note | Click **+ New Note** or press `Ctrl+N` |
| Save note | Click **Save Note** or press `Ctrl+Enter` |
| Edit note | Click any note card |
| Delete note | Hover card → click **✕** button |
| Pin note | Hover card → click **◆** button |
| Search | Type in the search bar (top) |
| Filter pinned | Click **Pinned** in the sidebar |
| Change sort | Click **Newest First** toggle in sidebar |
| Switch layout | Click ⊞ (grid) or ≡ (list) in top right |

---

## ✦ Design System

NoteVault uses a cohesive design language throughout:

- **Colors**: Deep navy background (`#080c12`) with teal neon accent (`#4af0c8`), electric blue (`#3d8bff`), and hot pink (`#ff5faf`)
- **Typography**: `Syne` (display headings) + `DM Mono` (UI text) + `Instrument Serif` (italic fallback)
- **Spacing**: 8px base grid
- **Motion**: All transitions use `cubic-bezier(0.4, 0, 0.2, 1)` for a natural feel

---

## ✦ Browser Support

Works in all modern browsers that support:
- CSS Custom Properties (variables)
- `localStorage`
- CSS Grid & Flexbox
- ES6+ JavaScript

| Chrome | Firefox | Safari | Edge |
|--------|---------|--------|------|
| ✅ 88+ | ✅ 85+  | ✅ 14+ | ✅ 88+ |

---

## ✦ Future Improvements

- [ ] **Rich text editor** (Markdown support with live preview)
- [ ] **Tags / categories** for note organization
- [ ] **Export notes** as `.md`, `.txt`, or `.pdf`
- [ ] **Cloud sync** via a backend API or Firebase
- [ ] **Dark / light theme toggle**
- [ ] **Drag-and-drop** to reorder notes
- [ ] **Note templates** (meeting notes, journal, blog post)
- [ ] **Full-text search** with keyword highlighting
- [ ] **PWA support** (install as app, offline use)
- [ ] **Share notes** via unique URL

---

## ✦ License

MIT License — see [LICENSE](./LICENSE) for details.

---

*Built with ◈ by a developer who believes tools should be beautiful.*
