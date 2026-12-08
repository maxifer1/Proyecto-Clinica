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

## Seguridad del flujo público
- Access key per consulta: only SHA-256(CLAVE_PEPPER:clave) stored in consultas.clave_hash; key shown once. Why: tracking must not rely on guessable code+email.
- Rate limits go through SQL `rate_limit_hit` (service_role only) from consultas.server.ts. Why: atomic, no client access.
- Server errors to the public use codes (RATE_LIMIT, ARCHIVO_INVALIDO, SEDE_INVALIDA…) mapped by `mensajeError`. Why: never leak raw DB messages.
- Attachment content type comes from validated extension + magic bytes; any failure rolls back storage and the consulta row.

## Panel administrativo
- Staff pages live under src/routes/_authenticated/admin*; sign-in at /login (Google). Why: one client-side gate, session in localStorage.
- Every admin server fn uses requireSupabaseAuth + exigirPersonal (admin.server.ts) and queries with the user's RLS client. Why: role enforced server-side, never only in UI.
- Attachment signed URLs last 90 s and are issued only after the staff check.
- Admin DB failures: log full error via logErrorDb (op tag + ref) and throw a code from codigoErrorDb; a status change whose history event fails is reverted. Why: diagnosable in server logs, no raw DB text to users, no unlogged changes.
