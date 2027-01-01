// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';


// =========================================================================
// 6. WILDLIFE HERDS + VILLAGES & CROWDS
// =========================================================================
class EcosystemManager {
  constructor({ scene, terrainGroup, originLat, originLon, heightAt = () => null }) {
    this.heightAt = heightAt;
    this.scene = scene;
    this.terrainGroup = terrainGroup;
    this.originLat = originLat;
    this.originLon = originLon;
    this.animals = [];
    this.villagers = [];
    this.buildings = [];
    this.roads = [];
    this.dynamicGroup = new THREE.Group();
    this.scene.add(this.dynamicGroup);
    this._ray = new THREE.Raycaster();
    this._down = new THREE.Vector3(0, -1, 0);
    this._dummy = new THREE.Object3D();
    this.animalMeshes = [];
    this.villagerMesh = null;
    // [BUILD-COMPLETED: survey provenance, surfaced in the mission panel
    //  so a fallen-back local survey is visible instead of a spinner.]
    this.surveySource = 'local data — live survey pending';
  }

  latLonToENU(lat, lon) {
    const mLat = 111132.92;
    const mLon = 111412.84 * Math.cos(THREE.MathUtils.degToRad(this.originLat));
    return new THREE.Vector3((lon - this.originLon) * mLon, 0, -(lat - this.originLat) * mLat);
  }

  sampleY(x, z, fallback = 0) {
    const h = this.heightAt(x, z); if (h !== null) return h;
    this._ray.set(new THREE.Vector3(x, 4000, z), this._down);
    const hits = this._ray.intersectObject(this.terrainGroup, true);
    return hits.length ? hits[0].point.y : fallback;
  }

  // [BUILD-COMPLETED: render-first survey. Previously the built-in local
  //  sightings below were only reached AFTER the GBIF fetch settled, and
  //  fetch() has no timeout — a stalled GBIF request hung populateRegion()
  //  forever, and because boot awaited it, the whole page froze on
  //  "Loading regional survey..." over a never-rendered canvas. The
  //  survey is now split: populateLocal() builds synchronously from
  //  local data, and _fetchSurveySightings() fetches live data behind an
  //  explicit abort + race timeout so it can only ever swap fresher
  //  data in — never gate the scene on the network again.]
  _localSightings(lat, lon) {
    return [
      { species: 'Zebra', lat: lat + 0.0008, lon: lon + 0.0009 },
      { species: 'Elephant', lat: lat - 0.0011, lon: lon + 0.0012 },
      { species: 'Giraffe', lat: lat + 0.0013, lon: lon - 0.0010 },
      { species: 'Lion', lat: lat - 0.0009, lon: lon - 0.0014 }
    ];
  }

  _resetRegion(lat, lon) {
    this.originLat = lat;
    this.originLon = lon;
    this.dynamicGroup.clear();
    this.animals = [];
    this.villagers = [];
    this.buildings = [];
    this.roads = [];
    this.animalMeshes = [];
  }

