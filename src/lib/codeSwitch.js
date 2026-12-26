// The repository's benchmark rule: a word counts as English when it contains at
// least two consecutive Latin letters.
export const isEnglish = word => /[a-zA-Z]{2,}/.test(word);

export function codeSwitchRatio(text) {
  const words = text.trim().split(/\s+/);
  return (words.filter(isEnglish).length / words.length * 100).toFixed(1);
}
