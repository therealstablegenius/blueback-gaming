import {LANDMARK_NOTES,MESH_MAP} from './anatomy-landmark-patch.js';
export const systemLesson={
  skin:'Skin forms a protective barrier. Change its opacity to compare the body surface with deeper landmarks.',
  skeleton:'The skeleton supports movement and protects organs. Compare the contours of this bone with the joints and soft tissues around it.',
  muscles:'Muscles generate tension. Follow the direction of the muscle from one attachment toward the other and look at the nearby joints.',
  heart:'The heart moves blood through the pulmonary and systemic circuits. Relate this structure to a chamber and the direction of flow.',
  arteries:'Arteries carry blood away from the heart. Trace this vessel toward its parent artery and look for the region its branches reach.',
  veins:'Veins return blood toward the heart. Follow this vessel toward a larger collecting vein and compare it with nearby arteries.',
  nerves:'The nervous system carries sensory and motor information. Follow the path and compare its branches with adjacent vessels and muscles.',
  organs:'Organs depend on adjacent structures for support, blood supply and nerve connections. Use a section view to compare their positions.'
};
const specific={
  lad_artery:'The LAD follows the front of the interventricular groove. It supplies part of the left ventricular wall and the interventricular septum. Follow it toward the apex.',
  left_ventricle:'This cavity receives blood from the left atrium through the mitral valve. During ejection, blood passes through the aortic valve into the aorta.',
  tricuspid_septal_leaflet:LANDMARK_NOTES.tricuspid_septal_leaflet+' This valve lies between the right atrium and right ventricle. The leaflet hinge helps define a boundary of the triangle.',
  sternum:'This is the central portion of the breastbone. For V1 and V2, identify the fourth intercostal spaces at the right and left sternal borders. V4 uses the fifth space at the left midclavicular line.',
  right_coronary_artery:'The right coronary artery arises near the aortic root and courses in the right atrioventricular groove. Compare its course with the left coronary tree.',
  FJ2424:'The right atrium receives systemic venous blood. Locate the two venae cavae and the tricuspid valve leading toward the right ventricle.',
  FJ2423:'The right ventricle sends blood through the pulmonary valve toward the lungs. Compare its position with the left ventricle.',
  FJ2425:'The left atrium receives blood from the pulmonary veins and delivers it through the mitral valve into the left ventricle.',
  FJ3411:'The arch changes the direction of the aorta. Look for the branches supplying the upper body before following the descending portion.',
  FJ3413:'The ascending aorta receives blood from the left ventricle. Look near its root for the origins of the coronary arteries.',
  FJ3441:'This major vein returns blood from the lower body to the right atrium. Compare it with the aorta and superior vena cava.'
};
export function structureLesson(p,sysName) {
  const id=MESH_MAP[p.id]||p.id;
  const nearby=[...new Set(p.within||[])].filter(n=>n && !['human body',p.name.toLowerCase()].includes(n.toLowerCase())).slice(0,2);
  const line=nearby.length?' In the atlas this structure belongs to '+nearby.join(' and ')+'.':'';
  const detail=specific[id]||systemLesson[p.system];
  const volume=p.volumeCm3>=.1?' Its simplified model occupies about '+p.volumeCm3+' cubic centimeters.':'';
  return p.name+'. '+sysName+'.'+line+' '+detail+volume+' Rotate the view to compare the front and back, or isolate this system to examine its shape.';
}
