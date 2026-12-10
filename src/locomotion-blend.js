import * as T from 'three';
export function locomotionClip(clips,state){const groups={Idle:['idle','stand'],Walk:['walk','run','idle'],Run:['run','sprint','walk','idle'],Jump:['jump','fall','idle'],Fall:['fall','jump','idle']};for(const name of groups[state]||groups.Idle){const clip=clips.find(c=>c.name.toLowerCase().includes(name));if(clip)return clip;}return clips[0]||null;}
export class LocomotionBlend{
 constructor(mixer,clips){this.mixer=mixer;this.clips=clips;this.actions=new Map();this.target=null;}
 setState(state){this.setClip(locomotionClip(this.clips,state),state);}
 setClip(clip,state='Manual'){if(!clip||clip===this.target)return;this.target=clip;let item=this.actions.get(clip);if(!item){const action=this.mixer.clipAction(clip).reset().setEffectiveTimeScale(1);const once=state==='Jump'&&/jump/i.test(clip.name);action.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);action.clampWhenFinished=once;action.play();item={action,weight:this.actions.size?0:1};action.setEffectiveWeight(item.weight);this.actions.set(clip,item);}}
 update(dt,speed=0){const step=1-Math.exp(-Math.max(0,dt)*15);let sum=0;for(const [clip,item] of this.actions){item.weight+=(Number(clip===this.target)-item.weight)*step;sum+=item.weight;}for(const [clip,item] of this.actions){if(clip!==this.target&&item.weight<.002){item.action.stop();this.actions.delete(clip);continue;}item.action.setEffectiveWeight(sum?item.weight/sum:1);if(/walk|run|sprint/i.test(clip.name))item.action.setEffectiveTimeScale(Math.max(.45,Math.min(1.65,speed/(/walk/i.test(clip.name)?8:16))));}this.mixer.update(dt);}
}
