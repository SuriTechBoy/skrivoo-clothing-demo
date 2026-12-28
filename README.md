# SKRIVOO CLOTHING — Public Client Demonstration (Vercel Static Export)

Standalone browser-local demonstration of **SKRIVOO CLOTHING** (Tirupati Flagship + Pan-India Online Delivery) powered by **STIF.AI**.

- **Zero backend / zero database server / zero secrets.**
- Persistent synthetic demo data lives exclusively inside the visitor's browser via **IndexedDB** with **BroadcastChannel** cross-tab live synchronization.
- Static export built into `out/` (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`).

## Scripts

```bash
npm install
npm run dev        # Local dev server (port 4173)
npm run typecheck  # TypeScript check
npm run lint       # ESLint check
npm test           # Vitest unit tests
npm run build      # Generates static export in out/
```

## Reset Demo Data

Use **RESET DEMO DATA** inside **Admin Portal** or **Demo Launcher** (`/demo-access/`) to restore all synthetic products, stock, orders, customers, chats, and financial sample data cleanly.
