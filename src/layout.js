import {assetPreview} from './asset-preview.js';
const shapes={
 select:'<path d="m4 3 14 10-7 1-3 7z"/>',
 move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
 rotate:'<path d="M20 8a9 9 0 1 0 0 8M20 3v5h-5"/>',
 scale:'<rect x="3" y="9" width="12" height="12" rx="1"/><path d="M11 13 21 3M15 3h6v6"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
 terrain:'<path d="m2 19 7-12 4 6 3-9 6 15zM7 11l2 2 2-2"/>',
 toolbox:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 13h18M10 12v3h4v-3"/>',
 script:'<path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
 duplicate:'<rect x="7" y="7" width="14" height="14" rx="2"/><path d="M17 7V3H3v14h4"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
 snap:'<path d="M4 3v10a8 8 0 0 0 16 0V3h-5v10a3 3 0 0 1-6 0V3zM4 8h5M15 8h5"/>',
 focus:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/><circle cx="12" cy="12" r="4"/>',
 grid:'<rect x="3" y="3" width="18" height="18"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
 wire:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M3 17l18-10M21 17 3 7"/>',
 explorer:'<path d="M3 4h7l2 3h9v13H3zM6 11h12M6 15h9"/>',
 properties:'<path d="M3 5h18M3 12h18M3 19h18"/><circle cx="8" cy="5" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="19" r="2" fill="currentColor"/>',
 fullscreen:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>',
 play:'<path d="m7 4 14 8-14 8z" fill="currentColor" stroke="none"/>',
 stop:'<rect x="5" y="5" width="14" height="14" fill="currentColor" stroke="none"/>',
 save:'<path d="M4 3h13l4 4v14H3V3zM7 3v7h10V3M7 21v-7h10v7"/>',
 undo:'<path d="m8 4-5 5 5 5M3 9h10a7 7 0 0 1 7 7v3"/>',
 redo:'<path d="m16 4 5 5-5 5M21 9H11a7 7 0 0 0-7 7v3"/>',
 link:'<path d="m9 15 6-6M8 17l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 7l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0) scale(.92)"/>',
 spawn:'<circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3M8 16l-3 3"/>',
 house:'<path d="m2 11 10-8 10 8M5 9v12h14V9M10 21v-7h4v7"/>',
 tree:'<path d="m12 2 7 8h-4l6 7H3l6-7H5zM12 17v5"/>',
 stairs:'<path d="M3 21v-5h6v-5h6V6h6v15z"/>',
 upload:'<path d="M12 16V3M6 9l6-6 6 6M4 15v6h16v-6"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'
};
export const icon=(k,cls='')=>'<svg class="studio-icon '+cls+'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(shapes[k]||shapes.cube)+'</svg>';
const ribbon=(id,label,k,attrs='',style='')=>'<button '+(id?'id="'+id+'" ':'')+'class="rib '+style+'" title="'+label+'" '+attrs+'>'+icon(k)+'<span>'+label+'</span></button>';
const group=(title,show,body)=>'<section class="ribbon-group" data-ribbon-group="'+show+'"><div class="ribbon-items">'+body+'</div><div class="ribbon-caption">'+title+'</div></section>';
const tile=(key,label,kind,category)=>'<button class="asset-tile" data-template="'+key+'" data-category="'+category+'"><span class="asset-thumb '+kind+'">'+assetPreview(key)+'</span><span class="asset-name">'+label+'</span><span class="asset-kind">'+(category==='World'?'Template':'Instance')+'</span></button>';
export const layout=()=>`<header class="menu">
 <div class="brand"><span class="logo">T</span><span class="word">TRblox Studio</span></div>
 <button id="projects" class="top-text">File</button><button id="connect" class="top-text">${icon('link')}<span>Connect</span></button>
 <span id="projectName" class="project">Untitled</span><span class="spacer"></span><span class="pill"><i id="dot" class="dot"></i><span id="connection" class="label">Local</span></span>
 <button id="undo" class="top-icon" title="Undo">${icon('undo')}</button><button id="redo" class="top-icon" title="Redo">${icon('redo')}</button>
 <button id="save" class="top-icon" title="Save snapshot">${icon('save')}</button><button id="run" class="top-icon play" title="Local character playtest">${icon('play')}<span>Play</span></button><button id="publish" class="top-text" title="Publish place">${icon('upload')}<span>Publish</span></button><button id="robloxAccount" class="top-text account-button" title="Select Roblox public profile"><img id="accountPicture" alt="" hidden><span id="accountName">Roblox Profile</span></button><button id="fullscreen" class="top-icon" title="Fullscreen">${icon('fullscreen')}</button>
 </header><div class="ribbon-shell"><nav class="ribbon-tabs" aria-label="Studio ribbon">${['Home','Model','Terrain','Script','Visuals','Test','View'].map((s,i)=>'<button data-ribbon-tab="'+s+'" class="'+(i===0?'active':'')+'">'+s+'</button>').join('')}<span class="spacer"></span><button id="leftToggle" title="Toggle toolbox">${icon('toolbox')}<span>Toolbox</span></button><button id="rightToggle" title="Toggle Explorer and Properties">${icon('explorer')}<span>Explorer</span></button><button id="toggleRibbon" title="Collapse ribbon" aria-expanded="true">⌃</button></nav>
 <div class="toolbar">
 ${group('Tools','Home Model',ribbon('','Select','select','data-mode="select"','active')+ribbon('','Move','move','data-mode="translate"')+ribbon('','Scale','scale','data-mode="scale"')+ribbon('','Rotate','rotate','data-mode="rotate"'))}
 ${group('Insert','Home Model',ribbon('add','Part','cube')+ribbon('insertSpawn','Spawn','spawn')+ribbon('insertScript','Script','script'))}
 ${group('Edit','Home Model',ribbon('duplicate','Duplicate','duplicate')+ribbon('delete','Delete','trash','','danger'))}
 ${group('Transform','Home Model',ribbon('snap','Snap','snap','','active')+'<label class="ribbon-step">Move<select id="step" aria-label="Snap distance"><option>.25</option><option>.5</option><option selected>1</option><option>2</option><option>4</option></select><small>studs</small></label>')}
 ${group('World','Home Terrain',ribbon('starter','Baseplate','grid')+ribbon('terrainBuild','Generate','terrain')+ribbon('openToolbox','Toolbox','toolbox'))}
 ${group('Code','Script',ribbon('openScript','Edit source','script')+ribbon('openCraft','Crafting','cube'))}
 ${group('Simulation','Test',ribbon('playRibbon','Play','play')+ribbon('simulateOnly','Physics only','cube')+ribbon('physicsLab','Physics lab','cube')+ribbon('testOutput','Output','script'))}
 ${group('Visual effects','Visuals',ribbon('openVisuals','Render','grid')+ribbon('openLighting','Lighting / VFX','spawn')+ribbon('openMaterials','Materials','cube')+ribbon('openScaleGuide','Scale guide','properties'))}
 ${group('Workspace','View',ribbon('compactUI','Compact','properties')+ribbon('resetUI','Reset layout','rotate'))}
 ${group('Display','Home View',ribbon('focus','Focus','focus')+ribbon('grid','Grid','grid','','active')+ribbon('wire','Wireframe','wire')+ribbon('viewFull','Fullscreen','fullscreen'))}
 </div></div>
 <main id="workspace" class="workspace">
 <aside class="dock left"><section class="terrain-dock"><div class="dockhead"><span class="dock-title">${icon('terrain')}Terrain Editor</span><button id="terrainCollapse" title="Collapse terrain">−</button></div><div id="terrainTools" class="terrain-tools"><button data-template="Heightfield">${icon('terrain')}<span>Generate</span></button><button data-template="Forest">${icon('tree')}<span>Forest</span></button><button data-template="Starter">${icon('grid')}<span>Baseplate</span></button></div><div class="terrain-note">Part-based terrain</div></section>
 <div class="dockhead"><span class="dock-title">${icon('toolbox')}Toolbox</span><button id="closeLeft" title="Close toolbox">×</button></div><div class="docktools"><input id="assetSearch" placeholder="Search toolbox" aria-label="Search toolbox"></div><div class="asset-categories"><button class="active" data-asset-category="All">All</button><button data-asset-category="World">World</button><button data-asset-category="Objects">Objects</button></div><div class="dockbody assets"><div class="asset-label">Local assets</div><div class="asset-grid" id="assets">
 ${tile('Starter','Baseplate','grid','World')+tile('House','House','house','World')+tile('Forest','Forest','tree','World')+tile('Stairs','Stairs','stairs','World')+tile('Heightfield','Terrain','terrain','World')+tile('Physics lab','Physics lab','cube','World')+tile('Part','Part','cube','Objects')+tile('SpawnLocation','Spawn','spawn','Objects')+tile('Script','Script','script','Objects')}
 </div><div class="toolbox-note">Generated locally · no marketplace downloads</div></div><div id="leftResize" class="edge-resize edge-right" role="separator" tabindex="0" aria-label="Resize toolbox"></div></aside>
 <section class="center"><div class="viewport-tab"><span class="place-icon">${icon('cube')}</span><span id="placeTab">Place1</span><span class="view-mode-label">3D Viewport</span><span class="spacer"></span><button id="frame" title="Frame selection (F)">${icon('focus')}<span>Frame</span></button></div>
 <div class="viewport"><div id="canvas" class="canvas-host"></div><div class="viewbar"><select id="view" aria-label="Camera view"><option value="perspective">Perspective</option><option value="top">Top</option><option value="front">Front</option><option value="right">Right</option></select><div class="viewport-actions"><button id="viewportFocus" title="Frame selection">${icon('focus')}</button><button id="viewportPerspective" title="Perspective">${icon('cube')}</button><button id="viewportSolo" title="Maximize viewport">${icon('fullscreen')}</button></div><div class="spacer"></div><div class="view-cube"><button data-view="top" class="axis-y" title="Top view">Y</button><div><button data-view="front" class="axis-z" title="Front view">Z</button><button data-view="right" class="axis-x" title="Right view">X</button></div></div></div>
 <div class="empty-scene" id="emptyScene"><strong>Empty Workspace</strong><span>Add a part or start with a baseplate.</span><button id="emptyBase" class="primary">Create baseplate</button></div><div class="viewhint" id="viewhint">Orbit · Pinch zoom · Tap select</div><div id="playHUD" class="play-hud hidden"><div id="playLook" class="play-look"></div><div id="playGameGui" class="play-game-gui" aria-hidden="true"></div><div class="play-top"><button id="returnEditor" class="return-editor" title="Return to editor" aria-label="Return to editor">T</button><img id="playPicture" class="play-picture" alt="" hidden referrerpolicy="no-referrer"><div class="play-label"><strong id="playName">Classic R6</strong><small id="playStatus">Local playtest</small></div><div class="spacer"></div><div class="play-zoom"><button id="playZoomIn" aria-label="Zoom in">+</button><button id="playZoomOut" aria-label="Zoom out">−</button></div><button id="playView">1st person</button><button id="playRespawn">Respawn</button></div><div id="playStick" class="play-stick" aria-label="Movement joystick"><div id="playNub"></div></div><button id="playJump" class="play-jump" aria-label="Jump">↑</button><div class="play-help">WASD · Space · Drag camera · V · Esc</div></div></div>
 <div class="panel" id="panel"><div id="bottomResize" class="bottom-resize" role="separator" tabindex="0" aria-label="Resize bottom panel"></div><div class="paneltabs"><button data-tab="output">Output</button><button data-tab="script">Script</button><button data-tab="build">Build</button><button data-tab="craft">Crafting</button><button data-tab="visuals">Visuals</button><button data-tab="timeline">Timeline</button><button data-tab="advanced">Advanced</button><button data-tab="ai3d">AI 3D</button><button data-tab="versions">Versions</button><div class="spacer"></div><button id="closePanel" title="Toggle bottom panel">⌃</button></div><div class="panelbody" id="panelbody"></div></div></section>
 <aside class="dock right"><section class="explorer-dock"><div class="dockhead"><span class="dock-title">${icon('explorer')}Explorer <small id="objectCount"></small></span><div><button id="addExplorer" title="Insert object">＋</button><button id="closeRight" title="Close right dock">×</button></div></div><div class="docktools"><input id="search" placeholder="Search Explorer" aria-label="Filter nodes"></div><div id="tree" class="dockbody tree"></div></section><div id="rightSplitter" class="dock-splitter" role="separator" aria-label="Resize Explorer and Properties" tabindex="0"></div><section class="properties-dock"><div class="dockhead"><span class="dock-title">${icon('properties')}Properties</span><button id="propertiesCollapse" title="Collapse properties">−</button></div><div class="docktools property-filter"><input id="propertySearch" placeholder="Filter properties" aria-label="Filter properties"></div><div id="inspector" class="dockbody"></div></section><div id="rightResize" class="edge-resize edge-left" role="separator" tabindex="0" aria-label="Resize inspector"></div></aside>
 </main><footer class="statusbar"><span id="status">Ready</span><span class="spacer"></span><span id="rev" class="stat">Rev 0</span><span id="stats" class="stat">— FPS</span></footer><dialog id="dialog" class="dialog"></dialog>`;
