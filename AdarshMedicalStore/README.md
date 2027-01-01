# AdarshMedicalStore (Next.js + Tailwind CSS)

Converted from the static Bloom medical store website into a Next.js App Router + TypeScript + Tailwind CSS v4 project without dropping any page, component, asset, font, or interactive feature.

## Routes

| Route | Source file | Contents |
| --- | --- | --- |
| `/` | `index.html` | Hero search with live suggestions, open status, highlights, MRP discount calculator, prescription notice, categories, pharmacist spotlight, and FAQs |
| `/stock` | `stock.html` | Bilingual search, category pills & mobile dropdown, in-stock toggle, pagination (+10), prescription modal triggers, MRP discount calculator, and CSV export |
| `/pharmacist` | `pharmacist.html` | Portrait, registration details, and counter tips |
| `/licences` | `licences.html` | Licence holder, licensed premises, Form 20 and Form 21 cards, and printable view |
| `/visit` | `visit.html` | Store address, live IST status, opening hours, optional Maps/phone links, and copy-address button |
| `/phone` | `phone.html` | Interactive desktop phone-width preview (`320 px`, `390 px`, `430 px`) |

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

For a production build:

```bash
npm run build
npm run start
```

## Personalise Your Store

1. Update store details, pharmacist name, registration numbers, phone (`+91...`), HTTPS Maps link, hours, and `stockDate` in `src/data/store.ts`.
2. Update inventory items in `src/data/stock.ts`.
3. Replace images in `public/assets/` (`pharmacist.webp`, `store.webp`, `bloom.webp`, `categories.webp`, `mark.svg`) with your own approved photos/logo.
4. Set `demo: false` in `src/data/store.ts` only after replacing all sample data and reviewing prescription classifications (`H`, `H1`, `nrx`) with your pharmacist.
5. Configure `discounts.enabled: true` in `src/data/store.ts` if you want live customer MRP discounts on tagged rows.
