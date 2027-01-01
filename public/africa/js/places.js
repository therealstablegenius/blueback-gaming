// Where you can go in Africa: all 54 countries, and the landmarks. streets: the id of its real street map
// (js/streets/<id>.json, made by tools/africa-streets.mjs from maps/streets). No id: real ground, no street map yet.
const C = (country, city, region, lat, lon, streets = '') => Object.freeze({ key: country, name: country, city, region, lat, lon, streets, height: 50 });
export const REGIONS = Object.freeze(['North', 'West', 'Central', 'East', 'Southern']);
export const COUNTRIES = Object.freeze([
  C('Algeria', 'Algiers', 'North', 36.73225, 3.08746, 'dz-g2507480'), C('Egypt', 'Cairo', 'North', 30.048, 31.242, 'af-cairo'),
  C('Libya', 'Tripoli', 'North', 32.88743, 13.18733, 'ly-g2210247'), C('Morocco', 'Marrakesh', 'North', 31.629, -7.987, 'af-marrakesh'),
  C('Sudan', 'Khartoum', 'North', 15.55177, 32.53241, 'sd-g379252'), C('Tunisia', 'Tunis', 'North', 36.799, 10.171, 'af-tunis'),
  C('Benin', 'Cotonou', 'West', 6.3654, 2.4183), C('Burkina Faso', 'Ouagadougou', 'West', 12.36566, -1.53388, 'bf-g2357048'),
  C('Cabo Verde', 'Praia', 'West', 14.9195, -23.5087), C('Gambia', 'Banjul', 'West', 13.4549, -16.5790),
  C('Ghana', 'Accra', 'West', 5.536, -0.211, 'af-accra'), C('Guinea', 'Conakry', 'West', 9.53795, -13.67729, 'gn-g2422465'),
  C('Guinea-Bissau', 'Bissau', 'West', 11.8632, -15.5843), C('Ivory Coast', 'Abidjan', 'West', 5.323, -4.02, 'af-abidjan'),
  C('Liberia', 'Monrovia', 'West', 6.30054, -10.7969, 'lr-g2274895'), C('Mali', 'Bamako', 'West', 12.60915, -7.97522, 'ml-g2460596'),
  C('Mauritania', 'Nouakchott', 'West', 18.08581, -15.9785, 'mr-g2377450'), C('Niger', 'Niamey', 'West', 13.51366, 2.1098, 'ne-g2440485'),
  C('Nigeria', 'Lagos', 'West', 6.454, 3.395, 'af-lagos'), C('Senegal', 'Dakar', 'West', 14.67, -17.436, 'af-dakar'),
  C('Sierra Leone', 'Freetown', 'West', 8.4840, -13.2299), C('Togo', 'Lomé', 'West', 6.12874, 1.22154, 'tg-g2365267'),
  C('Angola', 'Luanda', 'Central', -8.83682, 13.23432, 'ao-g2240449'), C('Cameroon', 'Douala', 'Central', 4.04827, 9.70428, 'cm-g2232593'),
  C('Central African Republic', 'Bangui', 'Central', 4.3612, 18.5550), C('Chad', "N'Djamena", 'Central', 12.10672, 15.0444, 'td-g2427123'),
  C('Congo', 'Brazzaville', 'Central', -4.26613, 15.28318, 'cg-g2260535'), C('DR Congo', 'Kinshasa', 'Central', -4.304, 15.308, 'af-kinshasa'),
  C('Equatorial Guinea', 'Malabo', 'Central', 3.7504, 8.7821), C('Gabon', 'Libreville', 'Central', 0.39241, 9.45356, 'ga-g2399697'),
  C('São Tomé and Príncipe', 'São Tomé', 'Central', 0.3365, 6.7273),
  C('Burundi', 'Bujumbura', 'East', -3.3822, 29.3644), C('Comoros', 'Moroni', 'East', -11.7022, 43.2551),
  C('Djibouti', 'Djibouti City', 'East', 11.5890, 43.1450), C('Eritrea', 'Asmara', 'East', 15.3381, 38.9318),
  C('Ethiopia', 'Addis Ababa', 'East', 9.035, 38.752), C('Kenya', 'Nairobi', 'East', -1.284, 36.823, 'af-nairobi'),
  C('Madagascar', 'Antananarivo', 'East', -18.91368, 47.53613, 'mg-g1070940'), C('Mauritius', 'Port Louis', 'East', -20.1619, 57.4989),
  C('Rwanda', 'Kigali', 'East', -1.947, 30.06, 'af-kigali'), C('Seychelles', 'Victoria', 'East', -4.6236, 55.4544),
  C('Somalia', 'Mogadishu', 'East', 2.03711, 45.34375, 'so-g53654'), C('South Sudan', 'Juba', 'East', 4.8517, 31.5825),
  C('Tanzania', 'Dar es Salaam', 'East', -6.82349, 39.26951, 'tz-g160263'), C('Uganda', 'Kampala', 'East', 0.31628, 32.58219, 'ug-g232422'),
  C('Botswana', 'Gaborone', 'Southern', -24.6545, 25.9086), C('Eswatini', 'Mbabane', 'Southern', -26.3167, 31.1333),
  C('Lesotho', 'Maseru', 'Southern', -29.3151, 27.4869), C('Malawi', 'Lilongwe', 'Southern', -13.96692, 33.78725, 'mw-g927967'),
  C('Mozambique', 'Maputo', 'Southern', -25.96553, 32.58322, 'mz-g1040652'), C('Namibia', 'Windhoek', 'Southern', -22.5609, 17.0658),
  C('South Africa', 'Johannesburg', 'Southern', -26.204, 28.044, 'af-johannesburg'), C('Zambia', 'Lusaka', 'Southern', -15.40669, 28.28713, 'zm-g909137'),
  C('Zimbabwe', 'Harare', 'Southern', -17.829, 31.05, 'af-harare'),
]);
const L = (name, country, lat, lon, height, streets = '') => Object.freeze({ key: name, name, city: country, lat, lon, height, streets, landmark: true });
export const LANDMARKS = Object.freeze([
  L('Serengeti Plains', 'Tanzania', -2.3333, 34.8333, 1550), L('Mount Kilimanjaro', 'Tanzania', -3.0674, 37.3556, 5895),
  L('Pyramids of Giza', 'Egypt', 29.9792, 31.1342, 140), L('Victoria Falls', 'Zambia', -17.9243, 25.8572, 915),
  L('Table Mountain', 'South Africa', -33.9628, 18.4098, 1085), L('Cape Town City Bowl', 'South Africa', -33.924, 18.422, 20, 'af-cape-town'),
  L('Victoria Island, Lagos', 'Nigeria', 6.4281, 3.4219, 18),
]);