  async _fetchSurveySightings(lat, lon) {
    // [REPAIR: GBIF API address restored — the paste carried a mangled
    //  "https://gbif.org{...}" fragment. This is the real occurrence API.]
    const url = `https://api.gbif.org/v1/occurrence/search?decimalLatitude=${lat - 0.25},${lat + 0.25}&decimalLongitude=${lon - 0.25},${lon + 0.25}&classKey=359&hasCoordinate=true&limit=16`;
    // [BUILD-COMPLETED: bounded fetch — AbortController at 6 s plus a
    //  hard race at 6.5 s, so this promise ALWAYS settles; any failure,
    //  stall or timeout resolves to null and the caller keeps local data.]
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await Promise.race([
        fetch(url, { signal: ctrl.signal }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('GBIF survey timeout')), 6500))
      ]);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data.results?.length) return null;
      return data.results.map((r) => ({
        species: r.species || r.genericName || 'Antelope',
        lat: r.decimalLatitude,
        lon: r.decimalLongitude
      }));
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // [BUILD-COMPLETED: synchronous local populate — herds, village and
  //  crowd exist from the first rendered frame; no network involved.]
  populateLocal(lat, lon) {
    this._resetRegion(lat, lon);
    this.surveySource = this.city ? 'city streets' : 'local data — live survey pending';
    this._buildHerds(this._localSightings(lat, lon));
    this._buildVillageAndCrowd();
  }

  async populateRegion(lat, lon) {
    // [2027-01-01: the local herd and village stay on screen while the live survey loads, instead of vanishing.]
    if (this.originLat !== lat || this.originLon !== lon || !this.villagerMesh) this.populateLocal(lat, lon);
    const live = this.city ? null : await this._fetchSurveySightings(lat, lon);
    if (this.originLat !== lat || this.originLon !== lon || this.city) return this.surveySource; // gone somewhere else meanwhile
    this.surveySource = live && live.length ? 'GBIF live survey' : 'local data — live survey unavailable';
    if (!live || !live.length) return this.surveySource;
    const sightings = live;
    this.dynamicGroup.clear(); this.animals = []; this.buildings = []; this.roads = []; this.villagers = []; this.animalMeshes = [];
    this._buildHerds(sightings);
    this._buildVillageAndCrowd();
    return this.surveySource;
  }

  /** { points, roads } from city.js, or null for open country. Takes effect at the next populate. */
  setCity(city) { this.city = city && city.points.length > 1 ? city : null; }

  _buildHerds(sightings) {
    if (this.city) return;
    const styles = [
      { name: 'zebra', color: 0xe2e2e2, scale: [0.6, 1.15, 1.75], speed: 5.8 },
      { name: 'elephant', color: 0x73706b, scale: [1.45, 2.5, 3.4], speed: 3.4 },
      { name: 'giraffe', color: 0xd99b43, scale: [0.85, 4.0, 1.7], speed: 4.6 },
      { name: 'lion', color: 0xc89648, scale: [0.65, 0.85, 1.65], speed: 5.2 }
    ];
    styles.forEach((st, idx) => {
      const count = 10;
      const geom = new THREE.BoxGeometry(...st.scale);
      geom.translate(0, st.scale[1] * 0.5, 0);
      const mesh = new THREE.InstancedMesh(
        geom,
        new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.85 }),
        count
      );
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      const s = sightings[idx % sightings.length];
      const anchor = this.latLonToENU(s.lat, s.lon);
      if (anchor.length() > 280 || anchor.length() < 20) {
        const ang = (idx / styles.length) * Math.PI * 2;
        anchor.set(Math.cos(ang) * 75, 0, Math.sin(ang) * 75);
      }
      for (let i = 0; i < count; i++) {
        const pos = anchor.clone().add(new THREE.Vector3((Math.random() - 0.5) * 32, 0, (Math.random() - 0.5) * 32));
        pos.y = this.sampleY(pos.x, pos.z);
        this.animals.push({
          mesh,
          index: i,
          style: st,
          position: pos,
          velocity: new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(),
          phase: Math.random() * 6.28
        });
      }
      this.animalMeshes.push(mesh);
      this.dynamicGroup.add(mesh);
    });
  }

  _buildVillageAndCrowd() {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xc9a679, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.75 });
    const waypoints = [];
    // [2027-01-01: in a real city (setCity) the crowd walks its real streets; no huts, dirt road or herds downtown.]
    if (this.city) {
      waypoints.push(...this.city.points.map((p) => p.clone()));
      this.roads = this.city.roads;
    } else for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rad = 24 + (i % 3) * 11;
      const bx = 65 + Math.cos(ang) * rad;
      const bz = -55 + Math.sin(ang) * rad;
      const by = this.sampleY(bx, bz);
      const hut = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 2.5, 12), wallMat);
      hut.position.set(bx, by + 1.25, bz);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.7, 12), roofMat);
      roof.position.set(bx, by + 3.25, bz);
      this.dynamicGroup.add(hut, roof);
      this.buildings.push(new THREE.Vector3(bx, by, bz));
      waypoints.push(new THREE.Vector3(bx + 3.5, by, bz));
    }
    if (!this.city) {
    const roadPts = [
      new THREE.Vector3(-40, 0, 40),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(35, 0, -28),
      new THREE.Vector3(65, 0, -55)
    ].map((p) => { p.y = this.sampleY(p.x, p.z) + 0.08; return p; });
    this.roads.push(roadPts);
    const curve = new THREE.CatmullRomCurve3(roadPts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 2.4, 4, false),
      new THREE.MeshStandardMaterial({ color: 0x8c6d46, roughness: 0.95 })
    );
    tube.scale.y = 0.05;
    this.dynamicGroup.add(tube);
    }
    this.villagerMesh = null;
    if (waypoints.length < 2) return;
    const count = 36;
    const bodyGeom = new THREE.CapsuleGeometry(0.25, 1.1, 4, 8);
    bodyGeom.translate(0, 0.8, 0);
    this.villagerMesh = new THREE.InstancedMesh(
      bodyGeom,
      new THREE.MeshStandardMaterial({ roughness: 0.75 }),
      count
    );
    this.villagerMesh.frustumCulled = false;
    const palette = [0xd94e34, 0x2b6cb0, 0xe6b85c, 0x2f855a, 0x805ad5, 0xf7fafc];
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const start = waypoints[i % waypoints.length].clone();
      const goal = waypoints[(i + 4) % waypoints.length].clone();
      this.villagers.push({
        position: start,
        goal,
        speed: 1.3 + Math.random() * 0.7,
        phase: Math.random() * 6.28,
        waypoints
      });
      col.setHex(palette[i % palette.length]);
      this.villagerMesh.setColorAt(i, col);
    }
    if (this.villagerMesh.instanceColor) this.villagerMesh.instanceColor.needsUpdate = true;
    this.dynamicGroup.add(this.villagerMesh);
  }

  update(dt, threatPos, isHost = true) {
    for (const a of this.animals) {
      if (isHost) {
        a.phase += dt * a.style.speed * 1.6;
        a.velocity.x += Math.sin(a.phase * 0.35) * 1.1 * dt;
        a.velocity.z += Math.cos(a.phase * 0.28) * 1.1 * dt;
        let spd = a.style.speed * 0.4;
        if (threatPos) {
          const away = new THREE.Vector3().subVectors(a.position, threatPos).setY(0);
          if (away.length() < 22 && away.length() > 0.01) {
            a.velocity.addScaledVector(away.normalize(), 12 * dt);
            spd = a.style.speed * 1.65;
          }
        }
        a.velocity.y = 0;
        if (a.velocity.lengthSq() > 1e-4) a.velocity.normalize();
        a.position.addScaledVector(a.velocity, spd * dt);
        a.position.y = this.sampleY(a.position.x, a.position.z, a.position.y);
      } else {
        a.phase += dt * 4.0;
      }
      const bob = Math.abs(Math.sin(a.phase)) * 0.12;
      this._dummy.position.set(a.position.x, a.position.y + bob, a.position.z);
      this._dummy.rotation.y = Math.atan2(a.velocity.x, a.velocity.z);
      this._dummy.updateMatrix();
      a.mesh.setMatrixAt(a.index, this._dummy.matrix);
    }
    for (const m of this.animalMeshes) m.instanceMatrix.needsUpdate = true;
    if (this.villagerMesh) {
      for (let i = 0; i < this.villagers.length; i++) {
        const v = this.villagers[i];
        v.phase += dt * v.speed * 4.5;
        const toGoal = new THREE.Vector3().subVectors(v.goal, v.position).setY(0);
        if (toGoal.length() < 1.8) {
          v.goal.copy(v.waypoints[Math.floor(Math.random() * v.waypoints.length)]);
        } else {
          toGoal.normalize();
          v.position.addScaledVector(toGoal, v.speed * dt);
        }
        v.position.y = this.sampleY(v.position.x, v.position.z, v.position.y);
        this._dummy.position.set(v.position.x, v.position.y + Math.abs(Math.sin(v.phase)) * 0.05, v.position.z);
        this._dummy.rotation.y = Math.atan2(toGoal.x, toGoal.z);
        this._dummy.updateMatrix();
        this.villagerMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.villagerMesh.instanceMatrix.needsUpdate = true;
    }
  }
}

export { EcosystemManager };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: ecosystem.js');
