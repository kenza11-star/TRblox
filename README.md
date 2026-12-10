# TRblox Studio
Roblox Studio-inspired browser editor for the custom 3Ditorblox Roblox backend. Landscape-first, responsive docks for desktop, phones and narrow windows. No accounts required. Start with local scene editing or connect to the existing backend using your private STUDIO_AUTH_TOKEN (never the MCP token). Token is held in memory only.

## Run
Node 22: npm install, npm run dev. Vercel: import this repository, Vite preset, build npm run build, output dist. No environment variables needed for frontend. Backend fixed at https://3ditorblox.vercel.app.

## Features
- 3D WebGL2 viewport, orbit/pan/pinch, perspective and axis views, frame selection, grid, wireframe, snapping, gizmos.
- Scene hierarchy and Inspector, supported Roblox parts, lights/script/asset reference metadata, hierarchy editing, duplication and deletion.
- Local projects persisted in browser localStorage; local undo/redo, in-memory snapshots; export scene JSON. Cloud project operations use backend revision checks; remote snapshots are persistent.
- Procedural house, forest, stairs, part-based heightfield, physics lab and array builder.
- Cannon-es rigid-body preview, 60 Hz timestep, Roblox-style gravity default 196.2 studs/s². Dynamic parts fall and collide; Stop restores authoring scene. Wedge/cylinder/nonuniform sphere use box approximation; no Roblox script execution.
- Crafting recipe generator outputs a Luau ModuleScript data table, not a complete multiplayer crafting runtime.
- Luau source editor, cloud export RBXLX and confirmed publishing when backend has valid place IDs.
- MCP edits by external agents appear on cloud project via four-second revision polling. No AI API key is embedded in the browser.

## Controls
Q select, W move, E rotate, R scale, F frame, Ctrl+Z local undo, Ctrl+Shift+Z redo, Ctrl+S snapshot. One-finger orbit, two-finger pan/zoom via OrbitControls; tap part to select. Hide docks to maximize view. Cloud editing does not use local undo; use snapshots. Local and cloud projects are independent.

## Limits
Backend supports a subset of Roblox classes. Not official Roblox Studio or Godot. Rendering currently shows Workspace BaseParts only, not real Roblox assets, script execution, GUI, terrain voxels or custom light instances. Light/asset references are editable metadata. Native physics engine and Roblox publishing compatibility must be tested in Roblox. Local edits are not automatically uploaded to cloud. Snapshot restore in local mode is session-only. No GLB/RBXL import. No guarantee that every device or MCP client is compatible. Fal not integrated because it would require additional paid server credentials; Figma and tldraw are not required at runtime. No secrets should be added to this public repository.

## Verification
npm test; npm run build. Cloud calls require the user token and are not covered by model unit tests. Inspect UI on both mobile and desktop before using for actual publishing.

## V0.2 interface
Ribbon tabs Home, Model, Terrain, Script, Test, View. Searchable local Toolbox, Explorer/Properties right split, fullscreen and neutral sky/checker guide. Create baseplate explicitly to add exportable gray Baseplate and SpawnLocation; existing projects are never modified automatically. Spawn emblem is a viewport-only guide, not exported decal. Shadow preview is local. No backend or token change; refresh and re-enter token because it is kept only in memory.

## V0.3 — Account + playtest
See [ROBLOX_SETUP.md](ROBLOX_SETUP.md) for optional official account linking and avatar API configuration. Play now starts the fullscreen local character controller; Test > Physics only preserves the old simulation. Real avatar mesh is beta and not rigged; guest has procedural limbs. The existing cloud API remains unchanged.

## V0.3.1 public profile
The default UI now selects public Roblox profiles without OAuth, not account sign-in. No additional ENV variables. The local player uses available public body colors and the public profile HUD; the original rigged avatar is not loaded. See ROBLOX_SETUP.md. The prior OAuth server remains separately configured only if eligible; no public profile grants authorization.

