// The text is a separate immutable copy. Return only a literal substring of
// the approved edition. Keep reference text out of the application service.
// Offsets: Tanzil Quran Metadata 1.0, © 2008–2009 Tanzil.info, CC BY.
// https://tanzil.net/docs/Quran_Metadata
import reference from './tanzil.js';

const starts = [
  0, 7, 293, 493, 669, 789, 954, 1160, 1235, 1364, 1473, 1596, 1707, 1750, 1802, 1901, 2029, 2140,
  2250, 2348, 2483, 2595, 2673, 2791, 2855, 2932, 3159, 3252, 3340, 3409, 3469, 3503, 3533, 3606,
  3660, 3705, 3788, 3970, 4058, 4133, 4218, 4272, 4325, 4414, 4473, 4510, 4545, 4583, 4612, 4630,
  4675, 4735, 4784, 4846, 4901, 4979, 5075, 5104, 5126, 5150, 5163, 5177, 5188, 5199, 5217, 5229,
  5241, 5271, 5323, 5375, 5419, 5447, 5475, 5495, 5551, 5591, 5622, 5672, 5712, 5758, 5800, 5829,
  5848, 5884, 5909, 5931, 5948, 5967, 5993, 6023, 6043, 6058, 6079, 6090, 6098, 6106, 6125, 6130,
  6138, 6146, 6157, 6168, 6176, 6179, 6188, 6193, 6197, 6204, 6207, 6213, 6216, 6221, 6225, 6230,
  6236,
];
const lines = reference.split('\n');
// Positions where *one* selection in the app covers two consecutive tokens
// of this edition. Validated for every position by site/tools/check-mots.mjs.
const joined = new Map([
  ['2:181', 3],
  ['8:6', 4],
  ['13:37', 8],
  ['37:130', 3],
]);
export function wordAt({ surah, ayah, word }) {
  if (
    ![surah, ayah, word].every((n) => Number.isSafeInteger(n) && n > 0) ||
    surah >= starts.length ||
    ayah > starts[surah] - starts[surah - 1]
  )
    return null;
  const line = lines[starts[surah - 1] + ayah - 1];
  const tokens = [...line.matchAll(/\S+/gu)].filter((m) => /[ء-غف-يٱ]/u.test(m[0]));
  // The four introductory words are displayed outside the verse in the app.
  const intro = ayah === 1 && surah !== 1 && surah !== 9 ? 4 : 0;
  const pair = joined.get(surah + ':' + ayah);
  const index = intro + word - 1 + (pair < word ? 1 : 0);
  const first = tokens[index],
    last = tokens[index + (word === pair ? 1 : 0)];
  return first && last ? line.slice(first.index, last.index + last[0].length) : null;
}
