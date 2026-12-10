/**
 * Initials for the avatar: "anette.black" gives "AB", "Anette" gives "AN".
 * Words are separated by a dot, hyphen, underscore or space.
 */
export function getInitials(name: string): string {
  const words = name.split(/[\s._-]+/).filter(Boolean);

  if (words.length === 0) {
    return '';
  }

  const letters =
    words.length === 1
      ? Array.from(words[0]).slice(0, 2)
      : [Array.from(words[0])[0], Array.from(words[words.length - 1])[0]];

  return letters.join('').toUpperCase();
}
