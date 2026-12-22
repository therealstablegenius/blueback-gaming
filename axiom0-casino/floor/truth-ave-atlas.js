/**
 * BLUEBACK 3D ENGINE // KCMO STREET ATLAS & GEOSPATIAL WORLD ENGINE v3.0
 * True metric geodesic projection (WGS84 -> local tangent plane, 1 unit = 1 m)
 * anchored at the original game origin (39.1068° N, 94.5558° W).
 *  - Real KC arterials: Independence Ave, The Paseo, Prospect Ave, Truman Rd,
 *    E 18th St (18th & Vine), Cliff Drive — curbs, sidewalks, lane paint, streetlights
 *  - Bundled KC TIGER/Line streets and live OpenStreetMap buildings, with a deterministic
 *    brick/limestone East Side block generator when offline
 *  - Landmarks: Home safe house, Cliff Drive bluff, Paseo fountain, 18th & Vine
 *    marquee, Prospect storefronts + shuttered bodega, Prospect & Truman relay spire
 *  - Truth Ave: the quantum fold between Prospect and The Paseo (opens at Task 8)
 *  - Live Kansas City weather (Open-Meteo): rain lowers asphalt friction 11.5 → 7.8
 * Everything solid registers an AABB {minX,maxX,minZ,maxZ,maxY} for the player core.
 */
import * as THREE from './three.module.js';
import { makeGeodesic } from './truth-ave-core.js';
import { CITY } from './truth-ave-city.js';

