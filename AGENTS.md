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

## Onboarding & Help Center
- Tutorial steps live in `src/lib/ajuda/tour.ts` and target real elements via `data-tour="<id>"`; keep those attributes when editing pages, since the tour silently falls back to a centered card if a target disappears.
- Manual articles live in `src/lib/ajuda/manual.ts`; role-restricted content uses `papeis`, so add new master-only features there with `papeis: ["master"]`.
- Per-user tutorial progress is stored in `onboarding_progresso` (RLS: own row only); never tie it to access permissions.
