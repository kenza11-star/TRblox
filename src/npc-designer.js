const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const quoted=s=>JSON.stringify(s);
export function patrolRoute(width,depth,speed){
 if(!finite(width,4,128)||!finite(depth,4,128)||!finite(speed,1,20))throw Error('Patrol width/depth 4–128 and speed 1–20');
 const points=[[0,0,0],[width,0,0],[width,0,depth],[0,0,depth],[0,0,0]],times=[0];for(let i=1;i<points.length;i++)times.push(times.at(-1)+Math.hypot(...points[i].map((v,j)=>v-points[i-1][j]))/speed);
 if(times.at(-1)>180)throw Error('Patrol loop exceeds 180 seconds; increase speed or shorten route');return {points,times,duration:times.at(-1)};
}
export function npcOperations({name='Guide',dialogue='Welcome to the map!',origin=[0,0,0],width=12,depth=12,speed=4,enabled=false},workspace,server,id){
 if(typeof name!=='string'||!/^[A-Za-z0-9 _-]{1,40}$/.test(name)||typeof dialogue!=='string'||!dialogue.trim()||dialogue.length>200||/[\x00-\x1f\x7f]/.test(dialogue)||!Array.isArray(origin)||origin.length!==3||!origin.every(v=>finite(v,-99000,99000)))throw Error('Invalid NPC name, dialogue or origin');
 const route=patrolRoute(width,depth,speed),mid=id(),modelName='NPC '+name+' '+mid.slice(-8),ops=[{type:'create',id:mid,parentId:workspace,className:'Model',name:modelName}],tracks=[];
 const parts=[['Head',[0,4.9,0],[1.2,1.2,1.2],[.86,.67,.45]],['Torso',[0,3.25,0],[2,2,1],[.18,.38,.61]],['Left arm',[-1.5,3.25,0],[1,2,1],[.86,.67,.45]],['Right arm',[1.5,3.25,0],[1,2,1],[.86,.67,.45]],['Left leg',[-.5,1.25,0],[1,2,1],[.25,.29,.35]],['Right leg',[.5,1.25,0],[1,2,1],[.25,.29,.35]]];
 for(const [partName,offset,Size,Color] of parts){const pid=id(),Position=origin.map((v,i)=>v+offset[i]);ops.push({type:'create',id:pid,parentId:mid,className:'Part',name:partName,properties:{Position,Size,Color,Anchored:true,CanCollide:false,Material:'Plastic'}});tracks.push({target:pid,channel:'Position',keys:route.points.map((p,i)=>({time:route.times[i],value:Position.map((v,j)=>v+p[j]),ease:'Linear'}))});}
 ops.push({type:'create',id:id(),parentId:workspace,className:'StudioSequence',name:name+' patrol preview',properties:{Duration:route.duration,Loop:true,NativeEnabled:false,Tracks:tracks}});
 // All interpolated values are validated numbers or escaped text; no user-provided executable code.
 const source=[
 'local RunService = game:GetService("RunService")',
 'local model = workspace:WaitForChild('+quoted(modelName)+', 10)',
 'if not model or not model:IsA("Model") then return end',
 'local head = model:FindFirstChild("Head")',
 'if not head or not head:IsA("BasePart") then return end',
 'local start = model:GetPivot()',
 'local points = {'+route.points.map(p=>'Vector3.new('+p.join(',')+')').join(',')+'}',
 'local times = {'+route.times.join(',')+'}',
 'local duration = times[#times]',
 'local elapsed = 0',
 'local connection',
 'connection = RunService.Heartbeat:Connect(function(dt)',
 '  if not model.Parent then connection:Disconnect() return end',
 '  elapsed = (elapsed + math.min(dt, 0.25)) % duration',
 '  local i = 1',
 '  while i < #times - 1 and elapsed >= times[i + 1] do i += 1 end',
 '  local t = (elapsed - times[i]) / (times[i + 1] - times[i])',
 '  model:PivotTo(start + points[i]:Lerp(points[i + 1], t))',
 'end)',
 'local prompt = Instance.new("ProximityPrompt")',
 'prompt.ActionText = "Talk"',
 'prompt.ObjectText = '+quoted(name),
 'prompt.MaxActivationDistance = 10',
 'prompt.Parent = head',
 'local bubble = Instance.new("BillboardGui")',
 'bubble.Size = UDim2.fromOffset(240, 64)',
 'bubble.StudsOffset = Vector3.new(0, 2.5, 0)',
 'bubble.AlwaysOnTop = true',
 'bubble.Enabled = false',
 'bubble.Parent = head',
 'local label = Instance.new("TextLabel")',
 'label.Size = UDim2.fromScale(1, 1)',
 'label.BackgroundTransparency = 0.2',
 'label.BackgroundColor3 = Color3.fromRGB(25, 29, 35)',
 'label.TextColor3 = Color3.new(1, 1, 1)',
 'label.TextWrapped = true',
 'label.TextScaled = true',
 'label.Text = '+quoted(dialogue),
 'label.Parent = bubble',
 'local stamp = 0',
 'prompt.Triggered:Connect(function(player)',
 '  local char = player.Character',
 '  local root = char and char:FindFirstChild("HumanoidRootPart")',
 '  if not root or (root.Position - head.Position).Magnitude > 12 then return end',
 '  stamp += 1',
 '  local current = stamp',
 '  bubble.Enabled = true',
 '  task.delay(3, function() if bubble.Parent and stamp == current then bubble.Enabled = false end end)',
 'end)'
 ].join('\n');
 ops.push({type:'create',id:id(),parentId:server,className:'Script',name:name+' patrol and talk',properties:{Source:source,Disabled:!enabled}});
 return ops;
}
