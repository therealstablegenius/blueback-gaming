/**
 * src/AviationTextNormalizer.js
 * Aviation number-expansion front end for AerospaceSpeechSuite (integration module).
 *
 * Expands raw digits in flight speech into spoken aviation form BEFORE the
 * suite's letter-only G2P sees the text (the suite's _textToPhonemes skips
 * ASCII digits by design — see README §2 contract 1):
 *   "Caution, G-load 4.5 at FL350, squawk 7700."
 *   -> "CAUTION, G-LOAD FOUR POINT FIVE AT FLIGHT LEVEL THREE FIVE ZERO, SQUAWK SEVEN SEVEN ZERO ZERO."
 *
 * Rules (common aerospace phraseology):
 *  - Numbers are read digit-by-digit (headings, frequencies, squawk codes,
 *    flight levels) — matches every example in the spec.
 *  - 9 is spoken "NINER" (standard aviation pronunciation).
 *  - Decimal point is "POINT" (US) or "DECIMAL" when strictIcao is true.
 *  - "FL" immediately followed by digits expands to "FLIGHT LEVEL".
 *  - Output is uppercase ASCII written into a caller-supplied buffer
 *    (zero allocation per call beyond the returned length).
 */

const DIGIT_WORDS = [
  'ZERO', 'ONE', 'TWO', 'THREE', 'FOUR',
  'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINER'
];

export class AviationTextNormalizer {
  constructor({ strictIcao = false, maxOutputLen = 512 } = {}) {
    this.strictIcao = strictIcao;
    this.maxOutputLen = maxOutputLen;
    this.pointWord = strictIcao ? ' DECIMAL ' : ' POINT ';
  }

  /**
   * Normalizes text into targetBuf as uppercase ASCII char codes.
   * Returns the number of chars written (<= maxOutputLen).
   */
  normalize(text, { targetBuf } = {}) {
    const src = String(text);
    let out = 0;
    const limit = Math.min(this.maxOutputLen, targetBuf ? targetBuf.length : this.maxOutputLen);

    const put = (code) => { if (out < limit) { if (targetBuf) targetBuf[out] = code; out++; } };
    const putWord = (word) => { for (let i = 0; i < word.length; i++) put(word.charCodeAt(i)); };
    const putDigitRun = (digits) => {
      for (let i = 0; i < digits.length; i++) {
        if (i > 0) put(32); // space between digit words
        putWord(DIGIT_WORDS[digits.charCodeAt(i) - 48]);
      }
    };

    let i = 0;
    while (i < src.length) {
      let c = src.charCodeAt(i);
      if (c >= 97 && c <= 122) c -= 32; // to uppercase

      // Flight level: "FL" + digits -> "FLIGHT LEVEL <digits>"
      if (c === 70 /* F */ && i + 1 < src.length) {
        let c1 = src.charCodeAt(i + 1);
        if (c1 >= 97 && c1 <= 122) c1 -= 32;
        if (c1 === 76 /* L */) {
          let j = i + 2;
          let digits = '';
          while (j < src.length) {
            const d = src.charCodeAt(j);
            if (d < 48 || d > 57) break;
            digits += src[j]; j++;
          }
          if (digits.length > 0) {
            putWord('FLIGHT LEVEL ');
            putDigitRun(digits);
            i = j;
            continue;
          }
        }
      }

      // Number token: digits with optional single decimal fraction
      if (c >= 48 && c <= 57) {
        let j = i;
        let intPart = '';
        while (j < src.length) {
          const d = src.charCodeAt(j);
          if (d < 48 || d > 57) break;
          intPart += src[j]; j++;
        }
        putDigitRun(intPart);
        if (j < src.length && src.charCodeAt(j) === 46 /* . */ &&
            j + 1 < src.length && src.charCodeAt(j + 1) >= 48 && src.charCodeAt(j + 1) <= 57) {
          putWord(this.pointWord);
          let k = j + 1;
          let frac = '';
          while (k < src.length) {
            const d = src.charCodeAt(k);
            if (d < 48 || d > 57) break;
            frac += src[k]; k++;
          }
          putDigitRun(frac);
          i = k;
        } else {
          i = j;
        }
        continue;
      }

      // Letters, sentence punctuation, and hyphen pass through; all else -> space
      if ((c >= 65 && c <= 90) || c === 44 || c === 46 || c === 33 || c === 63 || c === 45) {
        put(c);
      } else {
        put(32);
      }
      i++;
    }
    return out;
  }
}
