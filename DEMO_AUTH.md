# Temporary Local Demo Authentication

This is a development-only shortcut for previewing authenticated UI without the FastAPI backend. It is not real authentication and must not be enabled or relied on in production.

## Enable it

In the repository root, add this line to `.env.local`:

```env
NEXT_PUBLIC_DEMO_AUTH=true
```

Restart `npm run dev`, then use the regular `/login` form with any valid email and a non-empty password. The values are not validated, persisted, or sent anywhere. The app uses a fixed local demo profile. Remove the setting or set it to `false` to return to backend authentication.

The shortcut is active only when both `NODE_ENV` is `development` and `NEXT_PUBLIC_DEMO_AUTH` is exactly `true`. It does not provide API data: API-backed features can still show their normal empty, loading, or error states. The Google sign-in button is hidden in this mode; registration remains backend-dependent.

## Security and behavior

- The token is the fixed string `demo-local-only-token`, not a JWT.
- The API client explicitly omits this token from `Authorization` headers.
- The demo profile is reconstructed on reload; sign-out clears the local token without calling the API.
- This is a UI-preview convenience only. Never accept this token in a backend, deploy with demo auth enabled, or treat the demo profile as a real user.
- The local token is stored under the existing auth key `ai1-travel-planner.access_token`. To clear a stale session manually, remove that key from browser local storage.

## Removal checklist

When real authentication is ready, remove this temporary feature:

1. Delete `src/lib/demo-auth.ts`.
2. In `src/lib/auth.tsx`, remove the demo imports and branches in profile loading, session initialization, sign-in, and sign-out. Restore the normal API-only flow.
3. In `src/services/api/client.ts`, remove the demo-token import and restore the ordinary stored-token `Authorization` header behavior.
4. In `src/app/(auth)/login/page.tsx`, remove the demo-mode notice and conditional rendering; restore the Google sign-in button and backend login footer.
5. Remove `NEXT_PUBLIC_DEMO_AUTH` from `.env.local` and any deployment environment settings.
6. Search for `DEMO_AUTH_ENABLED`, `createDemoToken`, `createDemoProfile`, and `isDemoToken` to ensure no demo-auth references remain.

Keep the regular JWT storage, API login, profile loading, and logout behavior; only remove the demo-specific code.
