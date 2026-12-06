# Muslim Matrimony Matching Service Backend

Fastify + TypeScript + Prisma backend for a WhatsApp-first private Muslim matrimony MVP. The API supports real admin-managed profile onboarding, preferences, payment and biodata state, activation, deterministic match generation, anonymous previews, responses, mutual interest, admin approval, contact sharing, WhatsApp message records, optional Baileys WhatsApp Web delivery, and audit logs.

WhatsApp delivery can run in `mock` mode or `baileys` mode. API actions and database writes are real in both modes.

## Setup

```bash
npm install
cp .env.example .env
docker compose up -d
npx prisma migrate dev
npm run seed
npm run dev
```

In a second terminal, start the React admin dashboard:

```bash
npm run admin:dev
```

Open `http://127.0.0.1:5173`. The dashboard proxies API calls to `http://localhost:3000`.

## Environment

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/matrimony?schema=public"
PORT=3000
ADMIN_API_KEY="change-this-to-a-secure-random-key"
WHATSAPP_AUTH_DIR=".baileys_auth"
WHATSAPP_AUTO_CONNECT=false
WHATSAPP_DELIVERY_MODE=mock
WHATSAPP_VERIFY_TOKEN=""
```

Admin endpoints require:

```http
x-admin-api-key: change-this-to-a-secure-random-key
```

## Scripts

- `npm run dev` starts the API in watch mode.
- `npm run build` compiles TypeScript.
- `npm run start` runs the compiled server.
- `npm run seed` creates 5 groom profiles, 5 bride profiles, preferences, and generated matches.
- `npm run test` runs Vitest.
- `npm run admin:dev` starts the React/Tailwind admin dashboard.
- `npm run admin:check` typechecks the admin dashboard.
- `npm run admin:build` builds the admin dashboard to `dist-admin/`.

## Admin Dashboard

The dashboard supports the manual MVP operations:

- View seeded and newly created profiles.
- Create profiles with preferences.
- Mark payment as paid or waived.
- Approve biodata and activate profiles.
- Generate matches for a selected profile.
- Review matches and anonymous profile previews.
- Prepare preview text before sending.
- Admin approve-send WhatsApp previews.
- Record mock WhatsApp replies, including `9066633895`.
- Mark mutual interest manually.
- Admin approve or reject matches.
- Share contact only after approval.
- Load latest audit logs.

## API Examples

Create a profile with optional preferences:

```bash
curl -X POST http://localhost:3000/profiles \
  -H 'Content-Type: application/json' \
  -d '{
    "gender": "GROOM",
    "fullName": "Sample User",
    "age": 27,
    "height": "5'\''8",
    "city": "Bengaluru",
    "nativePlace": "Hubli",
    "education": "B.E.",
    "profession": "Software Engineer",
    "incomeRange": "15-25L",
    "maritalStatus": "Never married",
    "community": "Sunni",
    "religiousPractice": "Practicing",
    "familySummary": "Educated Muslim family",
    "guardianPhone": "+919876543210",
    "candidatePhone": "+919876543211",
    "preference": {
      "preferredAgeMin": 22,
      "preferredAgeMax": 26,
      "preferredCities": ["Bengaluru", "Hubli"],
      "preferredEducation": ["B.E.", "B.Tech", "B.Sc"],
      "preferredProfessions": ["Software Engineer", "Doctor", "Teacher"],
      "minimumIncomeRange": "6-10L",
      "preferredCommunities": ["Sunni"],
      "religiousPreference": "Practicing",
      "workingAfterMarriagePreference": "Flexible",
      "relocationPreference": "Flexible",
      "dealBreakers": []
    }
  }'
```

Update payment and biodata, then activate:

```bash
curl -X PATCH http://localhost:3000/profiles/PROFILE_ID/payment \
  -H 'Content-Type: application/json' \
  -d '{"paymentStatus":"PAID","paymentAmount":500}'

