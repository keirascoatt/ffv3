# Finsaint Frontend (FFV1)

> Cross-platform fintech frontend — Web, iOS, Android, macOS + MCP server for AI

## Stack

| Layer | Technology |
|-------|-----------|
| Monorepo | Turborepo + pnpm workspaces |
| Web | Next.js 15 (App Router) |
| Mobile | Expo 53 (iOS, Android, macOS) |
| UI — Web | Tailwind CSS |
| UI — Mobile | NativeWind v4 (Tailwind for RN) |
| Design tokens | `@finsaint/tailwind-config` |
| API client | `@finsaint/core` (typed, Zod-validated) |
| Auth | `@finsaint/auth` (platform-aware storage) |
| MCP Server | `@finsaint/mcp` (AI tool access) |
| State | TanStack Query v5 |
| Forms | React Hook Form + Zod |
| Language | TypeScript (strict) throughout |

## Workspace structure

```
finsaint-frontend/
├── apps/
│   ├── web/              Next.js web dashboard
│   ├── mobile/           Expo (iOS/Android/macOS)
│   └── api-portal/       Developer API portal (planned)
├── packages/
│   ├── core/             API client + TypeScript types + Zod schemas
│   ├── auth/             Auth context, token storage, 2FA
│   └── mcp/              MCP server for AI integrations
└── tooling/
    ├── typescript/        Shared tsconfig bases
    └── tailwind/          Shared design tokens
```

## Getting started

```bash
# Install all dependencies
pnpm install

# Start web dev server (localhost:3000)
pnpm dev:web

# Start Expo (choose platform in terminal)
pnpm dev:mobile

# Start MCP server
FINSAINT_TOKEN=<your_token> pnpm dev:mcp
```

## API

Base URL: `https://portal-api.on-forge.com/api/v1`  
Docs: https://tpcdxb.github.io/user_portal/

All endpoints are typed in `packages/core/src/types/` and wired in `packages/core/src/api/endpoints/`.

## MCP Server

Add to your Claude Code / Cursor MCP config:

```json
{
  "mcpServers": {
    "finsaint": {
      "command": "node",
      "args": ["./packages/mcp/dist/index.js"],
      "env": { "FINSAINT_TOKEN": "<your_bearer_token>" }
    }
  }
}
```

Available tools: `get_balance`, `get_transactions`, `get_transfers`, `get_transfer_methods`, `calculate_transfer_fee`, `create_transfer`, `get_beneficiaries`

## Design system

Minimalist black & white. Defined in `tooling/tailwind/index.ts`:
- Background: `#FFFFFF`
- Foreground: `#000000`
- Border: `#E5E5E5`
- Muted: `#737373`
- Primary action: black button / white text

## Security

- No API keys in client-side code
- Bearer tokens stored in `httpOnly` cookies (web) or SecureStore (mobile)
- Security headers via `next.config.ts`
- Middleware auth guard on all dashboard routes
- Zod validation on all form inputs and API responses
