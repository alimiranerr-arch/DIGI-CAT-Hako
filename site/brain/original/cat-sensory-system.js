// DIGI-CAT sensory input layer: normalized signals, not raw biological receptors.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
const CHANNELS=Object.freeze(["visual","auditory","touch","smell","balance","whiskers","temperature","taste","proprioception"]);
export const CAT_SENSORY_ATLAS=Object.freeze({
  visual:{label:"Görme",region:"visual_cortex",role:"Şekil, hareket, ışık ve çevresel konum bilgisi."},
  auditory:{label:"İşitme",region:"auditory_cortex",role:"Seslerin ve yönlerinin işlenmesi."},
  touch:{label:"Dokunma",region:"somatosensory_cortex",role:"Temas, basınç ve vücut yüzeyinden gelen duyular."},
  smell:{label:"Koku",region:"olfactory_bulb",role:"Koku ipuçlarının algılanması; kedilerde önemli bir duyusal kanal."},
  balance:{label:"Denge ve hareket algısı",region:"cerebellum",role:"Vestibüler sistem ve vücut hareketinden gelen denge bilgisinin koordinasyona katkısı."},\n  whiskers:{label:"Bıyık ve yakınlık algısı",region:"somatosensory_cortex",role:"Yakın çevre, temas ve boşluk ipuçları."},\n  temperature:{label:"Sıcaklık algısı",region:"somatosensory_cortex",role:"Çevre ve yüzey sıcaklığına ilişkin normalize ipuçları."},\n  taste:{label:"Tat algısı",region:"gustatory_cortex",role:"Yiyecek ve içeceklerle ilişkili tat ipuçları."},\n  proprioception:{label:"Propriyosepsiyon",region:"cerebellum",role:"Uzuv ve gövde konumuna ilişkin soyut beden farkındalığı ipuçları."}
});
export class CatSensorySystem{
  constructor(){this.activity=Object.fromEntries(CHANNELS.map(k=>[k,0]));this.totalInputs=0;}
  step(input={},dt=.016){
    const delta=clamp(dt,0,.1),blend=1-Math.exp(-delta*10);
    for(const channel of CHANNELS){
      const target=clamp(input[channel]||0);
      this.activity[channel]=clamp(this.activity[channel]+(target-this.activity[channel])*blend);
      if(target>0)this.totalInputs++;
    }
    return {...this.activity};
  }
  snapshot(){return {channels:{...this.activity},atlas:CAT_SENSORY_ATLAS,totalInputs:this.totalInputs};}
}