## V0.3.2
Optional public avatar 3D thumbnail loader, restricted to a configured user ID and dedicated server thumbnail:read API key. See ROBLOX_SETUP.md. Mobile joystick deadzone, pinch/zoom buttons, camera obstacle handling, jump buffering, and checker baseplate preview. No changes to the cloud scene schema. Avatar and browser testing require deployment.

## V0.3.3 — built-in Classic R6 character
Supersedes external avatar loading from V0.3.2. Playtest is independent of Roblox profile, avatar key and numeric user ID. See ROBLOX_SETUP.md. Fullscreen controls and existing editor/cloud integration remain unchanged. External avatar endpoints now return 410.

## V0.4.0 — locomotion and visual preview
Separate zero-friction character contact material, acceleration-based horizontal movement at fixed physics steps, pointer capture fallback and blur reset. Visuals ribbon includes environment presets, local render quality, lighting exposure, fog, bloom, shadows, and attached particle preview. PointLight and SpotLight are rendered from saved scene nodes; SurfaceLight is approximated by a wide spotlight. Max 12 rendered scene lights, one optional spotlight shadow in High quality. Environment effects and particle previews are browser-local per project and not serialized to Roblox or MCP. Low quality disables bloom/shadows. High/material preview uses procedural environment reflection. No new credentials or backend schema changes. Not native Blender or Roblox rendering.

## V0.5.0 — Studio workspace
Refined dark workbench, compact ribbon, color-coded scene types, procedural isometric SVG thumbnails for built-in templates (not live rendered model previews), categorized collapsible/searchable properties, labeled XYZ fields, viewport solo mode, adjustable left/right/bottom panels, compact mode and layout reset under View. Workspace preferences are browser-local; editor operations, playtest and cloud schema remain unchanged. Narrow windows use overlay docks. No new dependencies or ENV.

## V0.6 — synchronized visual authoring
17 PBR presets with procedural tileable color/bump patterns (scale snapped to nearest of .25/.5/1/2/4/8/16), custom metalness, roughness, emission, coat, transmission, IOR and thickness. Scene-based environment and up to 8 visible emitters (4 in Low); each emitter has a quality-dependent particle cap. MCP material_catalog/build_guide/apply_material use the matching backend v0.2 contract. Use Visuals > Materials with a Part selected, Create scene environment or Add scene emitter. Scene data syncs through existing project revision operations. Native Roblox export retains base Material/Color/lights; custom TRblox properties and nodes are not exported. Procedural textures, no arbitrary external assets or custom shader execution. No SQL/ENV changes. Browser performance and native engine parity are not guaranteed.

