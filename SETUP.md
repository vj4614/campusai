# CampusAI — Complete Setup Guide

## Prerequisites
- Node.js 18+ and npm
- Python 3.11+
- Android phone with Expo Go installed (search "Expo Go" on Play Store)
- Accounts: Supabase (free), Anthropic (pay-as-you-go), Railway (free $5 credit)

---

## Step 1 — Supabase Setup (10 min)

### 1.1 Create project
1. Go to https://supabase.com → New Project
2. Choose a name (e.g. `campusai`) and a strong database password
3. Select the region closest to you
4. Wait ~2 minutes for project to spin up

### 1.2 Run the schema
1. In your Supabase dashboard → **SQL Editor** → **New query**
2. Paste the entire contents of `backend/schema.sql`
3. Click **Run** — you should see "Success. No rows returned"

### 1.3 Create Storage bucket
1. Go to **Storage** in left sidebar → **New bucket**
2. Name: `campusai-files`
3. Toggle **Public bucket**: OFF (keep it private)
4. Click **Create bucket**

### 1.4 Get your keys
Go to **Settings** → **API** and copy:
- **Project URL** → `SUPABASE_URL`
- **service_role** key (under "Project API keys") → `SUPABASE_SERVICE_KEY`
- **anon** key → `SUPABASE_ANON_KEY` (for mobile)

---

## Step 2 — Anthropic API Key (2 min)

1. Go to https://console.anthropic.com
2. **API Keys** → **Create Key**
3. Copy the key → `ANTHROPIC_API_KEY`
4. Add $5 credit (minimum) to your account — each file classification costs ~$0.001

---

## Step 3 — Backend Setup

```bash
cd campusai/backend

# Create .env file
cp .env.example .env
```

Edit `.env` with your actual values:
```env
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
ANTHROPIC_API_KEY=sk-ant-api03-...
SECRET_KEY=any-random-string-you-make-up-for-cron-security
```

```bash
# Install dependencies
pip install -r requirements.txt

# Run locally
uvicorn main:app --reload --port 8000

# Test it
curl http://localhost:8000/health
# Should return: {"status":"healthy"}
```

### Optional: View API docs
Open http://localhost:8000/docs in your browser — full Swagger UI.

---

## Step 4 — Mobile Setup

```bash
cd campusai/mobile

# Install dependencies
npm install

# Create .env
cp .env.example .env
```

Edit `.env`:
```env
# For Android emulator (localhost maps to 10.0.2.2)
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000

# For physical Android device — use your computer's local IP
# Find it with: ipconfig (Windows) or ifconfig (Mac/Linux)
EXPO_PUBLIC_API_URL=http://192.168.1.XXX:8000

EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

```bash
# Start Expo
npx expo start

# Press 'a' to open on Android emulator, or scan QR with Expo Go on your phone
```

> **Important for physical device**: Your phone and computer must be on the same Wi-Fi network.

---

## Step 5 — First Run Flow

1. Open CampusAI on your phone
2. **Register** with email + password
3. **Upload timetable** — take a photo of your college timetable or upload the PDF
4. Claude extracts your subjects — review and edit them
5. Tap **Save & start organising** → you're in!

---

## Step 6 — Deploy Backend to Railway (free)

Railway gives $5/month free credit — enough for a small always-on backend.

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# From backend directory
cd campusai/backend
railway init    # creates new project
railway up      # deploys

# Set environment variables in Railway dashboard
# Go to your project → Variables → add all 4 env vars
```

After deployment, Railway gives you a URL like `https://campusai-backend.up.railway.app`.

Update your mobile `.env`:
```env
EXPO_PUBLIC_API_URL=https://campusai-backend.up.railway.app
```

---

## Step 7 — Build Android APK

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo account (create free account at expo.dev)
eas login

# From mobile directory
cd campusai/mobile

# Update eas.json — replace "your-eas-project-id" with your actual project ID
# Run: eas init  to create project and get the ID

