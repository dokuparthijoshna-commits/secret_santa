# Secret Santa, Sorted — AWS Winter Hacks 2026

> *"The joy of giving. The magic of surprises. The secret stays safe."*

## Current Status: Frontend + AWS Backend Scaffold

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
  - `auth.js` uses local demo auth until Amplify outputs are present, then uses Cognito.
  - `api.js` uses local storage for demo mode and an authenticated Amplify Data API backed by Lambda and DynamoDB when configured.
- **AWS backend (`frontend/amplify/`)**
  - Cognito email/password authentication, authenticated AppSync operations, a Lambda business-logic handler, and a DynamoDB event table.

The AWS backend is scaffolded but has **not yet been deployed**. Live AWS credentials and Amplify deployment permissions are required before the application can connect to cloud resources.

### Running Locally on Windows

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Running with Local AWS Backend (Zero-Card / Zero-Docker)

Run the real TypeScript Lambda handler (`handler.ts`) and AWS DynamoDB SDK (`@aws-sdk/lib-dynamodb`) against a local `moto_server` DynamoDB endpoint:

```powershell
# From the repository root:
.\start-local-aws.ps1
```

This starts:
1. `moto_server` AWS DynamoDB emulator on `http://127.0.0.1:5000`
2. Local AWS Lambda/DynamoDB API (`backend/local-aws-server.ts`) on `http://127.0.0.1:4000`
3. Vite frontend on `http://localhost:5173` (automatically connected via `/local-aws`)

Run automated DynamoDB + privacy + assignment tests:

```powershell
.\frontend\node_modules\.bin\tsx.cmd --test .\tests\secret_santa.test.ts
```

### Deploy a development backend to AWS (when account verification is complete)

1. Install the AWS CLI and configure AWS IAM Identity Center (SSO) with an AWS profile in `ap-south-1`. Do not paste access keys into the repository or chat.
2. Ensure the profile has the AWS managed `AmplifyBackendDeployFullAccess` policy.
3. From PowerShell:

   ```powershell
   aws configure sso --profile secret-santa-dev
   aws sso login --profile secret-santa-dev
   aws sts get-caller-identity --profile secret-santa-dev
   cd frontend
   $env:AWS_PROFILE = "secret-santa-dev"
   $env:AWS_REGION = "ap-south-1"
   npm run backend:sandbox
   ```

   Amplify provisions an isolated development backend and generates `amplify_outputs.json` locally. Keep the sandbox command running while developing; stop it with Ctrl+C.
4. In another terminal, run `npm run dev`. The app detects the generated outputs and uses Cognito and the AWS API. Without outputs, it stays in local demo mode.
5. To remove the sandbox resources when finished, run `npm run backend:delete-sandbox`.

Cloud sandboxes are for development, not production. Event data uses a retained DynamoDB table; deleting the sandbox does not automatically delete that table. Review and remove retained resources in AWS only when you are sure you no longer need the data.

### Host the app with Amplify

The repository-root `amplify.yml` configures Amplify Hosting for the `frontend/` monorepo app and deploys the Gen 2 backend for each connected branch. Create an Amplify Hosting app from this repository, select the branch, set the app's region to `ap-south-1`, and assign a service role with the Amplify Gen 2 backend deployment permissions. Hosting supplies `AWS_BRANCH` and `AWS_APP_ID` to the build. The build generates `amplify_outputs.json` before Vite builds and packages the frontend.
