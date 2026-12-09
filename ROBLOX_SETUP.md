# Public Roblox profile — v0.3.1
No new environment variables needed for public profile selection or local playtest.
Click Roblox Profile, enter an exact username, and choose Use profile. The browser remembers the selected username only. The same-origin function reads documented public username lookup, headshot, full-body thumbnail and avatar color endpoints. If a thumbnail or color endpoint is unavailable, its value is omitted. No password, session cookie, private account data, age-verification bypass or authenticated account access is involved. The selected profile does not confer any Roblox account ownership or studio permissions.

Playtest uses an animated local block character with public body colors when available, plus the public profile name and headshot in the HUD. It does not reproduce original clothing, accessories, mesh or rig. Roblox's 3D thumbnail endpoint requires authorized API access; public-profile mode does not call it. The previous OAuth server code remains separate and disabled unless explicitly configured; this UI does not use it. Official login still requires Roblox eligibility and verification. Existing STUDIO_AUTH_TOKEN, MCP and publishing credentials in 3Ditorblox are unchanged.

References:
https://create.roblox.com/docs/cloud/reference/features/users
https://create.roblox.com/docs/cloud/reference/domains/thumbnails
https://create.roblox.com/docs/cloud/reference/features/avatars