eas build --platform android --profile preview
```

EAS builds on Expo's servers (free tier: 30 builds/month). You'll get a download link for the APK (~15 min build time). Share the link with your beta testers.

---

## Step 8 — Set Up Daily Deadline Reminders (optional)

Use https://cron-job.org (free) to call your backend daily.

1. Create account at cron-job.org
2. New cronjob:
   - URL: `https://your-railway-app.railway.app/api/admin/send-reminders`
   - Schedule: Daily at 08:00
   - Add header: `X-Cron-Secret: your-SECRET_KEY-value`
   - Method: POST

---

## Cost Breakdown (free tier)

| Service | Free Tier | Expected usage |
|---------|-----------|----------------|
| Supabase | 500MB DB, 1GB storage | ✅ Covers ~500 files |
| Anthropic | Pay-as-you-go | ~$0.001/file = $1 per 1000 files |
| Railway | $5/month credit | ✅ Enough for light usage |
| Expo EAS | 30 builds/month | ✅ More than enough |
| cron-job.org | Free | ✅ |

---

## Troubleshooting

### "Network request failed" on phone
- Check your phone and computer are on same Wi-Fi
- Use your computer's local IP (not localhost/127.0.0.1) in `EXPO_PUBLIC_API_URL`
- Make sure backend is running: `uvicorn main:app --reload --port 8000`

### "Invalid or expired token"
- Token refresh is automatic — try logging out and back in
- Check `SUPABASE_SERVICE_KEY` is the **service_role** key, not the anon key

### Claude returns UNKNOWN subject
- This happens when confidence < 60% — the file goes to the review queue
- The app shows a warning — tap "Edit" to manually assign the subject
- Improve accuracy by uploading clearer PDFs with subject names visible

### Timetable parse fails
- Try a cleaner/higher-res image of the timetable
- Or skip and add subjects manually on the confirmation screen

### File upload timeout
- Large files (>5MB) may timeout on slow connections
- The upload timeout is set to 60s in `api.ts`

---

## Project File Structure

```
campusai/
├── backend/
│   ├── main.py                    ← FastAPI app entry point
│   ├── config.py                  ← Settings / env vars
│   ├── database.py                ← Supabase client
│   ├── auth_middleware.py         ← JWT verification
│   ├── schema.sql                 ← Run this in Supabase
│   ├── requirements.txt
│   ├── models/schemas.py          ← Pydantic models
│   ├── routers/
│   │   ├── auth.py               ← Register, login, refresh
│   │   ├── subjects.py           ← CRUD + timetable parse
│   │   ├── files.py              ← Upload, classify, search
│   │   ├── deadlines.py          ← Deadline CRUD
│   │   ├── profile.py            ← Profile + dashboard stats
│   │   └── admin.py              ← Cron: push notifications
│   └── services/
│       ├── claude_service.py     ← Timetable parser + file classifier
│       ├── storage_service.py    ← Supabase Storage upload/delete
│       └── notification_service.py ← Expo push notifications
│
└── mobile/
    ├── App.tsx                    ← Root component
    ├── app.json                   ← Expo config
    ├── eas.json                   ← EAS Build config
    └── src/
        ├── navigation/            ← Root, Auth, Onboarding, Tab navigators
        ├── screens/
        │   ├── auth/              ← Login, Register
        │   ├── onboarding/        ← TimetableUpload, SubjectConfirm
        │   ├── dashboard/         ← Home screen
        │   ├── subjects/          ← Subject list + detail
        │   ├── upload/            ← AI upload flow
        │   ├── calendar/          ← Calendar + deadlines
        │   └── search/            ← Full-text search
        ├── components/common/     ← FileCard, DeadlineCard, etc.
        ├── services/
        │   ├── api.ts            ← Axios client + all API methods
        │   └── notifications.ts  ← Expo push registration
        ├── store/index.ts         ← Zustand global state
        └── theme/index.ts         ← Colors, spacing, typography
```
