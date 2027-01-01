import { buildUpdatedLabLinks } from './anatomy-landmark-patch.js';
export const STRUCTURE_TO_LAB=Object.freeze({
  sa_node:['av_block_mobitz_1','II','pacemaker_consult','cardiac'],
  tricuspid_septal_leaflet:['av_block_3rd','V1','transvenous_pacing_prep','cardiac'],
  left_ventricle:['stemi_perfusing','V4','cabg_territory_review','cardiac'],
  lad_artery:['vt_pulseless_to_vf','V3','pci_handoff','endovascular'],
  right_coronary_artery:['stemi_perfusing','V4','pci_handoff','endovascular'],
  sternum:['nsr_01','V1-V6','chest_landmark_check','incision'],
  general:['nsr_01','V1-V6','general_prep','incision']
});
export function buildLabLinks(structureId) {
  const id=structureId==='av_node'?'tricuspid_septal_leaflet':structureId==='thoracic_wall'?'sternum':structureId||'general';
  return buildUpdatedLabLinks(id,structure=>{
    const [scenario,leads,proc,procedure]=Object.hasOwn(STRUCTURE_TO_LAB,structure)?STRUCTURE_TO_LAB[structure]:STRUCTURE_TO_LAB.general;
    const params=new URLSearchParams({from:'anatomy',structure,scenario,leads});
    const orParams=new URLSearchParams({from:'anatomy',structure,proc,procedure});
    return {ekgMonitorUrl:'/blueback-university/ekg.html?'+params+'#monitor',ekgLeadsUrl:'/blueback-university/ekg.html?'+params+'#leads',
      operatingRoomUrl:'/blueback-university/operating-room.html?'+orParams};
  });
}
