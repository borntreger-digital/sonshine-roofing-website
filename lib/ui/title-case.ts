const SMALL_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor',
  'of', 'on', 'or', 'per', 'the', 'to', 'via', 'vs', 'with',
]);

/** Presentation-only casing; retain punctuation, acronyms and mixed-case names. */
export function toTitleCase(value: string): string {
  const pattern = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
  const words = [...value.matchAll(pattern)];
  const first = words[0];
  const last = words.at(-1);
  if (!first || !last) return value;

  return value.replace(pattern, (word: string, offset: number) => {
    const lower = word.toLocaleLowerCase('en-US');
    const upper = word.toLocaleUpperCase('en-US');
    if ((word.length > 1 && word === upper && word !== lower) || /\p{Ll}\p{Lu}/u.test(word)) {
      return word;
    }
    const startsPhrase = /[:.!?]\s*$/u.test(value.slice(0, offset));
    if (offset !== first.index && offset !== last.index && !startsPhrase && SMALL_WORDS.has(lower)) {
      return lower;
    }
    return word.charAt(0).toLocaleUpperCase('en-US') + word.slice(1);
  });
}
