# TRblox V21 — Native engine foundation (preview)

This branch preserves the V20 web editor, cloud API and MCP. It references the complete upstream Rustudio source as an independent Git submodule, pinned at 6ec905d8e050e1d2f02586ad6c4145d052cee9b2. Rustudio is GPL-3.0-only; its own copyright, notices and third-party licenses remain intact. This is an unmodified upstream engine preview, not a rebranded or unified TRblox APK.

## Source and build
- Clone with `git clone --recurse-submodules -b v21/rustudio-native https://github.com/kenza11-star/TRblox.git`.
- Existing clones: `git submodule update --init --recursive`.
- Native Android build uses JDK 17, Android SDK 35, NDK 27.2.12479018 and Rust 1.95+. From native/rustudio run `bash tools/android/build-apk.sh --arm64`.
- CI workflow builds and verifies a debug-signed arm64 preview; it does not publish a release. Keep signing keys out of the public repo. Do not install over an official Rustudio build with an incompatible signature.
- Source: https://github.com/rustudio-org/rustudio/tree/6ec905d8e050e1d2f02586ad6c4145d052cee9b2

## Working interchange boundary
For a cloud TRblox map, export its Roblox-compatible RBXLX using the existing export action. Open that file in Rustudio and use local Play. Use a copy and review native compatibility warnings before exporting. TRblox-only geometry, GLB assets, visual metadata and scripts may not round-trip; native assets need valid Roblox asset references. The V20 map ZIP is not a Rustudio place file. No credentials are shared. No automatic uploads or publishing.

## Not implemented yet
A shared scene model and reverse import, native TRblox branding/package ID, WASM deployment, authenticated MCP bridge between the two engines, and round-trip/real-device acceptance. Native and web editing are separate. Do not expose Rustudio's local MCP server or credentials to the public internet; the existing TRblox MCP stays unchanged. No claim of 100% Roblox Studio API coverage.

## V21 revision handoff
When the V21 backend is deployed, Projects → Export to Rustudio downloads the selected cloud revision after validating the SHA-256 and showing the compatibility warnings. No automatic opening or overwrite. The button is hidden when the backend does not advertise nativeSync v1. For desktop or environments with shared filesystem access to a running native Rustudio MCP, use scripts/native-bridge.mjs for explicit pull, open, status, output, play and stop. Android sandbox file access is not established; use the manual file picker there. Native MCP is loopback-only and uses its own token, not the cloud token. No remote cloud runtime relay.

## Native reverse import subset
Projects → Import map ZIP / JSON accepts RBXLX as well. It creates a new cloud project through existing validated import_map_package, preserving supported static Part/WedgePart/SpawnLocation transforms, size, color, material, hierarchy and script text. Scripts disabled on import. Unsupported classes are skipped with warnings (including terrain, native mesh and effects); advanced properties are not preserved. Binary RBXL/RBXM and full round-trip synchronization remain unsupported. Original place is never modified.
