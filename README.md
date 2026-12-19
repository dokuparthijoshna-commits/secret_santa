# Secret Santa, Sorted — AWS Winter Hacks 2026

> *"The joy of giving. The magic of surprises. The secret stays safe."*

## Current Status: Frontend Complete

The React + Vite application in `frontend/` implements the complete Secret Santa user experience, pairing a bright Drawnames-inspired generator flow with four signature capabilities:

1. **AI Gift Intelligence**: Recommends gifts matched to hobbies, desired items, favourite colour, snacks, dislikes, and group budget—plus a Custom Gift Finder usable by anyone.
2. **Anonymous Ask Your Santa**: Two-way masked Q&A between givers (from the Reveal dialog) and recipients (from the Dashboard inbox).
3. **Privacy-First Assignment Engine**: Supports custom exclusions and organiser-blind draws so even the host never sees the full pairing map.
4. **Sustainable Gift Mode**: Group-wide or individual eco-friendly preferences and curated handmade, reusable, locally sourced, and zero-packaging gift suggestions.

### Implemented Pages & Components

- **Pages (`frontend/src/pages/`)**
  - `Home.jsx`: Drawnames-style Secret Santa Generator starter card (`What's your name?`), live Christmas 2026 countdown, and feature highlights.
  - `Login.jsx`: Sign In, Create Account, Email Verification tabs, and instant guest access profiles (`Joshna`, `Rahul`, `Priya`, `Ananya`).
  - `Dashboard.jsx`: 4-step exchange checklist, group cards with copyable invite links, participant wishlist readiness roster, organiser privacy shield + blind draw button, and incoming anonymous Santa inbox.
  - `CreateGroup.jsx`: 4-step setup wizard (`Participants` → `Restrictions` → `Details` → `Publish`) with exclusion rules, budget/currency, invite code generator, and Sustainable Gift Mode toggle.
  - `JoinGroup.jsx`: Live event preview by joining code (sample codes: `WINTER26`, `ECOSWAP6`).
  - `Wishlist.jsx`: Interests tags, favourite colour & snacks, desired gifts, dislikes/avoid list, category chips, sustainable gift preferences, and optional wishlist URL.
  - `Reveal.jsx`: Interactive wax-seal envelope unwrap (`AssignmentCard`), recipient wishlist viewer, gift progress tracker, and Anonymous Ask Your Santa dialog.
  - `Recommendations.jsx`: Personalised Gift Finder with target budget slider, Sustainable Gift Mode toggle, vibe filters, and shortlist counter.
- **Components (`frontend/src/components/`)**
  - `Navbar.jsx`, `Countdown.jsx`, `GiftCard.jsx`, `AssignmentCard.jsx`
- **Services (`frontend/src/services/`)**
  - `auth.js` (Cognito-ready contract), `api.js` (API Gateway / DynamoDB / Bedrock-ready contract backed by `localStorage` for frontend preview)

### Running Locally on Windows

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).
