// Frame-rate hysteresis. Scale only Balanced; High and Low keep their selected caps.
export class AdaptiveResolution{
 constructor(){this.mode='';this.cap=1;this.ratio=1;this.low=0;this.high=0;}
 configure(mode,dpr=1){const max={Low:.8,Balanced:1.25,High:1.75}[mode]??1.25,cap=Math.max(.5,Math.min(max,Number.isFinite(dpr)&&dpr>0?dpr:1));if(this.mode!==mode||this.cap!==cap){this.mode=mode;this.cap=cap;this.ratio=cap;this.low=this.high=0;}return this.ratio;}
 sample(fps){if(this.mode!=='Balanced'||!Number.isFinite(fps)||fps<0)return this.ratio;
 if(fps<27){this.low++;this.high=0;if(this.low>=2){this.ratio=Math.max(Math.max(.5,this.cap*.55),Math.round(this.ratio*.85*100)/100);this.low=0;}}
 else if(fps>=48){this.high++;this.low=0;if(this.high>=5){this.ratio=Math.min(this.cap,Math.round((this.ratio+.1)*100)/100);this.high=0;}}
 else this.low=this.high=0;
 return this.ratio;}
 resetSamples(){this.low=this.high=0;}
}
