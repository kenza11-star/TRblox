# Public Roblox profile — v0.3.1
No new environment variables needed for public profile selection or local playtest.
Click Roblox Profile, enter an exact username, and choose Use profile. The browser remembers the selected username only. The same-origin function reads documented public username lookup, headshot, full-body thumbnail and avatar color endpoints. If a thumbnail or color endpoint is unavailable, its value is omitted. No password, session cookie, private account data, age-verification bypass or authenticated account access is involved. The selected profile does not confer any Roblox account ownership or studio permissions.

Playtest uses an animated local block character with public body colors when available, plus the public profile name and headshot in the HUD. It does not reproduce original clothing, accessories, mesh or rig. Roblox's 3D thumbnail endpoint requires authorized API access; public-profile mode does not call it. The previous OAuth server code remains separate and disabled unless explicitly configured; this UI does not use it. Official login still requires Roblox eligibility and verification. Existing STUDIO_AUTH_TOKEN, MCP and publishing credentials in 3Ditorblox are unchanged.

References:
https://create.roblox.com/docs/cloud/reference/features/users
https://create.roblox.com/docs/cloud/reference/domains/thumbnails
https://create.roblox.com/docs/cloud/reference/features/avatars

## V0.3.2: optional actual 3D thumbnail
On TRblox (t-rblox) Vercel, set ROBLOX_AVATAR_API_KEY to your dedicated thumbnail:read key and ROBLOX_AVATAR_USER_ID to the numeric ID shown in the public profile dialog. Redeploy, reselect the profile, then Play. The API key stays server-side. Only that one configured public avatar may be requested through the key, with in-process request coalescing and short-lived signed CDN asset URLs. The public mesh route grants no Roblox account session or private account access. Official API denial is respected; guest fallback remains. Public 3D thumbnail is a non-rigged OBJ/MTL appearance; full original Roblox animations and engine compatibility remain unsupported. No OAuth ID/secret or identity verification is used for this public profile mode. Original login is separate and must meet Roblox eligibility. No backend changes.
