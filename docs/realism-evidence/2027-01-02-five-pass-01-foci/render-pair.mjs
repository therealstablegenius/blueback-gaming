import {writeFileSync,mkdirSync} from 'node:fs';
import {circularTransfer} from '../../../simkit/aerospace-sdk/hohmann-transfer/transfer.mjs';
import {ellipseFociDiagram} from '../../../simkit/aerospace-sdk/hohmann-transfer/ellipse-foci.mjs';
import {coastMomentumDiagram} from '../../../simkit/aerospace-sdk/hohmann-transfer/coast-momentum.mjs';
const out=process.argv[2]||'render';mkdirSync(out,{recursive:true});
const root='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="621" viewBox="0 0 400 621"><rect width="400" height="621" fill="#0c1524"/>';
for(const [title,ri,rf] of [['raise',8e6,16e6],['lower',16e6,8e6],['same',8e6,8e6]]){
 const t=circularTransfer(4e14,ri,rf), panel=ellipseFociDiagram(t,.5);
 const top=coastMomentumDiagram(t,.5).replace('<svg xmlns=', '<svg x="0" y="0" width="400" height="253" xmlns=');
 writeFileSync(out+'/'+title+'-before.svg',root+top+'</svg>');
 writeFileSync(out+'/'+title+'-after.svg',root+top+panel.replace('<svg xmlns=', '<svg x="0" y="253" width="400" height="368" xmlns=')+'</svg>');
}
