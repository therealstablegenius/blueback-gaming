/**
 * Everything Ezmerelda says on the tour. She is the narrator; Howard is the man up front. Each line is a recording in
 * tour-voice/, named by its words (clip()), so changing a line here means recording it again: deploy/tour-voice.py.
 */
export const PAID_FOR = 'Paid for by Howard Rice for 3rd District In District, Mark Hall, Treasurer';
/** A recording's file name, from its words. */
export function clip(text) { let a = 2166136261, b = 5381; for (const c of text) { const k = c.codePointAt(0); a = Math.imul(a ^ k, 16777619); b = (Math.imul(b, 33) + k) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
/** At the stops, in the order of STOPS in tour-core. */
export const AT = [
  'Union Station. It opened in 1914. In 1945, with the soldiers coming home, more than six hundred thousand people came through in a year. On June 17, 1933, four lawmen and their prisoner were shot dead out front. They call it the Kansas City Massacre. The station closed in the eighties, and people on both sides of the state line paid a tax to bring it back.',
  'Look up, darling. That is the Liberty Memorial. It opened in 1926 to remember the First World War, and today it is the whole country\u2019s World War One museum. Inside there is a field of nine thousand poppies. Each one stands for a thousand dead.',
  'The Scout. Cyrus Dallin made him, a Sioux rider looking out over the land. He won a gold medal in San Francisco in 1915, and he was only supposed to be passing through. The city fell for him. Children gave nickels and dimes, and in 1922 he was home for good.',
  'This was here before Kansas City was. Westport sold wagons, rope and bacon to people headed for the Santa Fe and Oregon trails. In October 1864 more than thirty thousand soldiers fought around here, and the Confederates never made another big push this side of the Mississippi. Kelly\u2019s went up around 1850, and it is still pouring.',
  'The Plaza opened in 1923, dressed up like Seville, Spain. It was one of the first shopping centers anywhere built for people who came by car. The man who planned it, J. C. Nichols, also built neighborhoods with written rules that kept Black families and Jewish families out. Both of those things are the history. We tell both.',
  'Take your hat off for this one. In February 1920, in this YMCA, Rube Foster sat down with the owners of the Black ball clubs. They walked out with the Negro National League. When the big leagues locked the door, they built their own house.',
  'Eighteenth and Vine. Doctors, lawyers, the newspaper, the ball club, the barbershop, and music all night long. The jam sessions did not stop until the last man quit. Kansas City jazz came up right here, and so did a skinny kid with a saxophone named Charlie Parker. The baseball museum and the jazz museum share that building.',
  'Roll the windows down. Henry Perry sold smoked meat to working people in this neighborhood a hundred years ago, and the line runs from his pit to Arthur Bryant\u2019s. Burnt ends? They get the credit. Presidents have stood in that line with everybody else.',
  'We are up on the bluff now. In the 1890s George Kessler drew a plan to tie this town together with parks and boulevards, and Cliff Drive is part of it. Behind you is Pendleton Heights, one of the oldest neighborhoods in the city, with more true Victorian houses than anywhere else in town.',
  'Robert Long made his money in lumber, and in 1910 he put this up for his family. Corinthian Hall. In 1940 the family gave it to the people, and it became the Kansas City Museum.',
  'Everything starts at the river. Boats tied up at a rock landing down there, and that landing became the Town of Kansas. In 1856 a steamboat called the Arabia went down with two hundred tons of cargo. Some fellows dug it out of a farm field in the 1980s. And the market? People have been buying supper here since the 1850s.',
  'City Hall. Twenty-nine floors, finished in 1937, in the middle of the Depression. Tom Pendergast ran this town then, and his concrete company did good business. He went to prison for his taxes in 1939. The building stayed. Look for the observation deck on top.',
  'Last one. The Folly opened in 1900 as the Standard. Vaudeville, burlesque, boxing, whatever would sell a ticket. It came close to being torn down, and people saved it. That is the whole story of this town. Somebody has to decide a thing is worth keeping.',
];
export const NEXT = ['Union Station', 'the Liberty Memorial', 'The Scout', 'Westport', 'the Country Club Plaza', 'the Paseo YMCA', 'Eighteenth and Vine', 'Arthur Bryant\u2019s', 'Cliff Drive and Pendleton Heights', 'Corinthian Hall', 'the River Market', 'City Hall', 'the Folly Theater'].map((n) => `Next stop, ${n}.`);
export const SAY = {
  board: 'Welcome aboard the Starliner. I am Ezmerelda, and I will be your voice today. The man up front is Howard Rice. He designed this bus, he drew this tour, and he is the only one who works here. Find your seat and say hello to the people around you.',
  late: 'You made it. Welcome aboard the Starliner. I am Ezmerelda, and the man up front is Howard Rice.',
  promo: 'You have been riding through the Third District. Howard Rice is running for that City Council seat in April 2027. He calls it politics without politicians. ' + PAID_FOR + '.',
  end: 'And that is the loop. Thank you for riding with Howard Rice and me. Tours leave every hour, on the hour. Bring somebody with you next time.',
  car: 'That is one of Howard\u2019s own cars. Drive her like you know him. There is a seat for a friend.',
  bike: 'Good choice. Take your time. You see more from the saddle.',
  glide: 'You are over the city. Space is your motor, C is your brakes. I will meet you at the stops.',
  vtol: 'Lift off gently, darling. I will meet you at the stops.',
  walk: 'Walking is the best way to see it. Go where you like. I will be there when you get there.',
  soon: 'Your tour is boarding now at Union Station.',
};
/** What she says at a place on Howard's lists. */
export const placeLine = (p) => `${p.name}. ${p.note}`;
/** Every line that needs a recording. */
export const allLines = (places = []) => [...AT, ...NEXT, ...Object.values(SAY), ...places.map(placeLine)];
