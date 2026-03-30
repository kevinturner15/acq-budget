# Underwriting tool

Multifamily acquisition underwriting app (Next.js). Deals and T12 uploads are stored locally under `data/`.

## Requirements

- **Node.js** 20 or newer (LTS recommended)

## Run locally

From the project root:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Create a deal, then open it to upload and map T12 / operating statements.

### Chart of accounts (`coa.json`)

`src/data/coa.json` powers GL matching. If you update the export CSV, place `gl_accounts_export_20260326.csv` in the project root and run:

```bash
npm run build-coa
```

### Production build

```bash
npm run build
npm start
```

### Lint

```bash
npm run lint
```

## Notes

- **Deal data** is persisted in `data/deals.json` (created on first use).
- **Environment**: No env vars are required for the core app. Optional `.env.local` files are gitignored if you add integrations later.
