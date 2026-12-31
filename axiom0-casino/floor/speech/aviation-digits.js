// AVIATION DIGITS — companion text pre-expansion for Howard's
// AerospaceSpeechEngine v2 (his file is never edited).
//
// His G2P parser skips digits entirely (the switch's default case): the
// text "wind 270 at 12" reaches the synth as "wind at". Flight speech is
// full of numbers, so any text bound for speak() passes through here
// first and every digit run becomes spoken aviation English:
//
//   0 -> "zero"   5 -> "five"   9 -> "niner"   (3 stays "three")
//   headings / runway numbers / short groups: digit by digit
//     270 -> "two seven zero"      01 -> "zero one"      55 -> "five five"
//   frequencies and decimals: digit by digit around "point"
//     122.8 -> "one two two point eight"     30.04 -> "three zero point zero four"
//   altitudes: standard thousands form
//     3000 -> "three thousand"     12000 -> "one two thousand"
//     4500 -> "four thousand five hundred"     300 -> "three hundred"
//
// Pure and deterministic: same input, same output, no state. Rules are
// deliberately conservative — a spelled-out number in the source text is
// never touched, and anything the rules do not recognise falls back to
// digit-by-digit, which is never wrong on a frequency.

const DIGIT_WORDS = Object.freeze(['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'niner']);
const SMALL = Object.freeze({ 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'niner' });

export const digitWord = (d) => DIGIT_WORDS[d];
export const digitsByDigit = (s) => [...String(s)].map(ch => DIGIT_WORDS[Number(ch)]).join(' ');

function expandInteger(digits) {
  const v = Number(digits);
  if (!Number.isFinite(v)) return digitsByDigit(digits);
  if (v >= 1000) {
    if (v % 1000 === 0) {
      const th = v / 1000;
      return (th < 10 ? SMALL[th] : digitsByDigit(th)) + ' thousand';
    }
    if (v % 100 === 0 && v < 10000) {
      return SMALL[Math.floor(v / 1000)] + ' thousand ' + SMALL[(v % 1000) / 100] + ' hundred';
    }
    return digitsByDigit(digits);
  }
  if (v >= 100 && v % 100 === 0) return SMALL[v / 100] + ' hundred';
  return digitsByDigit(digits);
}

function expandToken(token) {
  const clean = token.replace(/,/g, '');
  const dot = clean.indexOf('.');
  if (dot >= 0) {
    const ip = clean.slice(0, dot) || '0';
    const fp = clean.slice(dot + 1);
    return digitsByDigit(ip) + ' point ' + digitsByDigit(fp);
  }
  return expandInteger(clean);
}

/** Expand every digit run in `text` into spoken aviation form. */
export function expandAviationDigits(text) {
  return String(text).replace(/\d[\d,]*\.\d+|\d[\d,]*/g, (tok) => expandToken(tok));
}

/** True when the text still carries a digit (post-expansion audit). */
export const hasDigits = (text) => /\d/.test(String(text));