## v0.7 — Material library and Poly Haven
Select a Part and open Visuals > Materials. Built-in material presets and live Poly Haven catalog, paginated search, 1K/2K selection, repeat tiling, Remove PBR and Reset all. External materials store only provider ID/resolution and numeric settings in the scene. Same-origin bounded JPEG/PNG map downloads (3.5 MB/map); no arbitrary URL requests. Color is sRGB; normal, roughness, metalness, AO, height are linear. Optional unavailable maps are skipped; external diffuse failure leaves the base color with Retry texture. Texture loads are shared per asset/resolution/tiling; resources released on reset and mesh deletion. Requires backend v0.3 for cloud editing. Powered by Poly Haven (https://polyhaven.com/our-api), CC0. Internet required for external texture loads; no offline package or native Roblox PBR export.

Material copy/paste retains native and PBR fields. The external map cache has a budget of eight 1K-equivalent texture sets (2K counts as four), plus a two-set concurrent download limit; over-budget material references remain saved but use fallback until resources are freed and retried. The inspector reports loading/error/budget state. Wedge geometry has UVs for map sampling. Material save status reflects the actual scene mutation result, not merely clicking a card.

## V0.8 native Roblox export
Visuals > Roblox compatibility shows cloud scene export warnings and counts. Properties > Roblox Export accepts already uploaded, authorized Roblox image IDs and studs-per-tile, clock time and particle texture. These are export controls; the web preview is not the native engine. Publishing still requires configured place IDs, permissions and explicit confirmation. After a successful Published response, an official Roblox place link allows eligible users to test the actual game. No automatic publishing or uploads, no database migration, and no changes to existing maps.

## v0.9 Timeline and map expansion
Timeline panel: create sequences, add R6-style actors, play/pause/stop, scrub, keyframe lanes, add key by target/channel/value, easing and JSON editor. Saved tracks sync via MCP. Preview restores source scene when stopped. Preview actors and camera/particle channels are browser-only. Native autoplay checkbox opts into generated native server script for anchored parts and lights, not Roblox animation asset upload. Build > Expand ground grid adds bounded tiles; existing scene limits remain. No new ENV or SQL. Browser and native engine acceptance unverified.

## V1.0 advanced authoring
Advanced panel: nondestructive axis-aligned box booleans, convex extrusion, local GLB/OBJ static geometry import, seeded biome grid, articulated R6/R15-style models, GUI preview, native visual logic, beam and spatial Sound creation, scene audit. Advanced native classes editable via Explorer/Properties. Browser custom meshes use box collision proxies; GLB import flattens geometry without materials, rig or animations. Native export of custom geometry needs approved Roblox mesh IDs. Beam/Trail preview uses simplified lines. GUI preview does not load Roblox images or execute scripts. Logic is opt-in native only. No automatic asset uploads, no new ENV or migration. Existing projects not modified.

Optional Play Mode render distance and sphere LOD reduce rendering work without changing physics or the authoring scene; not native Roblox streaming or instancing. HUD preview also appears during Play Mode (visual only). Visual logic can trigger existing Roblox animation assets. Native execution unverified.

## V2.1 free character builder and full GLB
AI 3D offers local procedural stylized/block/robot humanoids with palette, hair, cape and helmet, articulated node animation clips Idle/Walk/Run/Jump, binary GLB export, preview, attach and local asset library. The connected AI can interpret prompts or references into prepare_character_recipe JSON; paste in Load MCP recipe. Existing MCP geometry authoring works without inference API credentials. No external image reconstruction or paid provider requests. Models are not photorealistic, skinned or certified R15. Import original GLB in Roblox Studio manually. Local binary stays on device, preview limits unchanged. No extra ENV or SQL required.

## V3 General 3D workspace
Model, Assets, Materials, AI Progress panels. 12 editable procedural primitives, 18 editable prop recipes, 25 extra PBR presets (56 total), existing Poly Haven library, indexed vertex moves, mirror, smoothing and midpoint subdivision, selected static mesh GLB export. AI stage progress comes from actual committed scene revisions using apply_build_stage; rapid stages may be coalesced by 2.5 s polling, no fake percentage. Default Play is free flight camera. Test > Custom character uses selected imported/generated GLB with matching embedded idle/walk/run/jump clips and existing capsule controller; visual height normalized, approximate collision, no automatic retargeting. Roblox ribbon preserves legacy Part/script/R6 test and compatibility checking. Existing map unchanged, no paid provider or new ENV/SQL. Not full Blender edit/sculpt/IK or neural reconstruction. Browser/native runtime still needs testing.

## V3.1 Clay Modeling
Model panel: 12 extra clay/base shapes, four segmented mannequin recipes, and interactive isolated 3D sculpt preview with push/pull/grab/relax, radius, strength, X symmetry, wireframe, orbit, undo, reset, global bend/twist/taper/bulge/flatten, subdivision and explicit apply. All meshes are editable StudioGeometry, original procedural assets, no external assets or paid providers. Sculpting uses normalized bounds; no dynamic remesh or continuous skinning. Stale geometry is rejected before saving. Roblox compatibility preserved. No new dependencies, ENV, or SQL.

## V3.2 Unified Toolbox
Objects now contains every procedural primitive, clay base, mannequin and prop; separate Shapes, Clay, Mannequins and Props filters; Indonesian alias search, one-click insert at view target surface, geometry-derived lazy CPU thumbnails (no additional WebGL contexts), frame group selection, quick Sculpt from Properties, refreshed model panel after revision and reused brush buffers. Eight new clay bases and two local brushes are shared with MCP. Existing scenes, Roblox support, API keys and schema unchanged. Browser interaction performance needs real-device verification.

## V3.3 Model interchange
Import / Export ribbon and panel. Local GLB, glTF 2.0 with companion files, OBJ with optional MTL/textures, VRM as glTF model, FBX, STL, PLY. Full Model stores GLB locally (40 MiB/300k triangle limit), keeps compatible hierarchy/materials/clips; Editable Mesh imports named static mesh sections (24 meshes, 20k total vertices, 8k per mesh/8k triangles per mesh; scene limit 2.5MB). Export original GLB/glTF and original VRM; static selection/scene GLB/glTF/OBJ/STL/PLY. Native .vroid, .blend, FBX export, VRM generation, compressed glTF and VRM runtime/expressions not implemented. MCP list_scene_models discovers named models and synced metadata. No new credentials, paid APIs, SQL or external file downloads.

## V3.4 persistent Studio login and character workspace
Same-origin `/api/session` Vercel Node function validates existing STUDIO_AUTH_TOKEN through the backend; host-only Secure HttpOnly SameSite=Strict cookie (90 days), no JS token persistence. Editor is locked before session validation; backend remains authority for every action. Static frontend files remain public. Project id remembered locally; browser storage persistence requested, existing IndexedDB retained and each save verified. File data is local, not a cloud binary backup; keep GLB backups, clearing site data/browser eviction can remove assets. Character / Rig panel: imported GLB clip playback, pause, scrub, speed, skeleton helper, wireframe, sampled vertices, bone rotation, static pose clip saved into a new GLB (original retained); editable static copy for sculpting. No automatic skinning, IK, weight paint or full Blender topology. VRM extension data may not survive edited GLB export. No backend schema changes or extra ENV. Production cookie login needs HTTPS and Vercel function deployment; bare Vite dev server does not implement session route.

## V3.4.1 durable asset recovery and live inspection
Remember selected object per project. Viewport Verts/Bones overlays update from actual selected meshes, including remote revisions and sampled animated geometry (6,000 vertex budget, 10Hz), and wireframe for selected full models. Character editor can apply an original clip to scene, capture 2–60 bone quaternion pose keyframes from time zero, preview and save new clips in a separate GLB. Asset backup/restore `.trassets` preserves original local UUIDs (200 MiB, 200 entries), validates all GLBs before writes and never overwrites conflicts. Cloud project scene JSON backup is separate. Previous local projects can be downloaded as JSON after login; not silently migrated. No new API keys, DB schema or server-side binary upload. Refresh normally restores models; browser storage eviction still requires backup. Browser interaction and deployed authentication need runtime verification.

## V4 topology foundation
Edit Mode in Model ribbon or Properties for editable meshes. Tap vertex, edge or triangle face, multi-select, move, split edge, inset/extrude triangle, weld/merge, delete/flip faces and undo. Up to eight temporary modifiers previewed in order, then explicitly applied and saved with revision protection. The stack is not persisted before application. Triangle topology only, no full quad/CSG/remesh. MCP uses identical shared topology module.

## V5–V8 foundations
Character / Rig adds 17-bone approximate A/T-pose humanoid auto skinning with four influences, local GLB and Idle/Walk/Run/Jump. UV / Surface persists projection scale and offset and edits PBR surface controls. Timeline has a graph editor for existing scene easing curves. Cloth panel bakes bounded spring-constraint deformation of grid meshes. Mesh Workflow allows local dry-run review and atomic commit, sharing algorithm with MCP. No auto retargeting, full IK, weight painting, texture painting, shader graphs, cloth collision or Blender-equivalent fidelity. Existing maps are unchanged. Original model files remain in browser storage.

## V8.1 Code Studio
Script > Three.js Code (or Code Studio bottom tab). Save named project StudioCode sources; MCP catalog/list/create/update tools. User-reviewed JS function body gets THREE, root, animations, log. DNA sample creates real meshes plus a spin clip. Build-generated standalone worker runs inside an opaque-origin iframe with restrictive CSP and no credential/API bridge, 15-second timeout, manual Run/Stop. Production build required. GLB/glTF output validated before preview/export; insert full local GLB or static editable mesh, then other formats via Import/Export. Arbitrary runtime shaders, postprocessing and code do not survive GLB. Source updates never auto-run; local drafts and saved project sources preserved. Browser sandbox/WebGL behavior requires deployed runtime verification.


## V9 advanced studio (initial increment)
Advanced panel adds connected seeded dungeons, Orbit/Dolly/Reveal camera paths, static scene lighting presets, editable inventory/lobby/quest GUI layouts, non-destructive physics fragment copies, and live renderer counters. Uses existing scene classes and mutation API. Native GUI behavior, dynamic destruction, weather simulation, neural modeling and graph editors are not included in this increment. Camera sequences are browser preview only. Renderer counters are not RAM measurements.

### V9.0-dev.2 Geometry Nodes
Mesh Workflow now has an actual bounded branched graph with source, transform, join, primitive and existing modifier nodes. Choose input connections and output, preview projected wireframe and bake to selected mesh after revision checks. JSON can be copied/imported; graph itself is not persisted to cloud, and no new MCP endpoint is added. Linear workflow is preserved.

### V9.0-dev.3 Texture Paint
UV / Surface adds a separate WebGL texture painting modal for an editable mesh. Paint on the 3D surface or 512×512 UV canvas, adjust brush size/color/opacity, undo eight strokes, clear, export PNG and save a separate textured static GLB locally. Projection overlaps and seams remain; no custom atlas, texture-layer blending, native Roblox texture upload or imported rig preservation. Original scene untouched. Browser painting/export needs runtime acceptance.

### V9.0-dev.4 NPC patrol, snapshots and sculpt history
Advanced > NPC Designer creates a block NPC, editable closed patrol timeline and disabled-by-default server Luau for rectangular model movement and proximity dialogue. No navmesh, obstacle avoidance, animated humanoid walking or dialogue tree. Native Roblox behavior needs in-engine testing. Versions now supports named snapshots, Sculpt adds redo, graph validates disconnected nodes, and texture export snapshots the canvas before encoding.

### V9.0-dev.5 Animation state preview and cloth obstacle
Character editor adds mapped Idle/Walk/Run/Jump state controls with adjustable crossfade using real imported clips; preview only, not a native saved state-machine script. Cloth bake supports bounded wind and optional normalized sphere collision (no self-collision or live dynamics). Existing workflows are preserved.

### V9.0-dev.6 GUI drag and multi-view references
Advanced > Game UI > Drag layout moves visible native GUI instances and saves reviewed positions atomically with revision protection. AI 3D > Multi-view references creates a local Front/Side/Back contact sheet for manual sharing with the AI. No neural reconstruction, reference upload endpoint, or automatic visual interpretation. Browser interaction needs runtime testing.

### V9.0-dev.7 stability
Avoids full scene synchronization for UI-only renders, bounds concurrent GLB loading to two, ignores stale asset/session responses, releases decoded image bitmaps, clears deleted timeline selection before restoring the scene, guards V9 dialogs against stale revisions and serializes snapshot saves. Authentication requirements remain unchanged.

### V9.0-dev.8 session and browser checks
Session requests are generation-scoped; old 401s cannot lock a newer session. Logout and snapshot restore serialize mutations, stale character loads are rejected, and viewport material settings are reapplied only when relevant part properties change or a restore requires it. Browser smoke tests run the production bundle in Chromium with a mocked project API, no real credentials or Roblox calls.

### V9.0-dev.9 interaction fixes
Pin CI to Ubuntu 24.04 for the Playwright version in use. Advanced and AI 3D follow selection; open panels refresh on project changes. Stale Advanced actions and Luau source overwrites are rejected, failed transforms restore the authoring scene, and errors are shown inside dialogs instead of only in the status bar.

### V9.0-dev.10 mobile and render fixes
Mobile dock bounds follow the measured bottom-panel height, keeping tool tabs clickable. Late upstream 401 responses no longer overwrite login cookies; explicit logout still clears them. Rendering pauses behind authentication and in hidden tabs. Static beams avoid redundant position-buffer uploads; LOD preserves intentionally hidden meshes such as the custom player source proxy. The browser smoke test keeps its original mobile interaction, without forced clicks.

## V10 natural world
Advanced > Generate natural world creates a continuous editable terrain mesh, curved vegetation, rocks and PBR surfaces. Legacy block generation remains separate. The new terrain is not native Roblox voxel terrain. Matching native Roblox export requires mesh assets.

### V10.0-dev.2 physical rendering and playtest
Procedural materials synthesize separate seamless 256px albedo, height and roughness maps; real Poly Haven maps remain supported. New scenes and regular lighting presets default to zero fog (explicit Fog remains available). ACES tone mapping, higher primitive tessellation, tracked soft-shadow area, and optional bulk PBR upgrade. Terrain uses exact static triangle collision for the sphere-based player; Cannon Trimesh does not handle all dynamic box contacts. Custom GLB player uses weighted crossfades and render-position interpolation. Explicit scene particles fade at lifetime boundaries. Human-only project deletion UI requires updated backend; no MCP deletion tool. Published project history is protected. No Unreal/Genshin-equivalent renderer or measured device benchmark claimed.

## V11 environment authoring
Modular editable tree, grass, fern, flowers, rock, log, ruin, and building recipes; detailed Forest, River, City, Ruins and Meadow scene generators. MCP exposes environment_catalog, create_environment_asset, generate_environment. Bounded procedural geometry, no automatic fog, no external asset downloads, no photogrammetry or Unreal equivalence. Native export requires actual mesh asset IDs.

### V11 dev.2
Detailed world generation is default for supported forest/city sizes; explicit Blocks remains available. Foliage has double-sided surfaces with subtle shader wind, water has animated normal ripples in browser preview. These effects are not baked into native Roblox exports. No automatic smoke or fog.

## V12 Poly Haven
Advanced > Poly Haven library browses textures, HDRIs and models through the live catalog. Remote PBR maps retain existing 1K/2K channel pipeline; HDRI uses PMREM image-based lighting and optional background; models load only allowlisted glTF dependencies (40 MB total) on demand, preserve their original PBR materials, and persist source references. No bulk downloads. Powered by Poly Haven · CC0. Provider CORS/network and preview budgets can prevent downloads; original source page remains accessible. Native Roblox export and GLB conversion for provider-referenced models are not automatic.

StudioEnvironment.AmbientOcclusion enables optional SSAO contact shading in Balanced or High quality; AORadius adjusts its screen-space sampling radius. Low quality disables postprocessing. Existing foliage, river, PBR, shadow, bloom and explicit particle effects remain available. These are renderer features, not assets supplied by Poly Haven.

## V13 rendering
Generated procedural grass terrain blends shared grass, stone and sand color maps by world-space slope and low-frequency variation, with matching roughness transitions. Existing explicit Poly Haven materials are not overridden. This is procedural terrain shading, not authored multi-layer normal-map splat painting. Balanced graphics automatically lowers render pixel ratio after sustained low FPS and gradually recovers; High and Low retain fixed caps. No automatic fog or new backend schema changes.

## V14 playable characters and fantasy world
MCP `create_playable_character` persists a procedural actor directly; `set_player_view` configures the preferred camera for the next user-started playtest. Use Play to switch between third person, first person and free camera, select generated or imported animation clips, and return to editing. Geometry view hides the HDRI panorama but keeps its lighting. Detailed Fantasy supports 32–768 studs per region with terrain relief, river, collidable bridge and spawn. Procedural humanoids are stylized articulated meshes, not photorealistic reconstruction or native Roblox humanoids. Existing projects and authentication unchanged.

Follow MCP POV is enabled by default for new explicit camera requests while the editor is open. Disable it in the viewport toolbar to keep camera control local. Old requests are not replayed when opening a project. Ordinary scene updates remain deferred during a live playtest.

## V15 character controls
Per-character jump/sprint, movement speed, jump height, extra air jumps and four custom abilities. Fire and Aura are bounded fictional visuals; Dash changes local movement; Animation plays an existing named clip. Buttons and key bindings are generated from saved controls. Free camera retains its navigation controls. Editing controls takes effect on next Play. No combat damage or native Roblox ability export.

## V16 avatar profile
Import GLB from the StudioActor inspector (local browser storage), preserve animations, map exact locomotion clips, enable optional non-graphic arcade zombie tag waves. Eight ability slots. Arena is a flat-floor playtest prototype, not a full combat engine. No remote binary transfer, automatic prop attachment, or native Roblox export.

## V17 character package import
File → Import character ZIP → select a character ZIP (humanoid_mobile.glb etc.) or direct GLB → Import and create. Validates size/CRC/GLB, decodes clips before project creation, stores the model locally, creates a new empty arena and active avatar, and configures existing locomotion/animation controls. Existing populated projects are never overwritten. Select reuse only for an empty existing project. ZIP source scripts and other assets are ignored; model bytes remain on this browser. Press Play for the actual imported avatar; the editor uses a procedural preview. Arcade tag waves are optional. No automatic attachment or weapon simulation.

## V18 scene batch editor
Explorer → Batch filters Workspace parts by name and class and selects up to 500 at once. Change anchor, collision, shadows, material, transparency and color in one revision-checked batch. Unselected objects are unchanged; no deletion. No backend changes required.

## V19 built-in model library
AI 3D → Free models · CC0 opens eight bundled Kenney nature/furniture GLBs with search, pack filter, actual 3D preview, editable placement height and optional box collision. Stable asset IDs are resolved from the application rather than browser storage, so the models remain available on other devices using the same release. No extra engine or runtime dependencies. Existing imported assets are unchanged. Roblox native export still requires importing the original GLB. Current asset renderer limits remain in place.

## V20 portable map packages
File/Projects → Import map ZIP / JSON. ZIP root `map.json` is `{format:"trblox-map",version:1,name,scene:{instances:[...]}}`; optional self-contained GLBs use `assets/<AssetKey UUID>.glb`. Use Export map ZIP to obtain a valid template, including the nine service roots and correct UUID references. Existing raw scene JSON also works. Stored/deflated ZIP, CRC, 64 MiB total, 128 GLBs, 3000 scene instances/2.5 MB JSON. Local GLB IDs remap into fresh local storage; provider and bundled asset references preserved. Existing projects are not overwritten; imported scripts/native automation disabled. Missing local GLBs stop import. No arbitrary ZIP source execution or standalone texture uploads. For Roblox-native maps favor native Parts/WedgeParts/SpawnLocation and already-authorized asset IDs. Play in private Roblox verifies configured experience visibility before upload and blocks major native fallbacks. A private experience and correctly scoped Open Cloud key/IDs must exist. Actual Roblox acceptance/playback is not guaranteed.
