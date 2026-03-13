# CampusAI — Full Implementation Plan

## Stack
| Layer | Technology | Free Tier |
|-------|-----------|-----------|
| Mobile | React Native + Expo | Free (Expo Go) |
| Backend | FastAPI | Railway ($5 credit/mo) |
| Database | Supabase Postgres | 500MB free |
| File Storage | Supabase Storage | 1GB free |
| Auth | Supabase Auth | 50k MAU free |
| AI | Claude 3.5 Haiku | ~$0.001/file |
| Push | Expo Push Notifications | Free |

## Phase Checklist

- [x] **Phase 1** — Project structure + Supabase schema + Backend shell + Mobile skeleton
- [ ] **Phase 2** — Auth screens (Login/Register) + Supabase auth integration + Token storage
- [ ] **Phase 3** — Timetable onboarding + Claude parser endpoint + Subject confirmation UI
- [ ] **Phase 4** — File upload + Claude classification endpoint + Auto-filing + Subject folder view
- [ ] **Phase 5** — Calendar screen + Deadline management + Push notifications
- [ ] **Phase 6** — Search + Dashboard polish + Error handling + Final build

## Running the Project

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env   # fill in your keys
uvicorn main:app --reload --port 8000
```

### Mobile
```bash
cd mobile
npm install
npx expo start
# Scan QR with Expo Go app on your Android phone
```

## Environment Variables Needed
- `SUPABASE_URL` — from Supabase project settings
- `SUPABASE_SERVICE_KEY` — service role key (backend only)
- `ANTHROPIC_API_KEY` — from console.anthropic.com
- `SUPABASE_ANON_KEY` — for mobile client

## Supabase Setup
1. Create project at supabase.com
2. Run `backend/schema.sql` in the SQL editor
3. Enable Storage bucket named `campusai-files`
4. Copy URL + keys to .env files
