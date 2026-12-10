import {colors, fontFamily, radii} from '../theme/tokens';
import {toCssDeclarations, toCssVariables} from './cssVariables';

describe('toCssVariables', () => {
  it('flattens nested tokens into custom properties', () => {
    expect(toCssVariables('color', {text: {primary: '#001141'}, fill: {brand: '#0F62FE'}})).toEqual(
      {
        '--color-text-primary': '#001141',
        '--color-fill-brand': '#0F62FE',
      }
    );
  });

  it('turns camelCase names into kebab-case', () => {
    expect(toCssVariables('fontSize', {grayHover: '1px'})).toEqual({
      '--font-size-gray-hover': '1px',
    });
  });

  it('keeps numeric keys and converts numbers to strings', () => {
    expect(toCssVariables('fontWeight', {heading: {1: 700, 2: 600}})).toEqual({
      '--font-weight-heading-1': '700',
      '--font-weight-heading-2': '600',
    });
  });

  it('accepts a single value', () => {
    expect(toCssVariables('fontFamily', 'Arial, sans-serif')).toEqual({
      '--font-family': 'Arial, sans-serif',
    });
  });

  it('covers the real design tokens', () => {
    expect(toCssVariables('color', colors)['--color-fill-brand-hover']).toBe(
      colors.fill.brandHover
    );
    expect(toCssVariables('radius', radii)).toEqual({'--radius-button': '100px'});
    expect(toCssVariables('fontFamily', fontFamily)['--font-family']).toBe(fontFamily);
  });

  it('returns nothing for an empty token group', () => {
    expect(toCssVariables('color', {})).toEqual({});
  });
});

describe('toCssDeclarations', () => {
  it('writes one declaration per line', () => {
    expect(toCssDeclarations({'--a': '1px', '--b': 'red'})).toBe('--a: 1px;\n--b: red;');
  });
});
