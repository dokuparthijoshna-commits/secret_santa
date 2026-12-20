# Secret Santa, Sorted — AWS Winter Hacks 2026

> *"The joy of giving. The magic of surprises. The secret stays safe."*

A complete, privacy-first, cloud-ready Secret Santa gift exchange platform built with React + Vite and AWS Amplify Gen 2 (Amazon Cognito, AppSync, AWS Lambda, Amazon DynamoDB, and optional Amazon Bedrock AI recommendations with a deterministic local catalog fallback).

## Key Features

1. **Gift Recommendations + Real Store Redirects**: Recommends gifts tailored to hobbies, desired items, favourite colour, food, dislikes, and budget—with direct external purchase links (**Amazon.in**, **Flipkart**, and **Etsy** for INR; **Amazon**, **Google Shopping**, and **Etsy** for USD/EUR/GBP). Supports optional **Amazon Bedrock** inference with automatic fallback to the local catalog when `BEDROCK_MODEL_ID` is unset or unavailable.
2. **Sustainable Gift Mode**: Group-wide or per-user preferences for handmade, reusable, locally sourced, and zero-packaging gift ideas.
3. **Privacy-First Blind Assignment Engine**: Uses cryptographically random shuffling (`crypto.randomInt`) and augmenting-path bipartite matching to guarantee zero self-assignments, unique 1-to-1 pairings, exclusion enforcement, impossible-constraint detection, and organiser-blind draws.
4. **Late Participant Dropout & Safe Reassignment**: Organisers can remove a participant from the Dashboard (`Remove & Reopen Draw`), automatically cleaning up their exclusions, revoking their event index, clearing stale pairings/messages, and allowing a safe fresh draw.
5. **Anonymous Ask Your Santa**: Two-way SHA-256-masked Q&A between givers (Reveal screen) and recipients (Dashboard inbox).

## Application Pages

- `Home.jsx` (`/`): Warm cream landing page with live Christmas 2026 countdown pill, festive SVGs, `"What's your name?"` starter card, and 3 feature highlights.
- `Login.jsx` (`/login`): Split-screen Welcome / Sign In page with string lights, glowing wax-seal envelope, `Join as guest`, `Sign In | Create Account` tabs, email verification, and 4 quick user profiles (`Joshna`, `Rahul`, `Priya`, `Ananya`).
- `Dashboard.jsx` (`/dashboard`): 4-step checklist, copyable invite links, participant management + dropout/reassignment, organiser privacy shield + blind draw trigger, and incoming Anonymous Santa inbox.
- `CreateGroup.jsx` (`/create`): 4-step setup wizard (`Participants` → `Restrictions` → `Details` → `Publish`).
- `JoinGroup.jsx` (`/join`): Live event preview by join code (seeded sample codes: `WINTER26`, `ECOSWAP6`).
- `Wishlist.jsx` (`/wishlist`): Interests, colour, snacks, desired gifts, dislikes/avoid list, category chips, sustainable preferences, and optional external wishlist URL.
- `Reveal.jsx` (`/reveal`): Interactive wax-seal envelope reveal, recipient wishlist with **Shop online** links, gift progress tracker, and Anonymous Ask Your Santa chat.
- `Recommendations.jsx` (`/recommendations`): Interactive Gift Finder with `"Add wish or link..."` bar, filter chip strip, budget slider, Sustainable Gift Mode, sort & **Surprise pick**, saved shortlist, copy link, real store redirects, and AI source indicator (`Amazon Bedrock` vs `Smart Local Catalog`).

## Running Locally (Zero-Card / Zero-Docker AWS Emulation)

Run the real TypeScript Lambda handler (`handler.ts`) and AWS DynamoDB SDK (`@aws-sdk/lib-dynamodb`) against a local `moto_server` DynamoDB endpoint:

```powershell
# From the repository root:
powershell -ExecutionPolicy Bypass -File .\start-local-aws.ps1
```

This starts:
1. `moto_server` DynamoDB emulator on `http://127.0.0.1:5000`
2. Local AWS Lambda/DynamoDB API (`backend/local-aws-server.ts`) on `http://127.0.0.1:4000` (automatically seeds demo users and `WINTER26` / `ECOSWAP6`)
3. Vite frontend on `http://localhost:5173` (proxied via `/local-aws`)

## Frontend-Only Demo Mode

```powershell
cd frontend
npm ci
npm run dev
```

When neither `amplify_outputs.json` nor the Local AWS server is active, the app automatically falls back to browser `localStorage` demo mode.

## Automated Testing & Verification

```powershell
# TypeScript check
.\frontend\node_modules\.bin\tsc.cmd -p .\frontend\tsconfig.json --noEmit

# Production Vite build
npm.cmd --prefix .\frontend run build

# DynamoDB + Assignment Engine + Dropout + Privacy + Bedrock Validator tests
.\frontend\node_modules\.bin\tsx.cmd --test .\tests\secret_santa.test.ts
```

## Four-Account Live Demo Script

1. Open `/` and enter a name (e.g. `Joshna`), then click **Start Exchange**.
2. On `/login`, click the **Joshna** quick profile avatar (or sign in with `joshna@example.com` / `Winter2026!`).
3. On **Dashboard**, inspect **Christmas Secret Santa 2026** (`WINTER26`, already drawn with exclusion `Rahul ↛ Priya`) and **Studio Eco Gift Swap** (`ECOSWAP6`, open registration).
4. Open **Reveal** as **Joshna** to unwrap **Rahul**, check his wishlist, click **Shop online**, and send an anonymous question.
5. Switch to **Rahul** (`/login`) and check the **Anonymous Ask Your Santa** inbox on Dashboard to reply without seeing who his Santa is.
6. Open **Gift Finder** (`/recommendations`) to demonstrate budget capping, dislike filtering, **Sustainable Gift Mode**, **Surprise pick**, and real store redirects (**Amazon.in**, **Flipkart**, **Etsy**).
7. On **Dashboard**, demonstrate removing a participant (`×`) and safely reopening & re-drawing on an open/drawn group.

## Deploying to Live AWS (Requires Active Billing / Credits)

1. Install AWS CLI v2 and configure an SSO profile (do not commit credentials or keys).
2. Ensure your IAM role includes Amplify Gen 2 backend deployment permissions.
3. Optional: enable **Amazon Bedrock** model access in your region and set `BEDROCK_MODEL_ID` (default IAM policy targets `anthropic.claude-3-haiku-20240307-v1:0`). When deploying the live Lambda with Bedrock enabled, install `@aws-sdk/client-bedrock-runtime` in `frontend/`.
4. Run from `frontend/`:

   ```powershell
   aws configure sso --profile secret-santa-dev
   aws sso login --profile secret-santa-dev
   $env:AWS_PROFILE = "secret-santa-dev"
   $env:AWS_REGION = "ap-south-1"
   npm run backend:sandbox
   ```

5. For production hosting, connect this repository to **AWS Amplify Hosting**. The root `amplify.yml` deploys the Gen 2 backend (`npx ampx pipeline-deploy`), generates `amplify_outputs.json`, and builds `frontend/dist`.

## AWS Tasks Requiring Manual Account Action

- Adding a valid billing/payment method (or activating credits) in your AWS account (`151790885690` previously returned `SubscriptionRequiredException` / `UnauthorizedException` for CloudFormation/DynamoDB/Amplify).
- Enabling Amazon Bedrock model access in the AWS Console if you want live LLM recommendations instead of the local catalog fallback.
- Connecting your Git repository to AWS Amplify Hosting for a public live URL.
