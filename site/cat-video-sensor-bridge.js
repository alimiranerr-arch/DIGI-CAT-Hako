// Browser-side bridge from a user-selected video element to DIGI-CAT sensory input.
// Uses frame-to-frame luminance difference only; it does not detect cats or infer emotions.
export class CatVideoSensorBridge {
  constructor(brain,{canvas=null,maxWidth=320,gain=1}={}) {
    if(!brain||typeof brain.stimulate!=="function")throw new TypeError("brain must expose stimulate(kind, intensity)");
    this.brain=brain;
    this.canvas=canvas||(typeof document!=="undefined"?document.createElement("canvas"):null);
    if(!this.canvas)throw new Error("A canvas is required in this environment");
    this.context=this.canvas.getContext("2d",{willReadFrequently:true});
    if(!this.context)throw new Error("2D canvas context is unavailable");
    this.maxWidth=Math.max(64,Math.floor(maxWidth));
    this.gain=Math.max(0,Math.min(4,Number(gain)||0));
    this.previous=null;
    this.samples=0;
    this.last={visual:0,brightness:0,motion:0};
  }
  sample(video){
    if(!video||!Number.isFinite(video.videoWidth)||video.videoWidth<=0||video.readyState<2)
      return {...this.last,available:false};
    const scale=Math.min(1,this.maxWidth/video.videoWidth);
    const width=Math.max(1,Math.round(video.videoWidth*scale));
    const height=Math.max(1,Math.round(video.videoHeight*scale));
    this.canvas.width=width;this.canvas.height=height;
    this.context.drawImage(video,0,0,width,height);
    const pixels=this.context.getImageData(0,0,width,height).data;
    let brightness=0,difference=0,count=0;
    const stride=Math.max(1,Math.floor((width*height)/4096));
    for(let p=0,idx=0;p<width*height;p+=stride,idx=p*4){
      const lum=.2126*pixels[idx]+.7152*pixels[idx+1]+.0722*pixels[idx+2];
      brightness+=lum;
      if(this.previous)difference+=Math.abs(lum-this.previous[p]);
      count++;
    }
    const meanBrightness=brightness/count;
    const meanDifference=this.previous?difference/count:0;
    this.previous=new Float32Array(width*height);
    for(let p=0;p<width*height;p++){const i=p*4;this.previous[p]=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];}
    const visual=Math.max(0,Math.min(1,meanDifference/48*this.gain));
    this.brain.stimulate("visual",visual);
    this.samples++;
    this.last={visual,brightness:meanBrightness/255,motion:meanDifference/255,available:true,samples:this.samples};
    return {...this.last};
  }
  reset(){this.previous=null;this.samples=0;this.last={visual:0,brightness:0,motion:0};}
}
