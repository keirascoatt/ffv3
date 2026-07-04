# FinSaint Frontend

## What this is
Frontend monorepo for FinSaint — a financial platform.

## Stack
- Turborepo monorepo
- pnpm workspaces
- Apps in `apps/`, shared packages in `packages/`, tooling in `tooling/`

## Run
```
pnpm install
pnpm dev          # all apps
pnpm dev --filter <app-name>   # specific app
```

## Build
```
pnpm build
```

## Notes
- Check `apps/` for individual app names and ports
- Turbo config in `turbo.json`

---

## KYC/KYB QA Notes (as of 2026-06-28)

### Test Accounts (both submitted, pending backend approval)
| Account | Email | Portal pass |
|---------|-------|-------------|
| Personal KYC | `kyc.test@mail2025.net` | `KycT3st@Fin!` |
| Business KYB | `kyb.test@mail2025.net` | `KybT3st@Fin!` |

### Backend Bugs Found (send to backend team)
1. **Step 1 — partnership_agreement falsely optional**: Form shows "(if applicable)", API returns 422 if missing
2. **Step 7 — individual names not persisted**: FormData sends `first_name=James` correctly (confirmed via request intercept), backend returns 200 success, but subsequent GET returns `first_name: null`. Bug in individual create/update logic.

### Frontend Bugs Found (fix in KycView.tsx)
1. **Step 7 cache not invalidated**: `saveMutation.onSuccess` should call `queryClient.invalidateQueries(["kyb-step", 7])`. Without this, steps 8/9 serve stale null-name individual data from React Query cache.
   - File: `apps/web/components/dashboard/KycView.tsx` (find `saveMutation` onSuccess for step 7)

### Playwright Automation — Key Techniques
For React 18 controlled inputs (no placeholder), use native setter:
```js
const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
setter.call(el, value);
el.dispatchEvent(new Event('input', { bubbles: true }));
el.dispatchEvent(new Event('change', { bubbles: true }));
```

For selects: same pattern with `HTMLSelectElement.prototype.value`.

For step 9 name inputs (no placeholder), find by label text:
```js
const labels = document.querySelectorAll('label');
for (const l of labels) {
  if (l.textContent.trim() === 'First name') {
    const input = l.parentElement.querySelector('input');
    // ... use native setter
  }
}
```

Always use `page.expect_response("**/endpoint")` for capturing API responses — NOT `page.on("response", cb)` (threading issues).
