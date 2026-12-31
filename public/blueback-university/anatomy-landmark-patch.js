export const LANDMARK_NOTES=Object.freeze({
  tricuspid_septal_leaflet:'Regional landmark only. The AV node has no separate mesh in this model. The septal leaflet of the tricuspid valve helps orient you to the AV nodal region in the triangle of Koch.'
});
export const MESH_MAP=Object.freeze({
  FJ2631:'lad_artery',FJ2436:'tricuspid_septal_leaflet',FJ3178:'sternum',
  FJ2422:'left_ventricle',FJ2723:'right_coronary_artery'
});
export const UPDATED_BLIND_DRILLS=[
  {id:'lad_exposure',prompt:'Expose and select the main LAD artery while keeping the heart visible.',
    targetStructureId:'lad_artery',requiredSystem:'arteries',forbiddenHiddenSystems:['heart'],maxPeelFactor:.65,
    hint:'Start at the left coronary artery. Follow the anterior interventricular groove.'},
  {id:'av_region_landmark',prompt:'Keep the heart visible and select the septal leaflet of the tricuspid valve as an AV-region landmark.',
    targetStructureId:'tricuspid_septal_leaflet',requiredSystem:'heart',forbiddenHiddenSystems:['heart'],maxPeelFactor:.75,
    landmarkNote:LANDMARK_NOTES.tricuspid_septal_leaflet,hint:'Use a coronal section to look between the right atrium and right ventricle.'},
  {id:'thorax_landmarks',prompt:'Keep the bony chest wall visible and select the body of the sternum, a landmark for V1 and V2.',
    targetStructureId:'sternum',requiredSystem:'skeleton',forbiddenHiddenSystems:['skeleton'],maxPeelFactor:.35,
    hint:'Find the flat midline bone between the manubrium and xiphoid process.'}
];
export function gradeLandmarkDrill(drill,attempt,baseGrader) {
  const outcome=baseGrader(drill,attempt);
  return {...outcome,landmarkNote:drill.landmarkNote || null};
}
export function buildUpdatedLabLinks(id,baseBuildLabLinks){
  const links=baseBuildLabLinks(id);
  if(id!=='tricuspid_septal_leaflet') return links;
  for(const [name,path] of Object.entries(links)) {
    const url=new URL(path,'https://bluebackgaming.com');
    url.searchParams.set('landmark',id);
    url.searchParams.set('proxy','av_node_region');
    url.searchParams.set('landmarkNote','septal_leaflet_av_region');
    links[name]=url.pathname+url.search+url.hash;
  }
  return links;
}
export function noteFor(params) {
  return params.get('landmark')==='tricuspid_septal_leaflet' && params.get('landmarkNote')==='septal_leaflet_av_region'
    ?LANDMARK_NOTES.tricuspid_septal_leaflet:'';
}