// Surface ways only. Coordinates are [longitude, latitude], in source order.
// © OpenStreetMap contributors, ODbL 1.0, BBBike London 2026-12-19.
// https://www.openstreetmap.org/copyright • IDs link to /way/{id}.
// These local streets supply no traffic lanes or implied turn permissions.
const londonWays = [
  [4256797,"WHITEHALL PLACE",[[-0.1267073,51.5056213],[-0.1266372,51.5056415],[-0.1265849,51.505656],[-0.1258807,51.5058521]]],
  [145344750,"WHITEHALL COURT",[[-0.1243271,51.506257],[-0.1242934,51.506201],[-0.1242942,51.5061678],[-0.1244532,51.5057737],[-0.1245387,51.5055651],[-0.1247072,51.505154]]],
  [145344751,"WHITEHALL PLACE",[[-0.1236176,51.5064451],[-0.1235166,51.5064727],[-0.1234518,51.5065156],[-0.1233986,51.5066038],[-0.1233955,51.5066106],[-0.1233891,51.5066246],[-0.1233767,51.506652]]],
  [145344753,"WHITEHALL COURT",[[-0.1247072,51.505154],[-0.1247409,51.5050965],[-0.1247842,51.5050232],[-0.1248356,51.5049348]]],
  [230502391,"WHITEHALL PLACE",[[-0.1254971,51.5059575],[-0.1243271,51.506257],[-0.1236408,51.5064389],[-0.1236176,51.5064451]]],
  [332620705,"WHITEHALL PLACE",[[-0.1258807,51.5058521],[-0.1254971,51.5059575]]],
  [437201225,"DUNCANNON STREET",[[-0.1271796,51.5085736],[-0.1270214,51.5085703],[-0.1269206,51.5085713],[-0.1267589,51.5085899],[-0.1263032,51.5085928],[-0.1262276,51.5085981]]],
  [497441317,"DUNCANNON STREET",[[-0.1262276,51.5085981],[-0.1260618,51.5086094],[-0.1259487,51.5086118],[-0.1256001,51.5086138],[-0.1255508,51.5086193],[-0.1254902,51.5086259]]],
  [1263687028,"WHITEHALL PLACE",[[-0.1268388,51.5055901],[-0.1267073,51.5056213]]],
  // v4 surface approaches, within the existing London coverage box.
  [24492685,"ALASKA STREET",[[-0.1116809,51.5037396],[-0.1115833,51.5037858],[-0.1114768,51.5038206],[-0.1104782,51.5040908],[-0.1104116,51.5041019],[-0.1103733,51.5041115]]],
  [11850266,"ARCHIE STREET",[[-0.0797099,51.4995674],[-0.0794448,51.4995461],[-0.0792885,51.5001333]]],
  [1566457138,"ARCHIE STREET",[[-0.0792885,51.5001333],[-0.0792882,51.500149],[-0.0792892,51.5001639],[-0.0792901,51.5001776],[-0.0792904,51.5001956],[-0.0792907,51.5002089]]],
  [95566824,"AYRES STREET",[[-0.0955356,51.5026816],[-0.0954323,51.5028235],[-0.0952715,51.5031718],[-0.0951488,51.5033995],[-0.0950236,51.5036437],[-0.0948701,51.503908],[-0.0948516,51.503927],[-0.0948064,51.5039734]]],
  [505422757,"AYRES STREET",[[-0.0957283,51.5024958],[-0.0956637,51.5025159],[-0.0956397,51.502536],[-0.0956165,51.5025554],[-0.0955741,51.5026195],[-0.0955356,51.5026816]]],
  [3978914,"BOSS STREET",[[-0.0766757,51.501929],[-0.0763933,51.502146],[-0.0762106,51.5025122]]],
  [1498577643,"BOSS STREET",[[-0.0767638,51.5018674],[-0.0767061,51.501907],[-0.0766757,51.501929]]],
  [23485810,"BURDETT STREET",[[-0.1100029,51.4988296],[-0.111132,51.4991259]]],
  [4253814,"CALEB STREET",[[-0.0956545,51.502389],[-0.0957262,51.5023696],[-0.095736,51.5023665],[-0.0957526,51.5023614],[-0.0957693,51.5023467],[-0.09604,51.5020352],[-0.0960426,51.5020165]]],
  [24396752,"COLE STREET",[[-0.0923439,51.499013],[-0.0930995,51.4995572],[-0.0931422,51.4995865],[-0.0935104,51.4998604],[-0.0935471,51.4998878]]],
  [1094378643,"COLE STREET",[[-0.0922473,51.4989434],[-0.0922956,51.4989782],[-0.0923439,51.499013]]],
  [4223961,"COLLEGE STREET",[[-0.0929813,51.5111504],[-0.0928744,51.5111303],[-0.0924431,51.511049],[-0.0922787,51.5110375],[-0.0922365,51.5110376],[-0.0919893,51.5110425],[-0.0918576,51.5110394],[-0.0917792,51.5110293],[-0.0917168,51.5110153],[-0.0916624,51.5109979],[-0.0911627,51.5108419],[-0.0910949,51.5108207]]],
  [5070175,"COXSON WAY",[[-0.0761309,51.5003313],[-0.0756387,51.5006833],[-0.0755651,51.5007515],[-0.0755589,51.5007887]]],
  [1556748504,"COXSON WAY",[[-0.0762043,51.5002751],[-0.076149,51.5003171],[-0.0761309,51.5003313]]],
  [4253987,"CROSSWALL",[[-0.0773376,51.5115442],[-0.0772861,51.5115496],[-0.0760895,51.5115898],[-0.0758726,51.5116058],[-0.0758429,51.5116073]]],
  [99960631,"CROSSWALL",[[-0.0755395,51.5116224],[-0.0754729,51.5116257],[-0.0754064,51.511629],[-0.0753004,51.5116147]]],
  [1054554108,"CROSSWALL",[[-0.0758429,51.5116073],[-0.0757417,51.5116124]]],
  [1054554109,"CROSSWALL",[[-0.0757417,51.5116124],[-0.0755395,51.5116224]]],
  [4253621,"DOON STREET",[[-0.1117957,51.506324],[-0.111837,51.506311],[-0.1134324,51.5058108],[-0.113479,51.5057961]]],
  [60908944,"DORRIT STREET",[[-0.0951166,51.502398],[-0.0952315,51.5022582]]],
  [4276413,"ESSEX STREET",[[-0.1133561,51.5131246],[-0.1133046,51.5130986],[-0.1133006,51.5130959],[-0.1128241,51.5126298],[-0.1121946,51.511917]]],
  [4253650,"EXTON STREET",[[-0.1121194,51.5040862],[-0.1119987,51.5041084],[-0.111946,51.5041192],[-0.1116211,51.5041817],[-0.1111303,51.504274],[-0.1105534,51.5043811],[-0.1105221,51.5043869]]],
  [42785027,"FLAT IRON SQUARE",[[-0.0957038,51.5041774],[-0.0955886,51.5041748],[-0.0954689,51.504172],[-0.0953817,51.5041511],[-0.0952721,51.5041152]]],
  [3978955,"GARDNER'S LANE",[[-0.0964871,51.5105425],[-0.0964395,51.5106436],[-0.096378,51.5107807],[-0.0962746,51.5110106],[-0.09627,51.5110208],[-0.0962606,51.5110415]]],
  [4223948,"GREAT TRINITY LANE",[[-0.0938312,51.5119495],[-0.0938603,51.5119438],[-0.093881,51.5119397],[-0.0939789,51.5119468],[-0.094297,51.5120009],[-0.094399,51.5120156]]],
  [23486287,"GREENHAM CLOSE",[[-0.1108625,51.4998137],[-0.1111037,51.4994673]]],
  [675567695,"GREENHAM CLOSE",[[-0.1111037,51.4994673],[-0.1105634,51.4993213],[-0.1101879,51.4998566]]],
  [1566824857,"GREENHAM CLOSE",[[-0.1101879,51.4998566],[-0.1100925,51.4999918]]],
  [24884099,"HORSELYDOWN LANE",[[-0.0755753,51.5040613],[-0.0756912,51.5039774]]],
  [847840940,"HORSELYDOWN LANE",[[-0.0759965,51.5036626],[-0.0762038,51.5034629],[-0.0763796,51.5032951]]],
  [1336534732,"HORSELYDOWN LANE",[[-0.0763796,51.5032951],[-0.0766013,51.5030825],[-0.076849,51.5027185]]],
  [1336537002,"HORSELYDOWN LANE",[[-0.0756912,51.5039774],[-0.0759965,51.5036626]]],
  [60909019,"HULME PLACE",[[-0.0948657,51.500007],[-0.0949954,51.5001057],[-0.0950812,51.5001711]]],
  [4254043,"INDIA STREET",[[-0.0765925,51.5126147],[-0.0765543,51.5126164],[-0.0761601,51.5126397]]],
  [99960632,"INDIA STREET",[[-0.0761601,51.5126397],[-0.0760908,51.5126429],[-0.0756477,51.512683],[-0.0755849,51.5126879]]],
  [23486381,"JOHANNA STREET",[[-0.111931,51.5011953],[-0.1118854,51.5011722],[-0.1114534,51.5009534]]],
  [23486406,"LAUNCELOT STREET",[[-0.1125234,51.5009437],[-0.1125733,51.5009932],[-0.1127396,51.5011547],[-0.1128315,51.5012362],[-0.1128505,51.5012497]]],
  [4276414,"LITTLE ESSEX STREET",[[-0.1133323,51.5124383],[-0.1132894,51.5124546],[-0.112867,51.5126136],[-0.1128241,51.5126298]]],
  [4254125,"LLOYD'S AVENUE",[[-0.0786779,51.5126757],[-0.0786274,51.5126347],[-0.0783447,51.5124048],[-0.0783299,51.5123848],[-0.0783336,51.5122957],[-0.0783226,51.5122777],[-0.0782586,51.512221],[-0.0780613,51.5120511],[-0.0778014,51.5118737],[-0.0775001,51.5117498],[-0.0773942,51.5116895],[-0.0773762,51.5116792]]],
  [4551644,"MITRE STREET",[[-0.078916,51.5138941],[-0.0786948,51.5138208],[-0.0783966,51.5137171],[-0.0781248,51.513624]]],
  [244550579,"MITRE STREET",[[-0.0781248,51.513624],[-0.077962,51.5135617],[-0.0778668,51.5135224],[-0.0777328,51.5134614]]],
  [1054944830,"MITRE STREET",[[-0.0777328,51.5134614],[-0.0775929,51.5133983],[-0.077568,51.5133827],[-0.0775518,51.5133675]]],
  [1054944832,"MITRE STREET",[[-0.0790229,51.5139295],[-0.078916,51.5138941]]],
  [4259973,"MURPHY STREET",[[-0.1118329,51.4995007],[-0.1119257,51.49954],[-0.1119509,51.4995515],[-0.1120635,51.4996028],[-0.1124837,51.4997877]]],
  [4259974,"MURPHY STREET",[[-0.1124837,51.4997877],[-0.1124747,51.4998118],[-0.1122322,51.5000278],[-0.1118578,51.5003411],[-0.1117724,51.5004206],[-0.111752,51.5004408]]],
  [26248220,"NEBRASKA STREET",[[-0.0912462,51.5000859],[-0.0915431,51.5000096],[-0.0917706,51.4999512],[-0.0920701,51.4998802],[-0.092112,51.4998706],[-0.092209,51.4998465]]],
  [4223934,"PANCRAS LANE",[[-0.0914677,51.5131621],[-0.0915996,51.5131687],[-0.0917946,51.5131785],[-0.0923292,51.5132054],[-0.0923377,51.5132058]]],
  [1442723267,"PANCRAS LANE",[[-0.0923377,51.5132058],[-0.0924084,51.5131924]]],
  [4253928,"PEPYS STREET",[[-0.0792227,51.5106885],[-0.0791809,51.5106909],[-0.0789453,51.5107042],[-0.077757,51.5107754],[-0.0775938,51.5107955],[-0.0771161,51.510836],[-0.0770399,51.5108431]]],
  [25279590,"PERKINS SQUARE",[[-0.0937312,51.5061034],[-0.0937445,51.5062399],[-0.0939361,51.5062835],[-0.0942933,51.5063648]]],
  [11668479,"POPE STREET",[[-0.0782564,51.5000429],[-0.0782823,51.5000052],[-0.0783625,51.4998887],[-0.0785534,51.4994529],[-0.0785794,51.4993811],[-0.0781713,51.4993118],[-0.0778865,51.4992688],[-0.0776754,51.4992311],[-0.0775198,51.499206]]],
  [13868815,"POTTERS FIELDS",[[-0.0787322,51.5036441],[-0.0789481,51.5033697],[-0.0790236,51.503282],[-0.079057,51.503243],[-0.0790879,51.5032067]]],
  [971986185,"POTTERS FIELDS",[[-0.0786095,51.5038426],[-0.0787322,51.5036441]]],
  [60908755,"ROSE ALLEY",[[-0.0957617,51.5071455],[-0.0953612,51.507733]]],
  [4255489,"SANCTUARY STREET",[[-0.0960234,51.5003957],[-0.0957298,51.5006414],[-0.0955303,51.5008025],[-0.0954082,51.5008958],[-0.0952903,51.5009405],[-0.0952532,51.5009608],[-0.0951811,51.5010215],[-0.0951621,51.5010375],[-0.0951451,51.5010548],[-0.0951347,51.5010662],[-0.0949547,51.5012633],[-0.0949134,51.5013152],[-0.0948912,51.5013541],[-0.0948705,51.5013866],[-0.0948381,51.5014632],[-0.0948086,51.5015197],[-0.0947653,51.5016008],[-0.0947317,51.501662],[-0.094726,51.5016725],[-0.0946929,51.5017263]]],
  [4253647,"SECKER STREET",[[-0.1108451,51.5050019],[-0.1108797,51.5049916],[-0.1108998,51.5049874],[-0.1114111,51.5048523],[-0.1114628,51.5048386],[-0.111466,51.504816],[-0.1114524,51.504792],[-0.1114242,51.5047501],[-0.1111653,51.5043322],[-0.111153,51.5043125],[-0.1111489,51.5043056],[-0.1111303,51.504274]]],
  [539534595,"SILVESTER STREET",[[-0.0925783,51.5004192],[-0.0924827,51.5004469]]],
  [539534597,"SILVESTER STREET",[[-0.0924276,51.5004624],[-0.0920335,51.5005714],[-0.0917626,51.5006464]]],
  [539534603,"SILVESTER STREET",[[-0.0917626,51.5006464],[-0.091641,51.5006799]]],
  [25947776,"ST CLARE STREET",[[-0.0755516,51.5125853],[-0.0754823,51.5125908],[-0.0748536,51.5126409],[-0.0748333,51.512633],[-0.0747893,51.512443],[-0.0747765,51.5124355],[-0.0746893,51.512443]]],
  [25279726,"THRALE STREET",[[-0.0938386,51.5047622],[-0.0938322,51.5048382],[-0.0938256,51.5049174],[-0.0953955,51.5052867],[-0.0955131,51.5052955]]],
  [188224444,"THREE OAK LANE",[[-0.0757469,51.5012837],[-0.0756989,51.5013206],[-0.07568,51.5013349],[-0.0756524,51.5013577],[-0.0755512,51.5014409],[-0.0754695,51.5015272],[-0.0750992,51.5020152]]],
  [4255647,"VINE YARD",[[-0.0948705,51.5013866],[-0.0948235,51.5013768],[-0.0947825,51.5013683],[-0.0945797,51.5012945],[-0.0945425,51.50126],[-0.0945178,51.5012293],[-0.0944801,51.5012184],[-0.0942863,51.5011458],[-0.0943759,51.5010259]]],
  [75592615,"WELLER STREET",[[-0.0961482,51.5020279],[-0.0961539,51.5020138],[-0.096437,51.5016562],[-0.0965951,51.5014436],[-0.0966134,51.5014153]]],
];
const londonWayIds = new Set(londonWays.map(([id]) => id));

