import * as T from '../casino-floor/three.module.js';

// Right-handed metres. Distances increase down the course along -Z.
export class CaveSectorGenerator {
  constructor(scene, {startZ = 45, segmentCount = 10, spacing = 55, reduced = false,
    reducedMotion = false, amplitude = 14, centerY = 9, rise = 3.5} = {}) {
    if (!Number.isInteger(segmentCount) || segmentCount < 1 || segmentCount > 128 ||
        ![startZ, spacing, amplitude, centerY, rise].every(Number.isFinite) || spacing < 1) {
      throw new RangeError('Invalid cave dimensions');
    }
    this.group = new T.Group();
    this.group.name = 'MetricCaveSector_18mRings';
    this.checkpoints = [];
    this.time = 0;
    this.reducedMotion = reducedMotion;
    const hoop = new T.TorusGeometry(9, .29, reduced ? 6 : 10, reduced ? 40 : 72);
    const accent = new T.TorusGeometry(9.46, .095, 5, 10, Math.PI * .29);
    const trim = new T.MeshBasicMaterial({color:0xffbc60});
    const lights = new T.MeshBasicMaterial({color:0x96fcff});
    for (let i = 0; i < segmentCount; i++) {
      const mat = new T.MeshStandardMaterial({color:0x38bdf8, emissive:0x0585b0, emissiveIntensity:2.3, roughness:.24});
      const mesh = new T.Mesh(hoop, mat);
      mesh.position.set(Math.sin(i * .65) * amplitude, centerY + Math.cos(i * .5) * rise, -startZ - i * spacing);
      mesh.name = 'Gate ' + (i + 1);
      for (let j = 0; j < 4; j++) {
        const tick = new T.Mesh(accent, j === 0 ? trim : lights);
        tick.rotation.z = j * Math.PI / 2;
        mesh.add(tick);
      }
      this.checkpoints.push({mesh, mat, position:mesh.position, cleared:false});
      this.group.add(mesh);
    }
    this.length = startZ + (segmentCount - 1) * spacing;
    this.buildRock(startZ, spacing, reduced);
    scene.add(this.group);
  }

  buildRock(start, spacing, reduced) {
    const facets = reduced ? 18 : 36;
    const slices = this.checkpoints.length * (reduced ? 6 : 12);
    const vertices = [], colors = [], indices = [];
    const rock = new T.Color();
    const stride = facets + 1;
    const end = this.length + spacing;
    // One connected, irregular basalt vault. The narrowest wall stays outside
    // the gates. Vary both radial relief and strata, sharing seam vertices.
    for (let i = 0; i <= slices; i++) {
      const depth = start - 20 + (end - start + 20) * i / slices;
      for (let j = 0; j <= facets; j++) {
        const angle = j * Math.PI / facets;
        const noise = Math.sin(i * 37.43 + j * 4.851) * Math.cos(j * 91.17 - i * 11.2);
        const x = Math.cos(angle) * (29 + noise * 4 + Math.sin(i * .4 + j));
        const y = Math.sin(angle) * (30 + noise * 5 + 2 * Math.sin(i * .57)) - 1;
        vertices.push(x, y, -depth + noise * 1.2);
        rock.setHex(Math.sin(y * 1.1 + depth * .1) > .3 ? 0x596171 : 0x394752);
        rock.multiplyScalar(.65 + .3 * noise + .25 * Math.sin(i * .31 + j * .7));
        colors.push(rock.r, rock.g, rock.b);
        if (i && j) {
          const a = i * stride + j;
          indices.push(a - stride - 1, a - stride, a, a - stride - 1, a, a - 1);
        }
      }
    }
    const shell = new T.BufferGeometry();
    shell.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    shell.setIndex(indices);
    shell.computeVertexNormals();
    const roof = new T.Mesh(shell, new T.MeshStandardMaterial({
      vertexColors:true, side:T.DoubleSide, roughness:.95, flatShading:true
    }));
    this.group.add(roof);
    const deck = new T.Mesh(new T.PlaneGeometry(80, end + 35),
      new T.MeshStandardMaterial({color:0x1d303c, roughness:.62, metalness:.18}));
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(0, -.025, (35 - end) / 2);
    deck.receiveShadow = true;
    this.group.add(deck);

    const marks = [], pylons = [];
    const shaft = new T.CylinderGeometry(2.4, 7.6, 29, 12, 1, true);
    const mist = new T.MeshBasicMaterial({color:0x99e9ff, transparent:true, opacity:.065, depthWrite:false, side:T.DoubleSide});
    for (let i = 0; i < this.checkpoints.length; i++) {
      const p = this.checkpoints[i].position, next = this.checkpoints[i+1]?.position || p;
      if (i % 3 === 1) {
        const beam = new T.Mesh(shaft, mist);
        beam.position.set(p.x - 6, 14, p.z - 18);
        beam.rotation.z = -.3;
        this.group.add(beam);
      }
      for (const side of [-1, 1]) {
        for (let k = 0; k < 8; k++) {
          const t = k / 8;
          marks.push([p.x + t * (next.x - p.x) + side * 5, 0, p.z - t * spacing, .13, .04, 1.9]);
          if (!(k % 2)) {
            const x = side * (21 + Math.sin(i * 1.5 + k)), z = p.z - t * spacing;
            pylons.push([x, 2.75, z, 1.2, 5.5, 1.2]);
            marks.push([x, 5.55, z, 1.22, .3, 1.22]);
          }
        }
      }
    }
    const dummy = new T.Object3D(), cube = new T.BoxGeometry();
    for (const [poses, material] of [[marks, new T.MeshBasicMaterial({color:0xffb957})],
        [pylons, new T.MeshStandardMaterial({color:0x324c5f, metalness:.36})]]) {
      const batch = new T.InstancedMesh(cube, material, poses.length);
      poses.forEach(([x,y,z,w,h,d], i) => {
        dummy.position.set(x,y,z);
        dummy.scale.set(w,h,d);
        dummy.updateMatrix();
        batch.setMatrixAt(i, dummy.matrix);
      });
      this.group.add(batch);
    }
  }

  static attachVehicleHeadlights(vehicle, {height = .05, nose = 2.2} = {}) {
    const rig = new T.Group();
    rig.name = 'Twin headlights';
    for (const x of [-.55,.55]) {
      const light = new T.SpotLight(0xffedbd, 460, 140, Math.PI / 5.5, .5, 1.4);
      light.position.set(x, height, -nose);
      light.target.position.set(x * 5, height - 3.8, -28);
      rig.add(light, light.target);
    }
    vehicle.add(rig);
    return {rig, setLightsOn(enabled) { rig.visible = Boolean(enabled); }};
  }

  update(dt = .016) {
    if (!this.reducedMotion) this.time += dt;
    this.checkpoints.forEach(({mesh, cleared}, i) => {
      if (!cleared) mesh.rotation.z = this.time * .6 + i * .4;
    });
  }

  setCleared(i, cleared = true) {
    const cp = this.checkpoints[i];
    cp.cleared = cleared;
    cp.mat.color.setHex(cleared ? 0x3bffa5 : 0x38bdf8);
    cp.mat.emissive.setHex(cleared ? 0x10a968 : 0x0585b0);
  }
}
