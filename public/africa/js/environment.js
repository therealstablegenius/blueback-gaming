// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';
import { setFleetDaylight } from './fleet-models.js';


// =========================================================================
// 4. DAY/NIGHT SOLAR CYCLE, HEADLIGHTS & SEASONAL RAIN SYSTEM
// =========================================================================
class EnvironmentWeatherSystem {
  constructor({ scene, sunLight, hemiLight, jeep, plane }) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.jeep = jeep;
    this.plane = plane;
    this.timeOfDay = 16.5;
    this.autoAdvance = true;
    this.weather = 'CLEAR';
    // The shadow used to cover 10 m, less than the plane's wingspan. Now it covers the whole craft.
    Object.assign(sunLight.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
    sunLight.shadow.camera.updateProjectionMatrix();
    sunLight.shadow.normalBias = 0.03;
    this._initStarfield();
    this._initVehicleLights();
    this._initRain();
  }

  _initStarfield() {
    const count = 1200;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random());
      const r = 4500;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 14, transparent: true, opacity: 0 });
    this.stars = new THREE.Points(geom, this.starMat);
    this.scene.add(this.stars);
  }

  _initVehicleLights() {
    this.vehicleLights = [];
    [-0.65, 0.65].forEach((xOff) => {
      const spot = new THREE.SpotLight(0xfff2cc, 0, 90, Math.PI / 5, 0.45, 1.1);
      spot.position.set(xOff, 0.9, 2.25);
      const target = new THREE.Object3D();
      target.position.set(xOff, 0.2, 22);
      this.jeep.mesh.add(spot, target);
      spot.target = target;
      this.vehicleLights.push(spot);
    });
    const landing = new THREE.SpotLight(0xe6f4ff, 0, 140, Math.PI / 6, 0.4, 1.0);
    landing.position.set(0, 1.0, 3.2);
    const pTarget = new THREE.Object3D();
    pTarget.position.set(0, -1.5, 35);
    this.plane.mesh.add(landing, pTarget);
    landing.target = pTarget;
    this.vehicleLights.push(landing);
  }

  _initRain() {
    this.rainCount = 2400;
    const pos = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = Math.random() * 45;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainPoints = new THREE.Points(
      geom,
      new THREE.PointsMaterial({ color: 0xaaccff, size: 0.22, transparent: true, opacity: 0.65 })
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  setWeather(mode) {
    this.weather = mode;
    this.rainPoints.visible = mode === 'RAIN';
  }

  update(dt, playerPos) {
    if (this.autoAdvance) {
      this.timeOfDay = (this.timeOfDay + dt * 0.05) % 24;
    }
    const sunAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    this.sunLight.position.set(
      playerPos.x + Math.cos(sunAngle) * 260,
      Math.max(15, sunHeight * 260),
      playerPos.z + 90
    );
    this.sunLight.target.position.copy(playerPos);
    this.sunLight.target.updateMatrixWorld();
    const dayFactor = THREE.MathUtils.clamp(sunHeight * 2.2 + 0.35, 0, 1);
    const sunsetFactor = Math.exp(-Math.pow(sunHeight * 4.5, 2));
    const skyColor = new THREE.Color(0x090d16)
      .lerp(new THREE.Color(0x87b5d6), dayFactor)
      .lerp(new THREE.Color(0xd96b38), sunsetFactor * 0.65);
    if (this.weather === 'RAIN') skyColor.lerp(new THREE.Color(0x3a434e), 0.72);
    this.scene.background.copy(skyColor);
    this.scene.fog.color.copy(skyColor);
    this.scene.fog.density = this.weather === 'RAIN' ? 0.0032 : 0.00085;
    this.sunLight.intensity = dayFactor * (this.weather === 'RAIN' ? 0.6 : 2.2);
    this.sunLight.color.setHex(0xffe6b8).lerp(new THREE.Color(0xff7733), sunsetFactor);
    this.hemiLight.intensity = 0.22 + dayFactor * 0.75;
    const isNight = dayFactor < 0.28;
    setFleetDaylight(dayFactor, this.weather === 'RAIN');
    this.starMat.opacity = isNight && this.weather === 'CLEAR' ? (0.28 - dayFactor) * 3.2 : 0;
    this.stars.position.copy(playerPos);
    const lightIntensity = isNight ? 22 : 0;
    this.vehicleLights.forEach((l) => { l.intensity = lightIntensity; });
    if (this.weather === 'RAIN') {
      this.rainPoints.position.set(playerPos.x, 0, playerPos.z);
      const attr = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < this.rainCount; i++) {
        let y = attr.getY(i) - 34 * dt;
        if (y < 0) y = 45;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  }
}

export { EnvironmentWeatherSystem };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: environment.js');