curl -X PATCH http://localhost:3000/profiles/PROFILE_ID/biodata \
  -H 'Content-Type: application/json' \
  -d '{"biodataStatus":"APPROVED","biodataUrl":"private-file-url"}'

curl -X PATCH http://localhost:3000/profiles/PROFILE_ID/activate
```

Generate and list matches:

```bash
curl -X POST http://localhost:3000/matches/generate \
  -H 'Content-Type: application/json' \
  -d '{"profileId":"PROFILE_ID"}'

curl 'http://localhost:3000/profiles/PROFILE_ID/matches?limit=20&minScore=60'
```

Prepare an anonymous WhatsApp preview for admin review:

```bash
curl -X POST http://localhost:3000/matches/MATCH_ID/send-preview \
  -H 'Content-Type: application/json' \
  -d '{"recipient":"A"}'
```

Admin approves and sends that preview. In `mock` mode this stores/logs the message. In `baileys` mode this sends through WhatsApp Web:

```bash
curl -X POST http://localhost:3000/admin/matches/MATCH_ID/approve-send-preview \
  -H 'Content-Type: application/json' \
  -H 'x-admin-api-key: change-this-to-a-secure-random-key' \
  -d '{"recipient":"A"}'
```

## WhatsApp Delivery Modes

Default safe mode:

```bash
WHATSAPP_DELIVERY_MODE=mock
```

Real WhatsApp Web testing mode:

```bash
WHATSAPP_DELIVERY_MODE=baileys
```

To test real WhatsApp delivery with Baileys:

```bash
npm run dev

curl -X POST http://localhost:3000/whatsapp/connect \
  -H 'x-admin-api-key: change-this-to-a-secure-random-key'
```

Open the QR page and scan it from WhatsApp Linked Devices:

```text
http://localhost:3000/whatsapp/qr
```

After the WhatsApp status is connected, admin-approved preview sends and contact sharing will send to:

```ts
recipient.candidatePhone ?? recipient.guardianPhone
```

For example, seeded `G-1001` uses `+919066633895` as candidate phone.

Record replies:

```bash
curl -X POST http://localhost:3000/matches/MATCH_ID/respond \
  -H 'Content-Type: application/json' \
  -d '{"profileId":"PROFILE_ID","response":"INTERESTED"}'

curl -X POST http://localhost:3000/webhooks/whatsapp/mock-reply \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+919066633895","matchId":"MATCH_ID","message":"1"}'
```

Admin approval and contact sharing:

```bash
curl -X POST http://localhost:3000/admin/matches/MATCH_ID/approve \
  -H 'Content-Type: application/json' \
  -H 'x-admin-api-key: change-this-to-a-secure-random-key' \
  -d '{"adminNotes":"Looks good. Both families approved."}'

curl -X POST http://localhost:3000/admin/matches/MATCH_ID/share-contact \
  -H 'x-admin-api-key: change-this-to-a-secure-random-key'
```

Audit logs:

```bash
curl 'http://localhost:3000/admin/audit-logs?limit=50' \
  -H 'x-admin-api-key: change-this-to-a-secure-random-key'
```

## Full MVP Test Flow

1. Create profile with preferences.
2. Update payment status to `PAID` or `WAIVED`.
3. Update biodata status to `APPROVED`.
4. Activate profile.
5. Generate matches for `profileId`.
6. List profile matches.
7. Prepare preview to A for admin review.
8. Admin approve-send preview to A.
9. Mock reply from A: interested.
10. Prepare preview to B for admin review.
11. Admin approve-send preview to B.
12. Mock reply from B: interested.
13. Confirm match status is `MUTUAL_INTEREST`.
14. Admin approve match.
15. Share contact.
16. Check audit logs.

## Privacy Rules

Anonymous match previews never include full name, guardian phone, candidate phone, photo URL, or biodata URL. Contact sharing is allowed only after both sides are interested and admin has approved the match.
