# Roblox account and local playtest
The existing 3Ditorblox backend, Supabase, MCP token and studio access token do not change. Account linking runs as a same-origin Vercel Function in the TRblox frontend deployment, independently of private editor authorization. It requests only openid and profile, using authorization code + PKCE, state, nonce and verified ES256 identity token; the profile is stored in a signed, HttpOnly, Secure, SameSite=Lax cookie for one hour. No Roblox access or refresh token is persisted. Logout clears the local profile session; revoke the app in Roblox settings if desired.

## Setup on your own eligible account
Register an OAuth application in the official Creator Dashboard (https://create.roblox.com/dashboard/credentials). Follow all Roblox verification and eligibility requirements; do not bypass them. Set the exact redirect URL:
https://t-rblox.vercel.app/api/roblox?action=callback

Request openid and profile only. In the TRblox Vercel project (NOT 3Ditorblox), set:
- ROBLOX_CLIENT_ID
- ROBLOX_CLIENT_SECRET
- ROBLOX_SESSION_SECRET (independent random secret: openssl rand -hex 32)
- ROBLOX_APP_ORIGIN=https://t-rblox.vercel.app (optional default)
- ROBLOX_AVATAR_API_KEY (optional separately scoped Open Cloud key with read access to 3D thumbnails; do not reuse a broad publishing key)

Do not prefix any secret with VITE_. Redeploy. Click Roblox Login, continue on official Roblox authorization page in a new tab and return to the original editor. Guest playtest works without these variables.

## Play
Create a map or baseplate. Click Play. The scene uses local Cannon-es physics and a controllable avatar. Use WASD/arrow keys, Shift, Space, V, drag camera, scroll distance, or the mobile joystick/jump. T or Escape returns to the editor and restores transforms without saving simulated changes. Physics-only preview remains under Test. Browser fullscreen is best-effort.

The authenticated 3D thumbnail endpoint is beta. Its OBJ/MTL CDN manifest and hash routing are an unverified integration, not an official rig format. An available model is displayed as a static mesh moved by the controller, with slight movement bob; authentic rigged R6/R15 animations are not implemented. If key, model or API fails, an explicitly labeled procedural animated guest is used. Scoped IDs may limit thumbnail availability; no attempt to bypass identity or access restrictions. Roblox actual runtime, Luau, inventory, multiplayer and engine parity are not implemented. Publishing stays on the existing separately authorized backend. Do not enter account passwords or Roblox session cookies in this app.

References:
https://create.roblox.com/docs/cloud/auth/oauth2-reference
https://create.roblox.com/docs/cloud/auth/oauth2-develop
https://create.roblox.com/docs/cloud/reference/features/thumbnails
