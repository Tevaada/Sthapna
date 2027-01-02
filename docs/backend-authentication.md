# Phase 7.5 authentication API

Laravel Sanctum provides stateful first-party requests. Laravel's web guard authenticates the database-backed session. The API requires an active web session and does not accept bearer tokens. Public registration creates student accounts. The legacy browser-only role selector remains unchanged until frontend integration. Teacher provisioning requires a controlled administrative process and approval. This phase introduces no provisioning endpoint or development accounts.

## Paths and payloads

| Request | Input | Success |
| --- | --- | --- |
| `GET /sanctum/csrf-cookie` | Browser credentials enabled | 204. Initializes the session and sends the CSRF cookie. |
| `POST /register` | JSON `name`, `email`, `password`, `password_confirmation` | 201 with `data` containing the profile. Authenticates the new student and rotates the session. |
| `POST /login` | JSON `email`, `password` | 200 with the same profile shape. Authenticates and rotates the session. |
| `GET /api/v1/me` | Authenticated session cookie and a stateful request origin | 200 with the current profile. |
| `POST /logout` | Authenticated session and CSRF token | 204. Invalidates the old session and regenerates the CSRF token. |

The account writes and Sanctum CSRF route are deliberately unversioned, as specified in the [REST mapping](backend-api-mapping.md). The current-user resource is versioned. The profile projects `id` as an opaque string, `fullName`, `email`, `role` and `avatar` (currently null). Password hashes, session IDs, account security fields and other users' information are omitted.

Registration trims and normalizes email, validates email length and format, requires a 2–100 character name and an eight-character minimum password, enforces the bcrypt length ceiling of 72 bytes, and requires matching confirmation. Public requests that include `role` or `global_role` fail validation. The backend sets the role itself. MySQL's unique key is decisive on a duplicate registration or a race. Duplicate email returns a generic error on the email field.

## Browser integration

1. Send `Accept: application/json` and use `credentials: 'include'` on the CSRF initialization request and subsequent requests. Use the same host name for frontend and API locally. For example, use `127.0.0.1:3000` with `127.0.0.1:8000`. Avoid mixing `localhost` and `127.0.0.1`.
2. For a state-changing request, read and URL-decode the current `XSRF-TOKEN` cookie and send it as `X-XSRF-TOKEN`. Pass JSON fields using `Content-Type: application/json`. Review the token again after login, registration and logout, which rotate session or CSRF state.
3. Keep the session cookie in the browser's cookie store. It is HttpOnly with SameSite Lax, a host-only default and Secure enforced in production. The CSRF cookie is readable by the client for the header. Sessions use encrypted server-side payloads and expire after 120 minutes of inactivity by default. The frontend should discard cached account data on 401. Do not store cookie values, passwords or auth tokens in browser storage.
4. Default local credentialed CORS permits the two explicit frontend origins on port 3000 for the authentication routes. Production is intended to use one HTTPS origin serving both apps and needs no cross-origin allowance. Configure `APP_URL` for that origin and review `SANCTUM_STATEFUL_DOMAINS` and `STHAPNA_CORS_ORIGINS` only if the deployment needs overrides. Keep local origins out of production configuration. [Sanctum SPA authentication](https://laravel.com/docs/13.x/sanctum#spa-authentication)

## Errors and authorization

- `401` is a missing, expired or disabled session, or rejected login credentials. Unknown email, disabled account and wrong password share the same login response.
- `403` means an authenticated caller lacks the relevant authorization on a protected action. The reusable role middleware checks account role, while workspace policy checks active membership and requires the teacher owner to manage a workspace.
- `409` means an already authenticated browser must sign out before registering or switching accounts.
- `419` means CSRF verification failed. Acquire a new CSRF cookie and reconcile the current session before retrying.
- `422` is validation failure with a `message` and field-keyed `errors`. Duplicate registration uses this response. Signup can reveal that the submitted email is unavailable. Login explicitly avoids that distinction.
- `429` carries `Retry-After`. Login is limited to five requests per normalized email/IP pair and 30 per IP each minute. Registration is limited to ten per IP per minute. The local rate limiter uses the file cache. A deployment with multiple backend instances will need a shared rate limiter cache.

Authentication responses are uncached. Server errors on API/auth paths return a generic JSON message. Profile editing, password recovery, teacher onboarding, token issuance and detailed resource policies remain deferred.
