/** A nested object of design tokens, for example `{text: {primary: '#001141'}}`. */
export type TokenTree = {readonly [name: string]: string | number | TokenTree};

function toKebabCase(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/**
 * Flattens design tokens into CSS custom properties.
 *
 * `toCssVariables('color', {fill: {brandHover: '#0043CE'}})` returns
 * `{'--color-fill-brand-hover': '#0043CE'}`.
 *
 * This is how `src/theme/tokens.ts` reaches the CSS Modules: the tokens stay
 * the single source of truth and the stylesheets read them as `var(--…)`.
 */
export function toCssVariables(prefix: string, tokens: TokenTree | string | number) {
  const variables: Record<string, string> = {};

  const visit = (path: string, value: TokenTree | string | number) => {
    if (typeof value === 'object') {
      for (const [name, child] of Object.entries(value)) {
        visit(`${path}-${toKebabCase(name)}`, child);
      }
    } else {
      variables[path] = String(value);
    }
  };

  visit(`--${toKebabCase(prefix)}`, tokens);

  return variables;
}

/** Serialises custom properties into the body of a CSS rule. */
export function toCssDeclarations(variables: Record<string, string>): string {
  return Object.entries(variables)
    .map(([name, value]) => `${name}: ${value};`)
    .join('\n');
}
