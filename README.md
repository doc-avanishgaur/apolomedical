# Bloom Pharmacy Full-Stack System (A-Polo Pharmacy)

Repository layout:
- **`admin/`** — React.js + Vite + Tailwind CSS v4 + React Router + TanStack Query + React Hook Form + Zod + Lucide Icons (owner/pharmacist/staff counter dashboard)
- **`server/`** — Node.js + Express.js + MongoDB/Mongoose + Zod + Tesseract.js + Sharp + ExcelJS (REST API `/api/v1`, ACID stock engine, private OCR pipeline, public catalogue allowlist)
- **`AdarshMedicalStore/`** — Existing public Bloom Next.js storefront (connected to `GET /api/v1/public/catalogue` with stale-data/offline fallback)

> Standalone adapter for static HTML Bloom sites: `server/public-adapter/bloom-api-adapter.js`

---

## 1. Local MongoDB Replica Set Setup (Required for Transactions)

Multi-document ACID transactions (preventing negative stock and partial multi-line saves) require a MongoDB replica set.

### Windows (using installed MongoDB 8.0)
```powershell
New-Item -ItemType Directory -Force -Path "C:\data\bloom-rs0" | Out-Null
& "C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --replSet rs0 --port 27017 --dbpath "C:\data\bloom-rs0" --bind_ip 127.0.0.1
```
In a second terminal, initialize the replica set once:
```powershell
& "$env:LOCALAPPDATA\Programs\mongosh\mongosh.exe" --port 27017 --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"
```

---

## 2. Install & Configure

### Backend (`server/`)
```bash
cd server
npm install
copy .env.example .env
```
Edit `server/.env` and generate a strong `COOKIE_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Create your first owner account (one-time CLI, no hardcoded credentials):
```bash
npm run create-owner
```
*(You can optionally assign the `pharmacist` role separately during creation or later in Settings → Users & Roles.)*

Optional fictional development seed (refuses to run in production):
```bash
npm run seed:dev -- --confirm
```

Start backend:
```bash
npm run dev
```

### Admin Dashboard (`admin/`)
```bash
cd admin
npm install
copy .env.example .env
npm run dev
```
Open `http://localhost:5173`. (Vite proxies `/api` to `http://localhost:4000` automatically.)

### Public Website (`AdarshMedicalStore/`)
Set `NEXT_PUBLIC_BLOOM_API_URL=http://localhost:4000` in `AdarshMedicalStore/.env.local` (see `AdarshMedicalStore/.env.example`) to connect Home search, `/stock`, hours, and prescription notices to the live backend.
```bash
cd AdarshMedicalStore
npm run dev
```

---

## 3. Build & Automated Tests

```bash
# Run all 6 replica-set acceptance tests in server/
cd server
npm test

# Build admin dashboard
cd ../admin
npm run build

# Build public website
cd ../AdarshMedicalStore
npm run build
```

---

## 4. Database Backup & Restore

```bash
# Backup (replace URI with your production MongoDB URI)
mongodump --uri="mongodb://127.0.0.1:27017/bloom_pharmacy?replicaSet=rs0" --out="./backups/bloom-$(date +%Y%m%d)"

# Restore
mongorestore --uri="mongodb://127.0.0.1:27017/bloom_pharmacy?replicaSet=rs0" --drop "./backups/bloom-YYYYMMDD/bloom_pharmacy"
```
Also back up `server/private_uploads/` separately using encrypted storage (contains private bill images).

---

## 5. Production Deployment (Separate Services)

1. **MongoDB**: Use a managed replica set (e.g. MongoDB Atlas M0/M10+) with TLS, strong DB user credentials, and IP allowlisting.
2. **Backend (`server/`)**: Deploy on a Node.js >=20 host with HTTPS. Set:
   - `NODE_ENV=production`
   - `COOKIE_SECRET=<64-char random hex>`
   - `COOKIE_SECURE=true`
   - `COOKIE_SAMESITE=none` (only if admin and API are on different domains; use `lax` if under the same domain/subdomain)
   - `CORS_ORIGINS=https://admin.yourshop.in,https://yourshop.in`
   - `TRUST_PROXY=1`
   - `UPLOAD_DIR=/secure/persistent/volume/private_uploads`
   - Keep `OPTIONAL_VISION_APPROVED=false` unless you explicitly approve an external OCR provider.
3. **Admin Dashboard (`admin/`)**: Run `npm run build` with `VITE_API_BASE_URL=https://api.yourshop.in` and deploy `admin/dist/` to any static host (SPA fallback to `index.html`).
4. **Public Website (`AdarshMedicalStore/`)**: Build/deploy with `NEXT_PUBLIC_BLOOM_API_URL=https://api.yourshop.in`. Never put admin tokens, OCR keys, or DB credentials in frontend env vars.

API reference: see [server/docs/API.md](server/docs/API.md).

---

## 6. Shop Owner ke liye Short Hinglish Guide

1. **Shuruaat (Opening Stock)**: Pehle *Opening Count* mein jaakar closing count date chunein. Register se stock haath se dalein ya Excel/CSV template download karke bharein. Khali quantity ka matlab "abhi nahi gina", aur `0` ka matlab "khatam hai". Packing list sheet galti se opening stock mein upload nahi hogi.
2. **Naya Bill Upload (Scan Bill)**: Phone ke camera se bill ki saaf photo lein. Server photo ko privately padhkar draft banayega. Desktop par photo aur rows saath dikhte hain; phone par `Show Photo`, `Prev`, `Next`, aur `Review all` buttons se check karke `Confirm & Post` dabayein. Batch/expiry na hone par lot safe tareeke se *Review* mein rukega.
3. **Bikri Darj Karna (Record Sale)**: Phone ke bottom menu mein `Sale` dabayein. Dawa search karein — system sabse pehle expire hone wala batch (FEFO) suggest karega. Strip ya khuli tablet (unit) choose karein aur `Confirm Sale` dabayein. Galat entry hone par `Undo / Reverse` button se sahi karein (history delete nahi hoti).
4. **Pharmacist Check**: Nayi dawa ya missing batch wala lot tab tak public website par ya bikri mein nahi jayega jab tak *Pharmacist* login karke H/H1/NRx aur batch verify na kar de.
5. **Discount & Privacy**: MRP par 10% branded / 40% generic discount default mein **off** hai. Aap *Settings* mein jaakar khud confirm karke hi chalu kar sakte hain. Purchase cost aur supplier bills customer website par kabhi nahi dikhte.
