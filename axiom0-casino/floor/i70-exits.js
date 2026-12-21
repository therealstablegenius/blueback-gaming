/**
 * I-70 across Missouri, Kansas line (mile 0) to the Mississippi (mile 250.06). Exit numbers, mileposts and
 * destinations follow the MoDOT/Wikipedia exit list. STOPS are the towns you can pull off at.
 */
export const I70_LENGTH_MI = 250.06;

// [mile, exit, destination]
export const EXITS = [
  [0.85, '2B', 'Beardsley Rd'], [1.06, '2C', 'US 169 N · Broadway Blvd'], [1.30, '2D', 'Main · Delaware · Wyandotte'], [1.65, '2E', 'Route 9 N · Oak St'],
  [1.95, '2G', 'I-29 N · I-35 N · US 71 N'], [2.27, '2J', '11th St · 10th St'], [2.67, '2K', 'Harrison St · Troost Ave'], [2.94, '3A', 'US 71 S · The Paseo'],
  [3.39, '3B', 'Brooklyn Ave'], [3.64, '3C', 'Prospect Ave'], [4.14, '4A', 'Benton Blvd · Truman Rd'], [4.42, '4B', '18th St'], [4.88, '4C', '23rd St'],
  [5.45, '5A', '27th St · Jackson Ave'], [6.49, '6', 'Van Brunt Blvd'], [7.05, '7A', 'US 40 E · 31st St'], [7.68, '7B', 'Manchester Trfy'],
  [8.08, '8', 'I-435 · Truman Sports Complex'], [10.85, '10', 'Sterling Ave'], [11.10, '11', 'US 40 · Blue Ridge Blvd'], [12.60, '12', 'Noland Rd · Independence'],
  [14.09, '14', "Lee's Summit Rd"], [15.09, '15', 'I-470 S · Route 291'], [16.61, '17', 'Little Blue Pkwy'], [18.56, '18', 'Woods Chapel Rd'],
  [20.39, '20', 'Route 7 · Blue Springs'], [21.63, '21', 'Adams Dairy Pkwy'], [24.41, '24', 'US 40 · Grain Valley'], [28.17, '28', 'Routes F, H · Oak Grove'],
  [31.43, '31', 'Routes D, Z · Bates City'], [36.99, '37', 'Route 131 · Odessa'], [38.25, '38', 'Johnson Dr'], [41.17, '41', 'Routes M, O · Lexington'],
  [45.38, '45', 'Route H · Mayview'], [49.39, '49', 'Route 13 · Higginsville'], [52.84, '52', 'Route T · Aullville'], [58.57, '58', 'Route 23 · Concordia'],
  [62.57, '62', 'Routes VV, Y · Emma'], [66.89, '66', 'Route 127 · Sweet Springs'], [71.38, '71', 'Routes EE, K · Houstonia'], [74.61, '74', 'Route YY'],
  [78.17, '78', 'US 65 · Sedalia · Marshall'], [84.61, '84', 'Route J'], [89.92, '89', 'Routes K, M · Blackwater'], [98.00, '98', 'Routes 41, 135 · Arrow Rock'],
  [101.78, '101', 'US 40 · Route 5 · Boonville'], [103.55, '103', 'Route B · Boonville'], [106.38, '106', 'Route 87 · Boonville'], [111.46, '111', 'Routes 98, 179 · Overton'],
  [115.51, '115', 'Route BB · Rocheport'], [117.69, '117', 'Routes J, O · Huntsdale'], [121.18, '121', 'US 40 W · Fayette'], [124.40, '124', 'Stadium Blvd · Columbia'],
  [125.54, '125', 'West Blvd'], [126.55, '126', 'Providence Rd · Downtown Columbia'], [127.02, '127', 'Route 763 · Range Line Rd'], [128.89, '128A', 'US 63 · Jefferson City · Moberly'],
  [130.98, '131', 'St. Charles Rd'], [133.64, '133', 'Route Z · Centralia'], [137.73, '137', 'Routes DD, J · Millersburg'], [144.19, '144', 'Routes HH, M · Hatton'],
  [147.96, '148', 'US 54 · Kingdom City · Fulton'], [155.43, '155', 'Routes A, Z · Calwood'], [161.32, '161', 'Routes D, YY · Williamsburg'], [170.37, '170', 'Route 161 · Montgomery City'],
  [174.98, '175', 'Route 19 · New Florence · Hermann'], [179.80, '179', 'Route F · High Hill'], [183.78, '183', 'Routes E, NN · Jonesburg'], [188.45, '188', 'Routes A, B · Truxton'],
  [192.12, '192', 'W Warrenton Blvd'], [193.48, '193', 'Route 47 · Warrenton'], [198.96, '199', 'Route H · Wright City'], [200.00, '200', 'Routes F, J · Wright City'],
  [203.75, '203', 'Routes T, W · Foristell'], [206.59, '206', 'David Hoekel Pkwy'], [208.23, '208', 'Wentzville Pkwy'], [209.41, '209', 'Route Z · Church St'],
  [210.09, '210', 'US 61 · I-64 E · Wentzville'], [211.95, '212', 'Route A · Lake St. Louis'], [213.95, '214', 'Lake St. Louis Blvd'], [215.98, '216', "Bryan Rd · O'Fallon"],
  [217.76, '217', "Route K · O'Fallon"], [218.93, '219', 'T.R. Hughes Blvd'], [220.38, '220', 'Route 79'], [222.10, '222', 'Mid Rivers Mall Dr · St. Peters'],
  [223.37, '224', 'Route 370 E'], [225.13, '225', 'Cave Springs Rd'], [226.93, '227', 'Zumbehl Rd · St. Charles'], [228.28, '228', 'First Capitol Dr · St. Charles'],
  [229.38, '229', 'Fifth St · St. Charles'], [231.51, '231', 'Route 141 · Earth City'], [232.22, '232', 'I-270 · Chicago · Memphis'], [234.18, '234', 'St. Charles Rock Rd'],
  [235.10, '235', 'US 67 · Lindbergh Blvd'], [235.63, '235C', 'Cypress Rd · Lambert Airport'], [236.73, '236', 'Natural Bridge Rd'], [238.43, '238', 'I-170 · Clayton'],
  [239.78, '239', 'Hanley Rd'], [240.39, '240', 'Florissant Rd · University Blvd'], [241.69, '241', 'Lucas & Hunt Rd'], [242.77, '242', 'Jennings Station Rd'],
  [243.09, '243', 'Goodfellow Blvd'], [244.26, '244', 'Union Blvd · Kingshighway'], [245.64, '245', 'W Florissant Ave'], [247.22, '247', 'Grand Blvd'],
  [248.07, '248', 'Salisbury St · McKinley Bridge'], [249.27, '249A', 'I-44 W · I-55 S'], [249.34, '249B', 'Tucker Blvd · Downtown St. Louis'],
];

