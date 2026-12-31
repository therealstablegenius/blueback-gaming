/** Public-domain algorithm adapted from Ralph Carmichael's PDAS Atmosphere
 * Fortran subroutine https://www.pdas.com/programs/atmos.f90 (retrieved 2026-12-30).
 * Source distribution: https://www.pdas.com/ (source is not copyrighted and may
 * be used in whole or part). LicenseRef-PDAS-Public-Domain; see PROVENANCE.md.
 * Original constants and normalized outputs retained for a comparison oracle.
 * Adaptation: JS zero-based bounded binary search and explicit domain guard;
 * not used by the production simulation SDK or live game. Not byte-identical.
 */
export function pdasRatios(altKm){
 if(!Number.isFinite(altKm)||altKm<0||altKm>80)throw new RangeError('reference fixture limited to 0–80 km');
 const R=6369.0,GMR=34.163195;
 const htab=[0,11,20,32,47,51,71,84.852],ttab=[288.15,216.65,216.65,228.65,270.65,270.65,214.65,186.946],ptab=[1,2.233611e-1,5.403295e-2,8.5666784e-3,1.0945601e-3,6.6063531e-4,3.9046834e-5,3.68501e-6],gtab=[-6.5,0,1,2.8,0,-2.8,-2,0];
 const h=altKm*R/(altKm+R);let i=0,j=htab.length-1;
 while(j>i+1){const k=Math.floor((i+j)/2);if(h<htab[k])j=k;else i=k;}
 const tgrad=gtab[i],tbase=ttab[i],dh=h-htab[i],tlocal=tbase+tgrad*dh,theta=tlocal/ttab[0];
 const delta=ptab[i]*(tgrad===0?Math.exp(-GMR*dh/tbase):(tbase/tlocal)**(GMR/tgrad));
 return [delta/theta,delta,theta];
}
