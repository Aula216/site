const wordsOf = (name: string) => name.trim().split(/\s+/);

export const firstName = (name: string) => wordsOf(name)[0];

/** The surname as people write it, or the next word of a name typed without capitals. */
const surnameOf = ([, ...rest]: string[]) =>
  rest.find((word) => /^\p{Lu}/u.test(word)) ?? rest.find((word) => /^\p{L}/u.test(word));

/** What a page that anyone can read says of a person: `Rosa Q.` */
export function publicName(name: string) {
  const surname = surnameOf(wordsOf(name));
  return surname ? `${firstName(name)} ${surname[0].toLocaleUpperCase("es")}.` : firstName(name);
}
