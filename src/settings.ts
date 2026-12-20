export const DEFAULT_SETTINGS={
 theme:'midnight',screen:'standard',defaultGame:'classic',enabledGames:['classic','single','five','royale'],
 soundProfile:'mechanical',soundVolume:65,voiceEnabled:true,voiceURI:'',voiceLanguage:'en-US',
 voiceRate:100,announcement:'all',allowThemeSelection:true,paused:false,
} as const;
export type CabinetSettings={
 theme:string,screen:string,defaultGame:string,enabledGames:string[],soundProfile:string,soundVolume:number,
 voiceEnabled:boolean,voiceURI:string,voiceLanguage:string,voiceRate:number,announcement:string,allowThemeSelection:boolean,paused:boolean
};
const choice=(x:unknown,items:string[])=>typeof x==='string'&&items.includes(x);
const range=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
export function validateSettings(input:any): input is CabinetSettings{
 return input!==null&&typeof input==='object'&&!Array.isArray(input)&&
 Object.keys(input).length===Object.keys(DEFAULT_SETTINGS).length&&Object.keys(DEFAULT_SETTINGS).every(k=>Object.hasOwn(input,k))&&
 choice(input.theme,['midnight','gold','emerald','neon'])&&choice(input.screen,['standard','cabinet','compact'])&&
 Array.isArray(input.enabledGames)&&input.enabledGames.length>0&&input.enabledGames.length<=4&&
 input.enabledGames.every((x:any)=>choice(x,['classic','single','five','royale']))&&new Set(input.enabledGames).size===input.enabledGames.length&&
 input.enabledGames.includes(input.defaultGame)&&choice(input.soundProfile,['mechanical','synth','silent'])&&range(input.soundVolume,0,100)&&
 typeof input.voiceEnabled==='boolean'&&typeof input.voiceURI==='string'&&input.voiceURI.length<=200&&
 !/[\x00-\x1f\x7f]/.test(input.voiceURI)&&typeof input.voiceLanguage==='string'&&/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(input.voiceLanguage)&&input.voiceLanguage.length<=40&&
 range(input.voiceRate,70,130)&&choice(input.announcement,['wins','bonus','all'])&&
 typeof input.allowThemeSelection==='boolean'&&typeof input.paused==='boolean';
}