// Towns you can pull off at. food = what the local stop sells (parody names), heal = how much it fixes the ride.
export const STOPS = [
  { mile: 2.94, exit: '3A', town: 'KANSAS CITY', city: 'kc', food: 'GATE CITY BAR-B-Q', bite: 'a pound of burnt ends' },
  { mile: 4.42, exit: '4B', town: 'KANSAS CITY · 18TH ST', city: 'kc' },
  { mile: 12.60, exit: '12', town: 'INDEPENDENCE' },
  { mile: 20.39, exit: '20', town: 'BLUE SPRINGS' },
  { mile: 28.17, exit: '28', town: 'OAK GROVE', food: 'TRUCK STOP DINER', bite: 'biscuits and gravy' },
  { mile: 36.99, exit: '37', town: 'ODESSA' },
  { mile: 49.39, exit: '49', town: 'HIGGINSVILLE' },
  { mile: 58.57, exit: '58', town: 'CONCORDIA', food: 'COUNTRY KITCHEN', bite: 'a fried chicken plate' },
  { mile: 66.89, exit: '66', town: 'SWEET SPRINGS' },
  { mile: 78.17, exit: '78', town: 'MARSHALL JCT · SEDALIA' },
  { mile: 98.00, exit: '98', town: 'ARROW ROCK' },
  { mile: 101.78, exit: '101', town: 'BOONVILLE', food: 'RIVER TOWN CAFE', bite: 'a catfish basket' },
  { mile: 115.51, exit: '115', town: 'ROCHEPORT' },
  { mile: 126.55, exit: '126', town: 'COLUMBIA', city: 'como', food: 'HOLE TRUTH DONUTS', bite: 'a box of doughnuts' },
  { mile: 128.89, exit: '128A', town: 'JEFFERSON CITY (US 63 S)', city: 'jc', food: 'CENTRAL CREAMERY', bite: 'a chocolate malt' },
  { mile: 147.96, exit: '148', town: 'KINGDOM CITY · FULTON', food: 'TRAVEL PLAZA', bite: 'gas station taquitos' },
  { mile: 161.32, exit: '161', town: 'WILLIAMSBURG' },
  { mile: 174.98, exit: '175', town: 'NEW FLORENCE · HERMANN' },
  { mile: 193.48, exit: '193', town: 'WARRENTON' },
  { mile: 198.96, exit: '199', town: 'WRIGHT CITY' },
  { mile: 208.23, exit: '208', town: 'WENTZVILLE' },
  { mile: 217.76, exit: '217', town: "O'FALLON" },
  { mile: 222.10, exit: '222', town: 'ST. PETERS', food: 'PROVEL PIE CO.', bite: 'square-cut provel pizza' },
  { mile: 228.28, exit: '228', town: 'ST. CHARLES' },
  { mile: 235.63, exit: '235C', town: 'LAMBERT AIRPORT' },
  { mile: 247.22, exit: '247', town: 'ST. LOUIS · GRAND BLVD', city: 'stl' },
  { mile: 249.34, exit: '249B', town: 'ST. LOUIS (DOWNTOWN)', city: 'stl', food: 'BLACK CASTLE', bite: 'a sack of sliders' },
];

