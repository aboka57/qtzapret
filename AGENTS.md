<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Generate share-card QR codes in the browser from the canonical `/orders/$id` URL so each shared image opens its exact order.
- Use one reusable railway-motion system for route transitions, loading, results, lists, and controls; always honor reduced-motion preferences.
- Document imports use lazy browser file readers, deterministic table/text parsing and local OCR by default, with editable column mappings and shared-schema validation before explicit reviewed saves; this avoids AI charges and keeps document handling private. AI server functions remain staff-only and are not called by the import screen.
- Collect missing employee identity once in a root-mounted onboarding dialog after OAuth; keep position validation and reserved-position authorization in database triggers/RPCs, separate from application roles, so browser changes cannot grant privileges.
