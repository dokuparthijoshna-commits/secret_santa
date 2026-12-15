# Secret Santa, Sorted — AWS Winter Hacks 2026

> *"The joy of giving. The magic of surprises. The secret stays safe."*

## Phase 1 Status: Complete (React Frontend + Festive Winter UI)

Phase 1 delivers the full React + Vite frontend in `frontend/` with a Midnight Evergreen & Candlelight Gold Christmas UI, responsive navigation, accessible forms/modals, and a local mock service layer (`localStorage`-backed) ready for Phase 2–5 AWS integration.

### Implemented Pages & Components

- **Pages (`frontend/src/pages/`)**
  - `Home.jsx`: Hero banner, live Christmas 2026 countdown, "How It Works" flow, and feature highlights.
  - `Login.jsx`: Sign In, Sign Up, Email Verification tabs + one-click Phase 1 Demo Profile switcher (Joshna, Rahul, Priya, Ananya).
  - `Dashboard.jsx`: User events overview, upcoming exchange countdown, wishlist status, and private reveal preview.
  - `CreateGroup.jsx`: Event configuration, budget & currency, random join code generator, and exclusion rules builder.
  - `JoinGroup.jsx`: Live event preview by joining code (pre-seeded codes: `WINTER26`, `AWSHACK6`).
  - `Wishlist.jsx`: Interests tags, favourite colour & snacks, desired gifts, dislikes/avoid list, categories, and optional wishlist URL.
  - `Reveal.jsx`: Interactive sealed-to-unwrapped private assignment vault, recipient wishlist, gift prep status tracker, and Anonymous Ask Your Santa dialog.
  - `Recommendations.jsx`: Budget-capped AI Gift Recommendation preview with dislike filtering and vibe filters.
- **Components (`frontend/src/components/`)**
  - `Navbar.jsx`, `Countdown.jsx`, `GiftCard.jsx`, `AssignmentCard.jsx`
- **Services (`frontend/src/services/`)**
  - `auth.js` (Cognito-ready contract), `api.js` (API Gateway / DynamoDB / Bedrock-ready contract)

### Running Locally on Windows

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).
