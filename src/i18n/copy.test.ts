import fs from 'fs';
import path from 'path';
import en from './en.json';

const copy: Record<string, string> = en;

/** Every .ts/.tsx file under src, except tests. */
function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const file = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return sourceFiles(file);
    }

    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [file] : [];
  });
}

describe('UI copy', () => {
  it('has no empty text', () => {
    const empty = Object.keys(copy).filter((key) => copy[key].trim() === '');

    expect(empty).toEqual([]);
  });

  // A dash between parts of a sentence reads as machine-written. Use a full stop, comma or colon.
  it('does not use a dash between or inside sentences', () => {
    const withDash = Object.keys(copy).filter((key) => /—|–|\s-\s/.test(copy[key]));

    expect(withDash).toEqual([]);
  });

  it('defines every translation key the code uses', () => {
    const source = sourceFiles(path.join(__dirname, '..'))
      .map((file) => fs.readFileSync(file, 'utf8'))
      .join('\n');
    const usedKeys = Array.from(
      source.matchAll(/'((?:app|nav|auth|field|validation|todos|todo|toast|error)\.[A-Za-z.]+)'/g)
    ).map((match) => match[1]);

    // Keys built from a mode, for example t(`auth.${mode}.title`).
    const modes: Record<string, string[]> = {auth: ['login', 'register'], todo: ['new', 'edit']};
    for (const [, area, name] of source.matchAll(/`(auth|todo)\.\$\{mode\}\.([A-Za-z.]+)`/g)) {
      usedKeys.push(...modes[area].map((mode) => `${area}.${mode}.${name}`));
    }

    expect(usedKeys.length).toBeGreaterThan(20);
    expect(usedKeys.filter((key) => !(key in copy))).toEqual([]);
  });
});
