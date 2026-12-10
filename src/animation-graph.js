export const ANIMATION_STATES=['Idle','Walk','Run','Jump'];
export function validateTransition(mapping,state,count,blend){
 if(!ANIMATION_STATES.includes(state)||!Number.isInteger(count)||count<1||!Number.isFinite(blend)||blend<0||blend>3)throw Error('Invalid animation transition');
 const index=mapping[state];if(!Number.isInteger(index)||index<0||index>=count)throw Error('Assign a clip to '+state);return index;
}
export class AnimationGraphPlayer{
 constructor(mixer,clips){this.mixer=mixer;this.clips=clips;this.current=null;this.outgoing=null;this.state=null;this.remaining=0;}
 transition(mapping,state,blend){
 const index=validateTransition(mapping,state,this.clips.length,blend),clip=this.clips[index];
 if(this.current&&this.current.getClip()===clip){this.state=state;return this.current;}
 if(this.outgoing)throw Error('Wait for the current blend to finish or Stop / rest');
 const previous=this.current,next=this.mixer.clipAction(clip).reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();next.paused=false;
 if(previous&&blend>0){previous.paused=false;next.crossFadeFrom(previous,blend,false);this.outgoing=previous;this.remaining=blend;}else previous?.stop();
 this.current=next;this.state=state;return next;
 }
 update(dt){if(!this.current)return;this.mixer.update(dt);if(this.outgoing){this.remaining-=dt*Math.abs(this.mixer.timeScale);if(this.remaining<=0){this.outgoing.stop();this.outgoing=null;this.remaining=0;}}}
 stop(){this.outgoing?.stop();this.current?.stop();this.current=null;this.outgoing=null;this.state=null;this.remaining=0;}
}
