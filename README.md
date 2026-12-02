# CampusVoice

A retro-brutalist anonymous college community platform where students can raise campus-related concerns, share suggestions, and explore discussions — with no names, no hesitation, just meaningful conversations.

---

## Project Structure

```
CampusVoice/
├── README.md
├── .gitignore
└── src/
    └── main/
        └── webapp/
            ├── index.html                  # Landing page
            ├── feedback.html               # Anonymous feedback submission
            ├── discussions.html            # Community discussions feed
            ├── css/
            │   ├── style.css               # Main design system & component styles
            │   ├── feedback.css            # Feedback page styles
            │   └── responsive.css          # Media queries (1024px, 768px, 480px)
            ├── js/
            │   ├── api.js                  # Data layer (localStorage → fetch())
            │   ├── main.js                 # index.html interactions
            │   ├── feedback.js             # Feedback form logic
            │   └── discussions.js          # Discussions feed logic
            └── assets/
                ├── icons/
                │   └── README.md
                └── images/
```

---

## Tech Stack

| Layer    | Technology                                                             |
|----------|------------------------------------------------------------------------|
| Frontend | HTML5, CSS3, Vanilla JavaScript                                        |
| Backend  | Java Servlets + Hibernate + MySQL + Maven + Apache Tomcat *(planned)*  |

---

## Running the Frontend

No build step required. Serve with Python's built-in HTTP server:

```bash
cd src/main/webapp
python3 -m http.server 8080
```

Then open: [http://localhost:8080](http://localhost:8080)

---

## Pages

| File               | Description                        |
|--------------------|------------------------------------|
| `index.html`       | Landing page — hero, categories, how it works, FAQ |
| `feedback.html`    | Anonymous feedback submission form |
| `discussions.html` | Community discussions feed with filters, search & upvotes |

---

## Features Implemented (Frontend)

### 🏠 Landing Page (`index.html` + `main.js`)
- Retro-brutalist hero section with large typographic headline and tilted speech bubbles
- Yellow navbar with logo, nav links, and CTA button
- Mobile hamburger menu with collapsible navigation
- Smooth scrolling for all anchor links
- FAQ accordion — single open at a time
- Category cards linking to filtered discussions feed
- "How It Works" numbered steps section
- Animated hero headline on page load (staggered fade-in)
- Navbar scroll state (adds `scrolled` class after 50px)
- Toast notification utility (`showToast`)

### 📝 Feedback Page (`feedback.html` + `feedback.js`)
- Anonymous feedback submission form (no login required)
- Category selector (Facilities, Academics, Admin, Events, Safety, Other)
- Character counter with live update (warns at 450, blocks at 500)
- Client-side validation with inline field-level error messages
- Success state: hides form, shows confirmation with submitted title
- "Submit another" button to reset and re-show the form
- Error clearing on field focus

### 💬 Discussions Page (`discussions.html` + `discussions.js`)
- Discussions feed rendered from API data
- Category filter tabs (auto-selects from `?category=` URL param)
- Search input with 300 ms debounce
- Sort controls (Latest, Most Upvoted, Resolved)
- Upvote button — calls API, updates count, shows voted state, shows toast
- Status badges: Pending / In Progress / Resolved
- Empty state message when no results match filters
- Safe DOM rendering via `createElement` / `textContent` (no XSS risk)

### 🎨 Design System (`style.css` + `responsive.css`)
- Full CSS custom property palette (colors, typography scale, spacing scale)
- Retro-brutalist aesthetic: thick black borders, hard offset box shadows, bold typography
- Fully responsive: 1024 px (tablet), 768 px (mobile-landscape), 480 px (mobile-portrait)

---

## Backend Integration Notes

`js/api.js` exposes a `window.CampusVoiceAPI` object with three async methods:

| Method | Current Implementation | Planned Endpoint |
|--------|------------------------|------------------|
| `submitFeedback(data)` | Saves to `localStorage` | `POST /CampusVoice/api/feedback` |
| `getFeedback(filters)` | Reads from `localStorage` | `GET /CampusVoice/api/feedback` |
| `upvoteFeedback(id)` | Updates `localStorage` | `POST /CampusVoice/api/vote` |

All methods are `async` / `Promise`-based so the only change needed for backend integration is replacing the localStorage logic with `fetch()` calls. All paths are relative, compatible with Tomcat context path `/CampusVoice/`.

---

## Color Palette

Defined as CSS custom properties on `:root` in `css/style.css`:

```css
/* Colors */
--color-yellow:        #FFD43B;   /* Primary accent — navbar, buttons, highlights */
--color-yellow-hover:  #F5C800;   /* Button hover state */
--color-orange-red:    #CF3020;   /* Hero background */
--color-orange-red-2:  #F04A23;   /* Gradient end / accent */
--color-cream:         #FFF5E6;   /* Primary text on dark backgrounds */
--color-cream-dark:    #F5E8D0;   /* Secondary cream */
--color-maroon:        #75192D;   /* Footer / stats bar background */
--color-maroon-dark:   #5A1222;   /* Dark maroon accents */
--color-maroon-text:   #8B1A2F;   /* Text inside speech bubbles */
--color-black:         #0A0A0A;   /* Borders, shadows, body text */
--color-white:         #FFFFFF;   /* Pure white */
--color-red-dot:       #E03030;   /* Logo dot */
--color-nav-bg:        #FFD43B;   /* Navbar background alias */
--color-hero-bg:       #CF3020;   /* Hero section background alias */
--color-footer-bg:     #75192D;   /* Footer background alias */

/* Typography — font weights */
--font-weight-black:      900;
--font-weight-extrabold:  800;
--font-weight-bold:       700;
--font-weight-semibold:   600;
--font-weight-normal:     400;

/* Typography — size scale */
--text-xs:    0.6875rem;  /* 11px */
--text-sm:    0.8125rem;  /* 13px */
--text-base:  1rem;       /* 16px */
--text-md:    1.125rem;   /* 18px */
--text-lg:    1.25rem;    /* 20px */
--text-xl:    1.5rem;     /* 24px */
--text-2xl:   2rem;       /* 32px */
--text-3xl:   2.5rem;     /* 40px */
--text-hero:  clamp(3.5rem, 7vw, 6rem);  /* 56–96px responsive */

/* Spacing scale */
--space-1:   0.25rem;
--space-2:   0.5rem;
--space-3:   0.75rem;
--space-4:   1rem;
--space-6:   1.5rem;
--space-8:   2rem;
--space-10:  2.5rem;
--space-12:  3rem;
--space-16:  4rem;

/* Layout */
--section-pad-y: clamp(3rem, 7vw, 6rem);

/* Transitions */
--transition-fast: 150ms ease;
--transition-base: 200ms ease;
```

---

## Contributing

1. Fork the repo and create a feature branch.
2. Keep frontend changes inside `src/main/webapp/`.
3. Follow the existing CSS variable system — do not hardcode colors.
4. Test at 480 px, 768 px, and 1024 px breakpoints before submitting a PR.

---

> Built by students. For students. 🎓
