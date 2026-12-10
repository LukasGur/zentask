/**
 * GlobalStyle
 *
 * Design tokens as CSS custom properties, a small reset and base styles,
 * rendered once as a <style> element.
 */
import {colors, fontFamily, fontSizes, fontWeights, radii} from './theme/tokens';
import {toCssDeclarations, toCssVariables} from './utils/cssVariables';

const tokenVariables = toCssDeclarations({
  ...toCssVariables('color', colors),
  ...toCssVariables('fontSize', fontSizes),
  ...toCssVariables('fontWeight', fontWeights),
  ...toCssVariables('radius', radii),
  ...toCssVariables('fontFamily', fontFamily),
});

const css = `
  :root {
    ${tokenVariables}

    /* Values the prototype uses that are not in tokens.ts. */
    --font-family-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --font-size-caption: 12px;
    --radius-card: 16px;
    --radius-control: 4px;
    --radius-menu: 8px;
    --shadow-card: 0 1px 2px rgba(0, 17, 65, 0.05);
    --shadow-popup: 0 4px 16px rgba(0, 17, 65, 0.18);
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  html, body, #root {
    min-height: 100%;
  }

  body {
    margin: 0;
    background: var(--color-fill-gray);
    color: var(--color-text-primary);
    font-family: var(--font-family);
    font-size: var(--font-size-text-base);
    font-weight: var(--font-weight-text-base);
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }

  h1, h2, h3, p, ul, ol {
    margin: 0;
    padding: 0;
  }

  ul, ol {
    list-style: none;
  }

  a {
    color: inherit;
    text-decoration: none;
  }

  button, input, textarea {
    font: inherit;
    color: inherit;
  }

  button {
    cursor: pointer;
  }

  button:disabled {
    cursor: default;
  }

  :focus-visible {
    outline: 2px solid var(--color-border-brand);
    outline-offset: 2px;
  }

  /* Elements that only scripts focus (page content after a navigation). */
  main[tabindex='-1']:focus,
  h1[tabindex='-1']:focus {
    outline: none;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

export default function GlobalStyle() {
  return <style>{css}</style>;
}