// Rivers I-70 crosses (the road runs over a bridge here)
export const RIVERS = [
  { mile: 114.71, name: 'MISSOURI RIVER · ROCHEPORT', width: 0.35 },
  { mile: 230.13, name: 'MISSOURI RIVER · BLANCHETTE BRIDGE', width: 0.3 },
];

// Roadside billboards (parody, Missouri-flavoured)
export const BILLBOARDS = [
  'BLACK CASTLE · SLIDERS · EXIT 249B', 'GATE CITY BAR-B-Q · BURNT ENDS · EXIT 3A', 'FIREWORKS · BUY 1 GET 6 FREE', 'SHOW-ME CAVERNS · NEXT EXIT',
  'WORLD\'S LARGEST ROCKING CHAIR (ALMOST)', 'TRUCKERS WELCOME · SHOWERS · DIESEL', 'AFROKOIN ACCEPTED HERE', 'HOWARD IS WATCHING · DRIVE SAFE',
  'BLUEBACK GAMING · PLAY FREE · BLUEBACKGAMING.COM', 'PECANS · PEACHES · FIREWORKS', 'TOASTED RAVIOLI · 90 MILES', 'GOOEY BUTTER CAKE · ST. LOUIS',
];

/**
 * GPS along the real interstate: mile marker → latitude/longitude, from anchor points on I-70 in Missouri
 * (state line, downtown KC, the interchanges and towns, Columbia, St. Charles, the airport, downtown St. Louis).
 * Linear between anchors: within a kilometre or so of the real roadway.
 */
export const I70_GPS = [
  [0, -94.6077, 39.1153], [2.0, -94.5850, 39.1040], [4.4, -94.5600, 39.0960], [9.0, -94.4780, 39.0550], [14.0, -94.3870, 39.0410],
  [20.0, -94.2800, 39.0200], [28.0, -94.1300, 39.0000], [37.0, -93.9600, 38.9900], [49.0, -93.7600, 38.9850], [58.0, -93.5700, 38.9800],
  [66.0, -93.4200, 38.9600], [78.0, -93.2000, 38.9600], [98.0, -92.8500, 38.9500], [103.0, -92.7500, 38.9500], [115.0, -92.5600, 38.9700],
  [121.0, -92.4300, 38.9650], [126.5, -92.3300, 38.9600], [128.9, -92.2950, 38.9600], [137.0, -92.1500, 38.9550], [148.0, -91.9400, 38.9500],
  [161.0, -91.7300, 38.9000], [175.0, -91.3100, 38.8500], [193.0, -91.1400, 38.8100], [208.0, -90.8500, 38.8100], [217.0, -90.7000, 38.7850],
  [229.0, -90.5000, 38.7900], [235.0, -90.3700, 38.7400], [240.0, -90.2900, 38.7000], [245.0, -90.2300, 38.6600], [249.3, -90.1900, 38.6350],
  [250.1, -90.1800, 38.6420],
];
export function gpsAtMile(mile) {
  const m = Math.max(0, Math.min(I70_GPS[I70_GPS.length - 1][0], mile));
  for (let i = 1; i < I70_GPS.length; i++) {
    const [m1, lo1, la1] = I70_GPS[i], [m0, lo0, la0] = I70_GPS[i - 1];
    if (m <= m1) { const f = (m - m0) / (m1 - m0 || 1); return { lon: lo0 + (lo1 - lo0) * f, lat: la0 + (la1 - la0) * f }; }
  }
  const [, lon, lat] = I70_GPS[I70_GPS.length - 1]; return { lon, lat };
}
