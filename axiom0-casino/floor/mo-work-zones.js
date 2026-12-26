// MoDOT WZDx 4.1, CC0. Historical schedule starts only. See docs/civic-map/sources/civic-reference-v50.json.
export const kcStarts = [
  ["533982", -94.5447117183604, 39.0945854819476],
  ["533983", -94.5445699323674, 39.0968635320843],
  ["529766", -94.536257657564, 39.0747546690853],
  ["538514", -94.5890387744457, 39.2464653867402],
  ["536929", -94.5100581386397, 39.0684512754321],
  ["536930", -94.5668215247058, 39.0961483849389],
];
export const i70Starts = [
  ["524444", 127.8921, "eastbound"],
  ["524445", 148.59012, "westbound"],
  ["542487", 203.72016, "westbound"],
  ["544633", 193.64424, "eastbound"],
  ["544887", 203.47954, "eastbound"],
  ["549971", 127.86058, "westbound"],
  ["549972", 115.06222, "eastbound"],
  ["546780", 113.85266, "westbound"],
  ["546516", 193.78844, "westbound"],
  ["546781", 100.65158, "eastbound"],
  ["557755", 200.25878, "westbound"],
  ["544231", 198.78017, "westbound"],
  ["540215", 208.25698, "westbound"],
  ["540752", 211.92706, "westbound"],
  ["540753", 208.25755, "eastbound"],
  ["536929", 7.12963, "westbound"],
  ["536930", 2.83351, "eastbound"],
  ["550344", 197.86074, "eastbound"],
  ["544632", 200.16798, "eastbound"],
  ["542485", 191.65594, "eastbound"],
  ["543009", 84.41001, "eastbound"],
  ["543010", 86.94148, "westbound"],
];

// Markers have no collision, routing, resident or audio hooks. KC uses loaded
// terrain only. The compressed interstate uses its own shoulder transform.
export function workZoneLayer(THREE, scene, {geo, ground, shoulder}) {
  const control = document.createElement('button');
  control.type = 'button';
  control.className = shoulder ? 'i70-btn' : '';
  control.textContent = 'MoDOT work zones · Dec 26, 2026 archive · approximate starts only';
  control.setAttribute('aria-pressed', 'false');
  control.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  let markers;
  function create() {
    const orange = new THREE.MeshBasicMaterial({color:0xff7300});
    const white = new THREE.MeshBasicMaterial({color:0xffffff});
    const body = new THREE.CylinderGeometry(.32, .55, 1.6, 8);
    const band = new THREE.CylinderGeometry(.45, .48, .25, 8);
    return (shoulder ? i70Starts : kcStarts).map(([id,a,b]) => {
      const marker = new THREE.Group();
      marker.name = 'MoDOT archive ' + id;
      const cone = new THREE.Mesh(body, orange), stripe = new THREE.Mesh(band, white);
      cone.position.y = .8;
      stripe.position.y = .75;
      marker.add(cone, stripe);
      const dir = b === 'eastbound' ? 1 : -1;
      const point = shoulder ? shoulder(a, dir) : geo.toMeters(b,a);
      marker.position.set(point.x,0,point.z);
      marker.visible = false;
      scene.add(marker);
      return {marker,dir,mile:a};
    });
  }
  let enabled = false;
  control.addEventListener('click', () => {
    markers ??= create();
    enabled = !enabled;
    control.setAttribute('aria-pressed',String(enabled));
    control.textContent = 'MoDOT work zones · Dec 26, 2026 archive · approximate starts ' + (enabled ? 'on' : 'off');
    if (!enabled) for (const {marker} of markers) marker.visible = false;
  });
  function update(view) {
    if (!enabled) return;
    for (const {marker,dir,mile} of markers) {
      if (shoulder) {
        const ahead = (mile - view.mile) * dir;
        marker.visible = view.dir === dir && ahead >= -.15 && ahead <= 4;
      } else {
        const {x,z} = marker.position;
        const y = !view.hide && Math.hypot(view.x-x,view.z-z) < 600 ? ground(x,z) : null;
        marker.visible = Number.isFinite(y);
        if (marker.visible) marker.position.y = y;
      }
    }
  }
  return {control,update};
}
