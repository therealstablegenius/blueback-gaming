// Original fictional district street lamps; no external model or geographic claim.
// Existing road coordinates and the city ground datum are kept exactly.
export function createCityLamps(THREE, scene, road, material) {
  const bases = road.flatMap(x => road.map(z => [x + 7.5, z + 7.5]));
  const g = -0.03; // existing city ground: center -0.13 + half-thickness 0.10 m
  const specs = [
    ['foot', new THREE.CylinderGeometry(.16,.23,.18,8), material.post, 0, g+.09, 0, 0],
    ['mast', new THREE.CylinderGeometry(.065,.10,4.85,8), material.post, 0, g+.18+4.85/2, 0, 0],
    ['arm', new THREE.CylinderGeometry(.047,.047,.88,6), material.post, -.42, 4.94, 0, Math.PI/2],
    ['housing', new THREE.BoxGeometry(.55,.16,.34), material.roof, -1.02, 4.93, 0, 0],
    ['diffuser', new THREE.BoxGeometry(.43,.035,.25), material.window, -1.02, 4.8325, 0, 0],
  ];
  const dummy = new THREE.Object3D();
  const batches = specs.map(([name,geometry,mat,x,y,z,r]) => {
    const mesh = new THREE.InstancedMesh(geometry,mat,bases.length);
    mesh.name='city-lamp-'+name;
    dummy.rotation.set(0,0,r);
    bases.forEach(([bx,bz],i)=>{
      dummy.position.set(bx+x,y,bz+z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  });
  return batches;
}
