// Virtual service model; texture coefficients are illustrative graphics parameters, not clinical hair measurements.
export const TEXTURES={straight:{label:'Straight / fine',shrinkage:1},wavy:{label:'Wavy',shrinkage:1.12},curly:{label:'Curly',shrinkage:1.28},coily:{label:'Coily / tight curl',shrinkage:1.45}};
export const CUTS={mid_fade:[0,3,6,13,1],low_taper:[3,6,13,13,1],buzz_lineup:[6,6,6,6,1],scissor_crop:[6,13,13,13,1],beard_fade:[0,3,6,6,0]};
export const ZONES=['Temple','Low sides','Nape','Crown','Beard / outline'];
export const TOOLS={detail:0,g1:3,g2:6,g4:13,trimmer:1,scissors:13};
export function barberStart(texture='coily',cut='mid_fade',skin='deep'){return{texture,cut,skin,station:'chair',clean:false,consent:false,wet:false,foam:false,conditioned:false,washed:false,sectioned:false,product:'none',hair:[20,20,20,20,20],passes:0,failures:0,finished:false}}
export function barberAction(s,action,arg){const fail=note=>{s.failures++;return {ok:false,note}},ok=note=>({ok:true,note});
 if(action==='sanitize'){s.clean=true;return ok('Virtual sanitation checklist verified. Follow actual product labels and local requirements.')}
 if(action==='consent'){s.consent=true;return ok('Client request and simulated consent confirmed.')}
 if(!s.consent||!s.clean)return fail('Confirm consent and sanitation first.');
 if(action==='station'){if(!['chair','bowl'].includes(arg))return fail('Unknown station.');s.station=arg;return ok('Station changed.')}
 if(action==='wet'&&s.station==='bowl'){s.wet=true;s.washed=false;return ok('Virtual wetting pass.')}
 if(action==='shampoo'&&s.station==='bowl'&&s.wet){s.foam=true;s.washed=false;s.product='shampoo';return ok('Virtual lather applied.')}
 if(action==='rinse'&&s.station==='bowl'&&s.foam){s.foam=false;s.washed=true;return ok('Virtual rinse complete.')}
 if(action==='conditioner'&&s.station==='bowl'&&s.washed){s.foam=true;s.conditioned=true;s.product='conditioner';s.washed=false;return ok('Virtual conditioner applied; rinse before proceeding.')}
 if(action==='section'&&s.station==='chair'&&s.washed&&!s.foam){s.sectioned=true;return ok('Virtual comb and section complete.')}
 if(action==='cut'&&s.station==='chair'&&s.sectioned&&!s.foam){const {zone,tool}=arg??{},target=CUTS[s.cut]?.[zone],height=TOOLS[tool];if(!Number.isInteger(zone)||zone<0||zone>=5||height===undefined)return fail('Select a zone and a valid tool.');if(height!==target)return fail('Tool does not match the requested virtual service zone.');s.hair[zone]=Math.min(s.hair[zone],height);s.passes++;return ok('Matching virtual pass recorded.')}
 if(action==='finish'&&s.station==='chair'&&s.washed&&s.hair.every((x,i)=>x===CUTS[s.cut][i])){s.product='finish';s.finished=true;return ok('Virtual service complete.')}
 return fail('Complete the previous workflow stage in the correct station.')}
export const barberScore=s=>s.hair.filter((x,i)=>x===CUTS[s.cut][i]).length;
