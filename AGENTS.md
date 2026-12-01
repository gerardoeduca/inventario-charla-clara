<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Inventory logic lives in pure `src/lib/inventory.ts` (deterministic, no AI/network) with tests in `src/test/inventory.test.ts`; why: rules must be testable and reproducible.
- The original CSV `src/data/caso4-inventario.csv` is read-only source data; imports go to browser localStorage only (phase 1, no server persistence).

- Detailed query audits are append-only snapshots stored through the privileged RPC after role verification; why: questions, answers and stock context must remain reviewable across cities without changing historical facts.
- Query metrics describe only the latest visible detailed audits and matched inventory branches, never inferred seller locations or confirmed lost sales; why: avoid misleading business analytics.
- Public presentation and role-labeled sign-in share the existing authorized session flow; why: selecting an entry point must never grant permissions.

- Commercial pricing/ROI UI lives in `src/components/radar/Commercial.tsx`; ROI math is pure in `src/lib/roi.ts` with tests; why: keep pricing rules testable.
- Public demo (`/demo`) runs the pure engine in the browser over the bundled sample CSV and never writes audits; why: keep test queries out of real business data.
- Executive report math lives in pure `src/lib/executive-report.ts` with tests; branch phone numbers live in `src/lib/branches.ts` and the call button hides when a branch has none; why: never dial invented numbers.
- First admin is created only via `APP_OWNER_SETUP_PASSWORD` on /auth (no fixed owner user ID); why: every remix starts with an empty database and must work without editing IDs.
- Inventory row CRUD goes through admin-only server functions (`saveInventoryItem`/`deleteInventoryItem`) that audit each change; why: inventory table RLS stays read-only for clients.
- Sales analytics uses immutable seeded simulation snapshots in a separate admin-readable table and pure calculations; why: demonstrations must never decrement inventory or imply actual sales.
- Browser speech recognition is initialized after hydration and only fills the query for explicit submission; why: recognition availability varies and transcriptions must not trigger accidental audits.
- Reservations (apartados) live in the shared `reservations` table; status changes go through `updateReservationStatus`, which discounts 1 origin unit on pendiente→apartado and restocks on cancel (pure rules in `src/lib/reservations.ts`); why: one shared inbox across branches with auditable stock moves.
- Inventory comparator diffs the bundled CSV baseline against live inventory (pure `src/lib/inventory-compare.ts`); why: deterministic, testable variance report.