export const KCMO_ORIGIN = { lat: CITY.anchor.lat, lon: CITY.anchor.lon, elevationM: CITY.anchor.alt };

// City profile (truth-ave-city.js): Kansas City by default, St. Louis on st-louis.html. Real-world mission
// waypoints (WGS84) and arterials come from the profile; the KC values are the ones this file always had.
export const KCMO_LANDMARKS = CITY.landmarks;
export const ARTERIALS = CITY.arterials;
const TRUTH = CITY.truth;
export const RAIL = CITY.rail; // KC: freight line under the Cliff Drive bluffs
// Curbside cars you can steal near the mission route: [x, z, yaw] in local metres.
export const PARKED_SPOTS = CITY.parked;
export const OVERPASS_HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

/** Merges many small geometries into one mesh per material (few draw calls on a Pi 5). */
class MergeBuilder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; }
  add(geo, matrix, worldUV = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    this.pos.push(g.attributes.position.array); this.nor.push(g.attributes.normal.array);
    if (worldUV) { // world-space texture coords: asphalt tiles evenly on a 1 km road and a 20 m street alike
      const p = g.attributes.position.array, uv = new Float32Array(g.attributes.position.count * 2);
      for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { uv[j] = p[i] / worldUV; uv[j + 1] = p[i + 2] / worldUV; }
      this.uv.push(uv);
    } else this.uv.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
    g.dispose();
  }
  build(material) {
    if (!this.pos.length) return null;
    const cat = (parts) => { const n = parts.reduce((a, p) => a + p.length, 0), out = new Float32Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(cat(this.pos), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(cat(this.nor), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(cat(this.uv), 2));
    geo.computeBoundingSphere();
    this.pos = []; this.nor = []; this.uv = [];
    return new THREE.Mesh(geo, material);
  }
}

/** World-space lit-window pattern for building facades (works on merged and instanced meshes). */
export const WINDOW_LIGHTS = { value: 1 }; // 1 at night, ~0.15 by day (set from the real sun)
function withWindows(mat, warm = 0xffc27a, density = 0.42) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWin = { value: new THREE.Color(warm) };
    sh.uniforms.uDensity = { value: density };
    sh.uniforms.uNight = WINDOW_LIGHTS;
    sh.vertexShader = 'varying vec3 vWPos; varying vec3 vWNor;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpw = vec4(transformed, 1.0); vec3 wn = objectNormal;
      #ifdef USE_INSTANCING
        wpw = instanceMatrix * wpw; wn = mat3(instanceMatrix) * wn;
      #endif
      vWPos = (modelMatrix * wpw).xyz; vWNor = normalize(mat3(modelMatrix) * wn);`);
    sh.fragmentShader = 'uniform vec3 uWin; uniform float uDensity; uniform float uNight; varying vec3 vWPos; varying vec3 vWNor;\nfloat bbHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat bbNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bbHash(i), bbHash(i + vec2(1, 0)), f.x), mix(bbHash(i + vec2(0, 1)), bbHash(i + vec2(1, 1)), f.x), f.y); }\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
      float bbPane = 0., bbLit = 0., bbSeed = 0.;
      if (abs(vWNor.y) < 0.5 && vWPos.y > 1.2) {
        vec2 t = normalize(vec2(-vWNor.z, vWNor.x));
        float u = dot(vWPos.xz, t), v = vWPos.y;
        vec2 cell = floor(vec2(u / 3.2, v / 3.8)); vec2 f = fract(vec2(u / 3.2, v / 3.8));
        bbPane = step(.28, f.x) * step(f.x, .72) * step(.34, f.y) * step(f.y, .74);
        bbLit = step(1. - uDensity, bbHash(cell + floor(vWPos.xz / 40.))); bbSeed = bbHash(cell * 1.7);
        // weathered precast concrete and brick: streaks run down from each sill
        float weather = .86 + .14 * bbNoise(vec2(u * .7, v * .7)) - .06 * bbNoise(vec2(u * 3., v * .15));
        diffuseColor.rgb *= mix(weather, .45, bbPane);
      }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, .06, bbPane); // tinted architectural glass`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += uWin * bbPane * bbLit * (.22 + .2 * bbSeed) * uNight;`);
  };
  mat.customProgramCacheKey = () => 'bb-windows2-' + warm + density;
  return mat;
}

export function labelSprite(text, color = '#f5b942', size = 64, scale = 1) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  ctx.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 40; c.width = w; c.height = size + 30;
  ctx.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(7,8,12,.72)'; ctx.fillRect(0, 0, w, c.height);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, c.height - 4);
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, 20, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: true }));
  sp.scale.set(w / 100 * scale, c.height / 100 * scale, 1);
  return sp;
}

export class KCMOStreetAtlasEngine {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.geo = makeGeodesic(CITY.anchor);
    this.worldGroup = new THREE.Group(); this.worldGroup.name = 'KCMO_REAL_GEOSPATIAL_GRID';
    scene.add(this.worldGroup);
    this.colliders = [];
    this.roadSegments = [];
    this.keepClear = [];          // circles {x,z,r} and rects {minX,maxX,minZ,maxZ} no building may cover
    this.streetLamps = [];        // positions of streetlight bulbs (for Howard's flicker)
    this.weatherState = { isRaining: false, surfaceFriction: 11.5, isDay: false, source: 'default' };
    this.osmStatus = 'pending';
    this.low = !!options.low;
    this.londonAssetPreview = !!options.londonAssetPreview;

    this.mats = {
      asphalt: new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.82, metalness: 0.12 }),
      laneMarking: new THREE.MeshBasicMaterial({ color: 0xf5b942 }),
      laneWhite: new THREE.MeshBasicMaterial({ color: 0xc9cdd4 }),
      sidewalk: new THREE.MeshStandardMaterial({ color: 0x3a3f4d, roughness: 0.88, metalness: 0.05 }),
      parkGrass: new THREE.MeshStandardMaterial({ color: 0x162b20, roughness: 0.92, metalness: 0.02 }),
      brickBuilding: withWindows(new THREE.MeshStandardMaterial({ color: 0x5b3328, roughness: 0.78, metalness: 0.1 })),
      limestoneBuilding: withWindows(new THREE.MeshStandardMaterial({ color: 0x6b675d, roughness: 0.74, metalness: 0.12 }), 0xffe1a8, 0.35),
      glassTower: withWindows(new THREE.MeshStandardMaterial({ color: 0x1a2636, roughness: 0.18, metalness: 0.85 }), 0x9fe8ff, 0.55),
      limestone: new THREE.MeshStandardMaterial({ color: 0x8a8476, roughness: 0.86, metalness: 0.03 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.45, metalness: 0.8 }),
      bulb: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      water: new THREE.MeshStandardMaterial({ color: 0x0f3a4a, roughness: 0.08, metalness: 0.4, emissive: 0x0a4a5a, emissiveIntensity: 0.6 }),
      truthAveShader: this._truthShader(),
    };
    this.truthAve = null;
  }

  latLonToMeters(lat, lon) { return this.geo.toMeters(lat, lon); }
  metersToLatLon(x, z) { return this.geo.toLatLon(x, z); }

  /**
   * Builds the city. onProgress(text). Returns { colliders, waypoints, roadSegments }.
   */
  async buildKansasCity(useLiveOSM = true, onProgress = () => {}) {
    this._waypoints = KCMO_LANDMARKS.map((lm) => ({ ...lm, worldPos: this.latLonToMeters(lm.lat, lm.lon), y: 0 }));
    for (const w of this._waypoints) this.keepClear.push({ x: w.worldPos.x, z: w.worldPos.z, r: 14 });
    const t1 = this.latLonToMeters(TRUTH.lat1, TRUTH.lon), t2 = this.latLonToMeters(TRUTH.lat2, TRUTH.lon);
    this.keepClear.push({ minX: t1.x - 12, maxX: t1.x + 12, minZ: Math.min(t1.z, t2.z) - 14, maxZ: Math.max(t1.z, t2.z) + 14 });
    this.keepClear.push({ minX: RAIL.x0, maxX: RAIL.x1, minZ: RAIL.z - 9, maxZ: RAIL.z + 9 });
    for (const [x, z] of PARKED_SPOTS) this.keepClear.push({ x, z, r: 6 });

    this._buildTerrainBase();
    onProgress('Paving Independence Ave, The Paseo, Prospect, Truman Rd, 18th St and Cliff Drive…');
    this._roadB = { road: new MergeBuilder(), center: new MergeBuilder(), walk: new MergeBuilder(), dash: new MergeBuilder() };
    if (this.kcMap) {
      for (const path of this.kcMap.paths) {
        let nextSign = 100;
        for (const r of path.segments) {
          if (r.duplicate) continue;
          this.addStreetSegment(r.streetName, r.x1, r.z1, r.x2, r.z2, path.width, path.arterial);
          if (!path.arterial) continue;
          const dx = r.x2 - r.x1, dz = r.z2 - r.z1, length = Math.hypot(dx, dz);
          while (nextSign < length) {
            const sign = labelSprite(r.streetName, '#9fe8ff', 48, 1.2);
            const offset = path.width / 2 + 2;
            sign.position.set(r.x1 + (dx * nextSign - dz * offset) / length, 6.5, r.z1 + (dz * nextSign + dx * offset) / length);
            this.worldGroup.add(sign);
            nextSign += 300;
          }
          nextSign -= length;
        }
      }
    } else this._buildCoreKCMOArterials();
    if (CITY.id === 'ldn') this._buildLondonStreets();
    this._buildLandmarks();
    this._buildTruthAveCorridor();
    for (const w of this._waypoints) this.keepClear.push({ x: w.worldPos.x, z: w.worldPos.z, r: 10 });

    if (useLiveOSM) {
      onProgress('Streaming real Kansas City buildings from OpenStreetMap…');
      try { await this._streamLiveOpenStreetMapData(); this.osmStatus = 'live'; }
      catch (err) {
        console.warn('[KCMOStreetAtlas] Live OSM unreachable, using the deterministic KC East Side block generator.', err);
        this.osmStatus = 'offline'; this._buildDeterministicKCMOBlocks();
      }
    } else { this.osmStatus = 'offline'; this._buildDeterministicKCMOBlocks(); }

    const add = (b, m, y) => { const mesh = b.build(m); if (mesh) { if (y) mesh.position.y = y; this.worldGroup.add(mesh); } };
    add(this._roadB.road, this.mats.asphalt); add(this._roadB.walk, this.mats.sidewalk);
    add(this._roadB.center, this.mats.laneMarking); add(this._roadB.dash, this.mats.laneWhite);
    this._buildStreetLamps();
    onProgress('City online.');
    return { colliders: this.colliders, waypoints: this._waypoints, roadSegments: this.roadSegments };
  }

  _clear(minX, maxX, minZ, maxZ) {
    for (const k of this.keepClear) {
      if (k.r !== undefined) {
        const cx = Math.max(minX, Math.min(k.x, maxX)), cz = Math.max(minZ, Math.min(k.z, maxZ));
        if (Math.hypot(cx - k.x, cz - k.z) < k.r) return false;
      } else if (maxX > k.minX && minX < k.maxX && maxZ > k.minZ && minZ < k.maxZ) return false;
    }
    return true;
  }
  _onRoad(minX, maxX, minZ, maxZ) {
    for (const r of this.roadSegments) {
      if (this.kcMap || r.localOSM) {
        // Separating axes of the building footprint and a buffered line.
        const pad = r.width / 2 + (r.arterial ? 3.6 : 1.5);
        if (Math.max(r.x1,r.x2)+pad < minX || Math.min(r.x1,r.x2)-pad > maxX ||
            Math.max(r.z1,r.z2)+pad < minZ || Math.min(r.z1,r.z2)-pad > maxZ) continue;
        const dx = r.x2-r.x1, dz = r.z2-r.z1;
        if (Math.abs((minX+maxX-2*r.x1)*dz - (minZ+maxZ-2*r.z1)*dx) <=
            (maxX-minX+2*pad)*Math.abs(dz) + (maxZ-minZ+2*pad)*Math.abs(dx)) return true;
        continue;
      }
      if (!r.arterial) continue;
      const half = r.width / 2 + 3.6;
      const rminX = Math.min(r.x1, r.x2) - (r.x1 === r.x2 ? half : 0), rmaxX = Math.max(r.x1, r.x2) + (r.x1 === r.x2 ? half : 0);
      const rminZ = Math.min(r.z1, r.z2) - (r.z1 === r.z2 ? half : 0), rmaxZ = Math.max(r.z1, r.z2) + (r.z1 === r.z2 ? half : 0);
      if (maxX > rminX && minX < rmaxX && maxZ > rminZ && minZ < rmaxZ) return true;
    }
    return false;
  }
  addCollider(c) { this.colliders.push(c); return c; }

  _buildTerrainBase() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 1, 1), this.mats.parkGrass);
    ground.rotation.x = -Math.PI / 2; ground.position.set(CITY.ground[0], 0, CITY.ground[1]);
    this.worldGroup.add(ground);
  }

  _buildLondonStreets() {
    const start = this.roadSegments.length, nodes = new Map();
    for (const [, name, points] of londonWays) {
      let prev;
      for (const [lon, lat] of points) {
        const p = this.latLonToMeters(lat, lon);
        const key = lon + ',' + lat;
        if (!nodes.has(key)) nodes.set(key, { ...p, names: new Set() });
        nodes.get(key).names.add(name);
        if (prev) this.addStreetSegment(name, prev.x, prev.z, p.x, p.z, 9, false);
        prev = p;
      }
    }
    // Reserve the same road footprints for local and streamed buildings.
    this.londonStreetCount = this.roadSegments.length - start;
    // Only shared vertices of the local surface ways establish a junction.
    // Do not infer a crossing from intersecting screen-space lines or bridges.
    this.londonJunctions = [...nodes.values()].filter(n => n.names.size > 1);
    for (let i = start; i < this.roadSegments.length; i++) this.roadSegments[i].localOSM = true;
  }

  _buildCoreKCMOArterials() {
    for (const road of ARTERIALS) {
      const p1 = this.latLonToMeters(road.lat1, road.lon1), p2 = this.latLonToMeters(road.lat2, road.lon2);
      this.addStreetSegment(road.name, p1.x, p1.z, p2.x, p2.z, road.width, true);
      const mid = { x: (p1.x + p2.x) / 2, z: (p1.z + p2.z) / 2 };
      // Street name signs every ~300 m
      const len = Math.hypot(p2.x - p1.x, p2.z - p1.z), n = Math.floor(len / 300);
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1), x = p1.x + (p2.x - p1.x) * t, z = p1.z + (p2.z - p1.z) * t;
        const sign = labelSprite(road.name, '#9fe8ff', 48, 1.2); sign.position.set(x + (p1.x === p2.x ? road.width / 2 + 2 : 0), 6.5, z + (p1.z === p2.z ? road.width / 2 + 2 : 0));
        this.worldGroup.add(sign);
      }
      void mid;
    }
  }

  /** Asphalt roadbed, gold Axiom centreline, white lane dashes and curbed sidewalks. Merged at build time. */
  addStreetSegment(streetName, x1, z1, x2, z2, width = 14, arterial = false) {
    const dx = x2 - x1, dz = z2 - z1, length = Math.hypot(dx, dz);
    if (length < (this.kcMap ? 0.01 : 1)) return;
    const midX = (x1 + x2) / 2, midZ = (z1 + z2) / 2, angle = Math.atan2(dx, dz);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const place = (b, geo, ox, oy, oz, rx = 0, worldUV = 0) => {
      e.set(rx, angle, 0, 'YXZ'); q.setFromEuler(e);
      const off = new THREE.Vector3(ox, 0, oz).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      m.compose(new THREE.Vector3(midX + off.x, oy, midZ + off.z), q, new THREE.Vector3(1, 1, 1));
      b.add(geo, m, worldUV);
    };
    const B = this._roadB;
    place(B.road, new THREE.PlaneGeometry(width, length + (this.kcMap ? 1 : 0)), 0, arterial ? 0.03 : 0.025, 0, -Math.PI / 2, 14);
    if (arterial) {
      place(B.center, new THREE.PlaneGeometry(0.28, length), 0, 0.045, 0, -Math.PI / 2);
      for (const lane of [-width / 4, width / 4]) {
        for (let s = -length / 2 + 3; s < length / 2 - 3; s += 12) place(B.dash, new THREE.PlaneGeometry(0.16, 3), lane, 0.042, s, -Math.PI / 2);
      }
      const walk = 3.2;
      for (const side of [-1, 1]) place(B.walk, new THREE.BoxGeometry(walk, 0.16, length), side * (width / 2 + walk / 2), 0.08, 0);
    }
    this.roadSegments.push({ streetName, x1, z1, x2, z2, width, arterial });
  }

  _buildStreetLamps() {
    const pts = [];
    for (const r of this.roadSegments) {
      if (!r.arterial) continue;
      const len = Math.hypot(r.x2 - r.x1, r.z2 - r.z1), n = Math.floor(len / (this.low ? 60 : 36));
      if (!n) continue;
      const px = -(r.z2 - r.z1) / len, pz = (r.x2 - r.x1) / len;
      for (let i = 0; i <= n; i++) {
        const t = i / n, side = i % 2 ? 1 : -1, off = r.width / 2 + 1.2;
        pts.push({ x: r.x1 + (r.x2 - r.x1) * t + px * off * side, z: r.z1 + (r.z2 - r.z1) * t + pz * off * side });
      }
    }
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 7, 6), this.mats.metal, pts.length);
    const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 10, 8), this.mats.bulb, pts.length);
    const m = new THREE.Matrix4(), base = new THREE.Color(0xffc27a);
    pts.forEach((p, i) => {
      m.makeTranslation(p.x, 3.5, p.z); pole.setMatrixAt(i, m);
      m.makeTranslation(p.x, 7.1, p.z); bulb.setMatrixAt(i, m); bulb.setColorAt(i, base);
    });
    pole.instanceMatrix.needsUpdate = true; bulb.instanceMatrix.needsUpdate = true; bulb.instanceColor.needsUpdate = true;
    this.worldGroup.add(pole, bulb);
    this.streetLamps = pts; this.lampMesh = bulb; this._lampBase = base;

  }

  /** Streetlights flicker out as Howard approaches. */
  flickerLamps(hx, hz, active, t) {
    if (!this.lampMesh) return;
    const c = new THREE.Color(), off = new THREE.Color(0x120c18);
    let changed = false;
    for (let i = 0; i < this.streetLamps.length; i++) {
      const p = this.streetLamps[i];
      const d = active ? Math.hypot(p.x - hx, p.z - hz) : 999;
      const dark = d < 45 ? (1 - d / 45) : 0;
      const prev = p.dark || 0;
      if (dark === 0 && prev === 0) continue;
      const flick = dark > 0 && Math.sin(t * 37 + i * 13.1) > 1 - dark * 1.6 ? 1 : 0;
      c.copy(this._lampBase).lerp(off, Math.min(1, dark * 1.2 + flick * 0.5));
      this.lampMesh.setColorAt(i, c); p.dark = dark; changed = true;
    }
    if (changed) this.lampMesh.instanceColor.needsUpdate = true;
  }

  _box(x, y, z, w, h, d, mat, collide = true, tag = '') {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); mesh.position.set(x, y + h / 2, z);
    this.worldGroup.add(mesh);
    if (collide) this.addCollider({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY: y + h, tag });
    // Landmarks own their ground: no streamed or generated building may overlap them.
    this.keepClear.push({ minX: x - w / 2 - 2, maxX: x + w / 2 + 2, minZ: z - d / 2 - 2, maxZ: z + d / 2 + 2 });
    return mesh;
  }

  _buildLandmarks() {
    const W = this._waypoints, P = (i) => W[i - 1].worldPos;
    // 1. Home safe house — brick two-flat with a gold-trimmed door, north of the start point.
    {
      const h = P(1);
      this._box(h.x, 0, h.z - 13, 14, 7.6, 9, this.mats.brickBuilding, true, 'HOME');
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.2), new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.6, emissive: 0xf5b942, emissiveIntensity: 0.15 }));
      door.position.set(h.x, 1.2, h.z - 8.4); this.worldGroup.add(door); this.homeDoor = door;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 0.14), this.mats.laneMarking); frame.position.set(h.x, 1.4, h.z - 8.52); this.worldGroup.add(frame);
      const sign = labelSprite(CITY.labels.home, '#f5b942', 56, 1.1); sign.position.set(h.x, 9.4, h.z - 8); this.worldGroup.add(sign);
      if (this.kcMap) {
        // Architectural trim, recessed panes and porch light in three batched draws.
        const trim = new MergeBuilder(), panes = new MergeBuilder(), porch = new MergeBuilder();
        const box = (batch,x,y,z,w,height,depth) => batch.add(new THREE.BoxGeometry(w,height,depth),
          new THREE.Matrix4().makeTranslation(h.x+x,y,h.z+z));
        for (const x of [-5,-2.6,2.6,5]) for (const y of [1.9,5.4]) {
          box(trim,x,y,-8.43,1.7,2.15,0.18);
          box(panes,x,y,-8.32,1.46,1.91,0.08);
          box(trim,x,y,-8.24,0.08,2,0.1);
          box(trim,x,y,-8.24,1.52,0.08,0.1);
          box(trim,x,y-1.12,-8.33,1.9,0.14,0.46);
        }
        for (const x of [-1.7,1.7]) box(trim,x,1.6,-6.4,0.19,3.2,0.19);
        box(trim,0,3.22,-7.41,4.4,0.26,2.78);
        box(trim,0,7.6,-8.45,14.5,0.42,0.6);
        box(porch,0,2.98,-7.5,0.55,0.15,0.55);
        box(trim,0,0.045,-4.2,3.6,0.09,8.5);
        this.worldGroup.add(trim.build(this.mats.limestone),
          panes.build(new THREE.MeshBasicMaterial({color:0xffbd76})),
          porch.build(new THREE.MeshBasicMaterial({color:0xfff1ce})));
        const light = new THREE.PointLight(0xffbe7a, 25, 8);
        light.position.set(h.x,2.7,h.z-7.2); this.worldGroup.add(light);
      }
      this.homeDoorPos = { x: h.x, z: h.z - 7.4 };
    }
    // 3. Cliff Drive bluff: limestone terraces climbing north of the road to the signal-dish ledge.
    {
      const c = P(3), x = c.x, z0 = c.z - 9;
      for (let k = 0; k < 6; k++) {
        this._box(x, 0, z0 - 2 - k * 4, 18, k + 1, 4, this.mats.limestone, true, 'CLIFF_BLUFF');
      }
      this._box(x, 0, z0 - 30, 40, 13, 12, this.mats.limestone, true, 'CLIFF_BLUFF');
      this._box(x - 16, 0, z0 - 14, 12, 9, 20, this.mats.limestone, true, 'CLIFF_BLUFF');
      this._box(x + 16, 0, z0 - 14, 12, 9, 20, this.mats.limestone, true, 'CLIFF_BLUFF');
      W[2].worldPos = { x, z: z0 - 22 }; W[2].y = 6;
      this.keepClear.push({ minX: x - 24, maxX: x + 24, minZ: z0 - 44, maxZ: z0 + 2 });
      const dish = new THREE.Group();
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.38), this.mats.metal);
      bowl.rotation.x = Math.PI * 0.62; bowl.position.y = 2.2; dish.add(bowl);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.2, 8), this.mats.metal); mast.position.y = 1.1; dish.add(mast);
      dish.position.set(x + 2.6, 6, z0 - 22); this.worldGroup.add(dish); this.cliffDish = bowl;
    }
    // 4. The Paseo fountain: stone basin you can vault into.
    {
      const f = P(4);
      if (this.kcMap) { f.x += 23; f.z -= 21; this.keepClear.push({ ...f, r: 10 }); }
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 0.8, 40, 1, true), this.mats.limestone); rim.position.set(f.x, 0.4, f.z); this.worldGroup.add(rim);
      const water = new THREE.Mesh(new THREE.CircleGeometry(5.9, 40), this.mats.water); water.rotation.x = -Math.PI / 2; water.position.set(f.x, 0.55, f.z); this.worldGroup.add(water);
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 1.4, 24), this.mats.limestone); tier.position.set(f.x + 3, 0.7, f.z); this.worldGroup.add(tier);
      this.fountainWater = water; this.fountainParts = [rim, tier];
      // Low rim only: the basin floor is walkable at street level.
      for (const [dx, dz, w, d] of [[0, -6, 12.8, 0.8], [0, 6, 12.8, 0.8], [-6, 0, 0.8, 12.8], [6, 0, 0.8, 12.8]]) this.addCollider({ minX: f.x + dx - w / 2, maxX: f.x + dx + w / 2, minZ: f.z + dz - d / 2, maxZ: f.z + dz + d / 2, maxY: 0.8, tag: 'FOUNTAIN', noGrapple: true });
    }
    // 5. 18th & Vine marquee + jazz-district brick fronts.
    {
      const v = P(5);
      if (this.kcMap) { v.x += 12; v.z += 10; }
      const marquee = labelSprite(CITY.labels.marquee, '#ff7ad9', 72, 1.6); marquee.position.set(v.x + 30, 11, v.z - 14); this.worldGroup.add(marquee);
      for (const dx of this.kcMap ? [-100,-70] : [-100, -70, 30, 62]) this._box(v.x + dx, 0, v.z - 22, 26, 10 + (Math.abs(dx) % 7), 14, this.mats.brickBuilding, true, '18TH_VINE');
      for (const dx of this.kcMap ? [-100,-70] : [-100, -70, 30, 62]) this._box(v.x + dx, 0, v.z + 22, 26, 9 + (Math.abs(dx) % 5), 14, this.mats.brickBuilding, true, '18TH_VINE');
      const radio = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a1a10, emissive: 0xff7ad9, emissiveIntensity: 0.35, roughness: 0.5 }));
      radio.position.set(v.x + 1.6, 0.7, v.z); this.worldGroup.add(radio);
    }
    // 6. Prospect storefront row with a shuttered bodega; the dead-drop sits in the gap behind.
    {
      const p = P(6);
      if (this.kcMap) p.z += 6;
      const shutter = new THREE.MeshStandardMaterial({ color: 0x4a4e56, roughness: 0.55, metalness: 0.7 });
      // South of 18th St along the east curb of Prospect: bodega, the dead-drop alley, then the store row.
      this._box(p.x + 19, 0, p.z + 8, 12, 6, 8, shutter, true, 'BODEGA');
      for (const dz of [27, 43]) this._box(p.x + 19, 0, p.z + dz, 12, 7, 14, dz === 27 ? this.mats.brickBuilding : this.mats.limestoneBuilding, true, 'PROSPECT_STORE');
      this._box(p.x + 31, 0, p.z + 16, 8, 7, 20, this.mats.brickBuilding, true, 'PROSPECT_STORE');
      const sign = labelSprite(CITY.labels.bodega, '#ff3b5c', 48, 1); sign.position.set(p.x + 12.5, 5.2, p.z + 8); this.worldGroup.add(sign);
      W[5].worldPos = { x: p.x + 21, z: p.z + 16 };
    }
    // 7. Prospect & Truman relay spire.
    {
      const s = P(7);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.2, 46, 6), new THREE.MeshStandardMaterial({ color: 0x0d0f16, roughness: 0.3, metalness: 0.9, emissive: 0x581c87, emissiveIntensity: 0.4 }));
      spire.position.set(s.x + 16, 23, s.z - 16); this.worldGroup.add(spire); this.spire = spire;
      this.addCollider({ minX: s.x + 14, maxX: s.x + 18, minZ: s.z - 18, maxZ: s.z - 14, maxY: 46, tag: 'RELAY_SPIRE' });
      this.keepClear.push({ minX: s.x + 8, maxX: s.x + 24, minZ: s.z - 24, maxZ: s.z - 8 });
      const sign = labelSprite(CITY.labels.spire, '#d8b4fe', 56, 1.3); sign.position.set(s.x + 16, 49, s.z - 16); this.worldGroup.add(sign);
    }
  }

  _truthShader() {
    return new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uOpen: { value: 0 }, uCollapse: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float uTime; uniform float uOpen; varying vec2 vUv; varying vec3 vW;
        float sdBox(vec2 p, vec2 b){ vec2 d = abs(p)-b; return length(max(d,0.)) + min(max(d.x,d.y),0.); }
        void main(){
          // folding geometric lattice, SDF-evaluated per fragment
          vec2 p = vec2(vW.z * .12, vW.y * .35 + vW.x * .05);
          float t = uTime * .6, acc = 0.;
          for (int i = 0; i < 4; i++) {
            p = abs(fract(p + vec2(t * .07, -t * .05)) - .5) * 1.6;
            acc += .02 / (abs(sdBox(p, vec2(.18 + .05 * sin(t + float(i)), .12))) + .02);
          }
          vec3 c = mix(vec3(.85, .7, 1.), vec3(1.), .3) * acc * .35 + vec3(.55, .3, .9) * .25;
          gl_FragColor = vec4(c, clamp(acc * .25 + .25, 0., .92) * uOpen);
        }`,
    });
  }

  /** Truth Ave: the fold from Task 8 (south mouth) to the north mouth, toward Home. Hidden until opened. */
  _buildTruthAveCorridor() {
    const a = this.latLonToMeters(TRUTH.lat1, TRUTH.lon), b = this.latLonToMeters(TRUTH.lat2, TRUTH.lon);
    const length = Math.abs(b.z - a.z), midZ = (a.z + b.z) / 2, x = a.x;
    const g = new THREE.Group(); g.visible = false;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(TRUTH.width, length), this.mats.truthAveShader); floor.rotation.x = -Math.PI / 2; floor.position.set(x, 0.06, midZ); g.add(floor);
    for (const off of [-5.2, 5.2]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8, length), this.mats.truthAveShader); wall.position.set(x + off, 4, midZ); g.add(wall);
    }
    // The two storefronts the fold tears open between.
    const fronts = [];
    for (const off of [-11, 11]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 10), this.mats.brickBuilding); s.position.set(x + off, 4, a.z); this.worldGroup.add(s);
      fronts.push({ minX: x + off - 5, maxX: x + off + 5, minZ: a.z - 5, maxZ: a.z + 5, maxY: 8, tag: 'TRUTH_STOREFRONT' });
    }
    fronts.forEach((c) => this.addCollider(c));
    const arch = new THREE.Group();
    const archMat = new THREE.MeshBasicMaterial({ color: 0xd8b4fe });
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7, 0.8), archMat); l.position.set(x - 4.4, 3.5, a.z);
    const r = l.clone(); r.position.x = x + 4.4;
    const top = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.8, 0.8), archMat); top.position.set(x, 7, a.z);
    arch.add(l, r, top); g.add(arch);
    const exit = arch.clone(); exit.position.z = b.z - a.z; g.add(exit);
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
    const n9 = this._waypoints[8].worldPos; node.position.set(n9.x, 2.2, n9.z); g.add(node);
    // Collapse shockwave (moves north behind the runner).
    const wave = new THREE.Mesh(new THREE.PlaneGeometry(TRUTH.width + 1, 9), new THREE.MeshBasicMaterial({ color: 0xf3e8ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    wave.position.set(x, 4.5, a.z + 2); wave.visible = false; g.add(wave);
    this.worldGroup.add(g);
    this.truthAve = {
      group: g, node, wave, x, southZ: a.z, northZ: b.z, width: TRUTH.width, open: false,
      walls: [-5.2, 5.2].map((off) => ({ minX: x + off - 0.5, maxX: x + off + 0.5, minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z), maxY: 8, tag: 'TRUTH_AVE_WALL' })),
    };
  }

  openTruthAve() {
    const T = this.truthAve; if (!T || T.open) return [];
    T.open = true; T.group.visible = true;
    T.walls.forEach((c) => this.addCollider(c));
    return T.walls;
  }

  /** Live OpenStreetMap buildings and streets across the mission corridor. */
  async _streamLiveOpenStreetMapData() {
    const bbox = CITY.osmBbox;
    const roads = this.kcMap ? '' : 'way["highway"~"residential|secondary|tertiary|primary|unclassified"];';
    const query = `[out:json][timeout:20][bbox:${bbox}];(way["building"];${roads});out body;>;out skel qt;`;
    // Main Overpass server, then a public mirror, before the offline grid.
    let data, lastErr;
    for (const host of OVERPASS_HOSTS) {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
      try {
        const res = await fetch(host, { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
        if (!res.ok) throw new Error('Overpass HTTP ' + res.status);
        data = await res.json(); this.osmHost = new URL(host).host; break;
      } catch (e) { lastErr = e; } finally { clearTimeout(timer); }
    }
    if (!data) throw lastErr || new Error('Overpass unreachable');
    const nodes = new Map();
    for (const el of data.elements) if (el.type === 'node') nodes.set(el.id, el);
    const bricks = new MergeBuilder(), stone = new MergeBuilder(), glass = new MergeBuilder();
    let count = 0;
    const cap = this.low ? 1400 : 3200;
    for (const el of data.elements) {
      if (el.type !== 'way' || !el.nodes || el.nodes.length < 2) continue;
      const tags = el.tags || {};
      if (tags.highway) {
        if (this.kcMap || (this.londonStreetCount && londonWayIds.has(el.id)) || CITY.arterialOSM.test(tags.name || '')) continue; // arterials already paved
        for (let i = 0; i < el.nodes.length - 1; i++) {
          const n1 = nodes.get(el.nodes[i]), n2 = nodes.get(el.nodes[i + 1]);
          if (n1 && n2) { const p1 = this.latLonToMeters(n1.lat, n1.lon), p2 = this.latLonToMeters(n2.lat, n2.lon); this.addStreetSegment(tags.name || CITY.short + ' LOCAL STREET', p1.x, p1.z, p2.x, p2.z, 9); }
        }
      } else if (tags.building && count < cap) {
        const pts = el.nodes.map((id) => nodes.get(id)).filter(Boolean).map((n) => this.latLonToMeters(n.lat, n.lon));
        if (pts.length >= 3 && this._extrudeOSMBuilding(pts, tags, { bricks, stone, glass })) count++;
      }
    }
    if (count < 20) throw new Error('OSM returned too few buildings (' + count + ')');
    for (const [b, m] of [[bricks, this.mats.brickBuilding], [stone, this.mats.limestoneBuilding], [glass, this.mats.glassTower]]) { const mesh = b.build(m); if (mesh) this.worldGroup.add(mesh); }
    this.osmCount = count;
  }

  _extrudeOSMBuilding(pts, tags, builders) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
    if (maxX - minX < 2 || maxZ - minZ < 2 || maxX - minX > 300 || maxZ - minZ > 300) return false;
    if (!this._clear(minX, maxX, minZ, maxZ) || this._onRoad(minX, maxX, minZ, maxZ)) return false;
    const shape = new THREE.Shape();
    pts.forEach((p, i) => (i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z)));
    const levels = parseInt(tags['building:levels'], 10) || (tags.building === 'house' || tags.building === 'residential' ? 2 : 2 + Math.floor(Math.abs(minX + minZ) % 4));
    const height = parseFloat(tags.height) || Math.max(5.5, levels * 3.8);
    const geom = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geom.rotateX(-Math.PI / 2);
    (levels >= 6 ? builders.glass : levels % 2 === 0 ? builders.bricks : builders.stone).add(geom);
    geom.dispose();
    this.addCollider({ minX: minX - 0.35, maxX: maxX + 0.35, minZ: minZ - 0.35, maxZ: maxZ + 0.35, maxY: height, tag: tags.name || 'KCMO_STRUCTURE' });
    return true;
  }

  /** High-density deterministic KCMO brick and limestone blocks (offline fallback), instanced. */
  _buildDeterministicKCMOBlocks() {
    const [la0, lo0, la1, lo1] = CITY.offline, start = this.latLonToMeters(la0, lo0), end = this.latLonToMeters(la1, lo1);
    const sets = { brick: [], stone: [], glass: [] };
    for (let x = start.x; x <= end.x; x += 46) {
      for (let z = end.z; z <= start.z; z += 46) {
        const hash = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);
        const w = 20 + (hash % 10), d = 20 + ((hash * 7) % 10), h = 7 + ((hash * 13) % 22);
        const minX = x - w / 2, maxX = x + w / 2, minZ = z - d / 2, maxZ = z + d / 2;
        if (!this._clear(minX, maxX, minZ, maxZ) || this._onRoad(minX, maxX, minZ, maxZ)) continue;
        (h > 24 ? sets.glass : Math.floor(hash) % 2 === 0 ? sets.brick : sets.stone).push({ x, z, w, h, d });
        this.addCollider({ minX: minX - 0.4, maxX: maxX + 0.4, minZ: minZ - 0.4, maxZ: maxZ + 0.4, maxY: h, tag: 'KCMO_BLOCK' });
      }
    }
    const unit = new THREE.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0);
    const m = new THREE.Matrix4();
    for (const [key, mat] of [['brick', this.mats.brickBuilding], ['stone', this.mats.limestoneBuilding], ['glass', this.mats.glassTower]]) {
      const list = sets[key]; if (!list.length) continue;
      const im = new THREE.InstancedMesh(unit, mat, list.length);
      list.forEach((b, i) => { m.makeScale(b.w, b.h, b.d); m.setPosition(b.x, 0, b.z); im.setMatrixAt(i, m); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      this.worldGroup.add(im);
      // Visual-only metadata for the optional London environment kit.
      if (this.londonAssetPreview) (this.londonBlockBatches ||= []).push({ key, list, mesh: im });
    }
  }

  /**
   * Real businesses from OpenStreetMap (shops, restaurants, cafés, bars, banks, pharmacies,
   * museums, theatres, churches…) as storefront signs at their mapped spots. Names come only
   * from OSM data (© OpenStreetMap contributors); offline, no business is shown or invented.
   */
  async loadBusinesses(max = 240) {
    const bbox = CITY.osmBbox;
    const q = `[out:json][timeout:20][bbox:${bbox}];(nwr["name"]["shop"];nwr["name"]["amenity"~"restaurant|cafe|bar|pub|fast_food|bank|pharmacy|fuel|library|theatre|cinema|place_of_worship|community_centre|ice_cream|nightclub|clinic|post_office"];nwr["name"]["tourism"~"museum|gallery|attraction|hotel"];nwr["name"]["leisure"="park"];);out center tags;`;
    let data = null;
    for (const host of OVERPASS_HOSTS) {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
      try { const res = await fetch(host, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal }); if (res.ok) { data = await res.json(); break; } }
      catch { /* try the mirror */ } finally { clearTimeout(timer); }
    }
    if (!data) return 0;
    const colors = { shop: '#ffcf6e', food: '#ff9d5c', drink: '#ff7ad9', civic: '#9fe8ff', culture: '#d8b4fe', park: '#5ef29c' };
    const kind = (t) => t.shop ? 'shop' : /restaurant|cafe|fast_food|ice_cream/.test(t.amenity || '') ? 'food' : /bar|pub|nightclub/.test(t.amenity || '') ? 'drink' : t.tourism || /theatre|cinema/.test(t.amenity || '') ? 'culture' : t.leisure ? 'park' : 'civic';
    const seen = new Set(); this.businesses = [];
    for (const el of data.elements) {
      const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon, t = el.tags || {};
      if (lat == null || !t.name || seen.has(t.name + Math.round(lat * 1e4))) continue;
      seen.add(t.name + Math.round(lat * 1e4));
      const p = this.latLonToMeters(lat, lon);
      this.businesses.push({ name: String(t.name).slice(0, 40), kind: kind(t), x: p.x, z: p.z });
    }
    for (const place of this.businesses) place.routeDistance = this._routeDist(place);
    this.businesses.sort((a, b) => a.routeDistance - b.routeDistance);
    this.businesses = this.businesses.slice(0, max);
    for (const b of this.businesses) {
      const sign = labelSprite(b.name.toUpperCase(), colors[b.kind], 44, 0.95); sign.position.set(b.x, 4.6, b.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 6), this.mats.metal); post.position.set(b.x, 2.1, b.z);
      this.worldGroup.add(sign, post);
    }
    return this.businesses.length;
  }
  _routeDist(b) { let d = Infinity; for (const w of this._waypoints || []) d = Math.min(d, Math.hypot(b.x - w.worldPos.x, b.z - w.worldPos.z)); for (const r of this.roadSegments) if (r.arterial) { const dx = r.x2 - r.x1, dz = r.z2 - r.z1;
    const u = Math.max(0, Math.min(1, ((b.x-r.x1)*dx + (b.z-r.z1)*dz)/(dx*dx + dz*dz)));
    d = Math.min(d, Math.hypot(b.x-r.x1-u*dx, b.z-r.z1-u*dz)); } return d; }

  /** Nearest street (true point-to-segment distance) and live GPS for the HUD. */
  getPlayerLocationTelemetry(px, pz) {
    const gps = this.metersToLatLon(px, pz);
    if (this.kcMap) {
      const t = this.truthAve;
      const location = t?.open && Math.abs(px - t.x) < 6 && pz < t.southZ && pz > t.northZ
        ? { street: 'TRUTH AVE', cross: '' } : this.kcMap.locate(px, pz);
      return { ...location, lat: gps.lat.toFixed(6), lon: gps.lon.toFixed(6), friction: this.weatherState.surfaceFriction };
    }
    const deck = this.bridgeDecks?.find(d => px >= d.minX && px <= d.maxX && pz >= d.minZ && pz <= d.maxZ);
    if (deck) return { street: deck.name, lat: gps.lat.toFixed(6), lon: gps.lon.toFixed(6), friction: this.weatherState.surfaceFriction };
    let best = Infinity, street = 'EAST SIDE GRID', mappedSurface = false;
    for (const r of this.roadSegments) {
      const dx = r.x2 - r.x1, dz = r.z2 - r.z1, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - r.x1) * dx + (pz - r.z1) * dz) / L2));
      const distance = Math.hypot(px - (r.x1 + dx * t), pz - (r.z1 + dz * t));
      // An approximate arterial should not win over the center of a mapped street.
      const d = distance - (r.localOSM && distance < r.width / 2 ? r.width / 2 : r.arterial ? 4 : 0);
      if (d < best) { best = d; street = r.streetName; mappedSurface = !!r.localOSM && distance <= r.width / 2; }
    }
    if (this.truthAve?.open && Math.abs(px - this.truthAve.x) < 6 && pz < this.truthAve.southZ && pz > this.truthAve.northZ) { street = 'TRUTH AVE'; mappedSurface = false; }
    let cross = '', limit = 180;
    if (mappedSurface) for (const junction of this.londonJunctions || []) {
      if (!junction.names.has(street)) continue;
      const d = Math.hypot(px - junction.x, pz - junction.z);
      if (d >= limit) continue;
      limit = d;
      cross = [...junction.names].find(n => n !== street) + ' · ' + Math.round(d) + ' m';
    }
    return { street: best < 40 ? street : CITY.grid, cross, lat: gps.lat.toFixed(6), lon: gps.lon.toFixed(6), friction: this.weatherState.surfaceFriction };
  }

  /** Live Kansas City weather (Open-Meteo): rain → wet asphalt, day/night sky. */
  async syncLiveKCMOWeather() {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 6000);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${KCMO_ORIGIN.lat}&longitude=${KCMO_ORIGIN.lon}&current=precipitation,rain,wind_speed_10m,is_day`;
      const res = await fetch(url, { signal: ctl.signal });
      if (!res.ok) throw new Error('Open-Meteo HTTP ' + res.status);
      const cur = (await res.json()).current || {};
      this.weatherState.isRaining = (cur.rain > 0 || cur.precipitation > 0);
      this.weatherState.surfaceFriction = this.weatherState.isRaining ? 7.8 : 11.5;
      this.weatherState.isDay = cur.is_day === 1;
      this.weatherState.source = 'live';
    } catch { this.weatherState.source = 'offline'; }
    finally { clearTimeout(timer); }
    return this.weatherState;
  }
}
