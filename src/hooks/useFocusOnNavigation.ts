import {useEffect, useRef} from 'react';
import {useLocation} from 'react-router';

/**
 * Moves keyboard focus into the page content after a navigation.
 *
 * In a single-page app the clicked link or button disappears with the old
 * page and focus falls back to <body>: a keyboard user starts again from the
 * top bar and a screen reader says nothing. Give the returned ref to the
 * content element together with tabIndex={-1}. Focus that is already inside
 * (a form field with autoFocus) is left alone.
 */
export function useFocusOnNavigation<Element extends HTMLElement>() {
  const contentRef = useRef<Element>(null);
  const {pathname} = useLocation();

  useEffect(() => {
    const content = contentRef.current;

    if (content && !content.contains(document.activeElement)) {
      content.focus();
    }
  }, [pathname]);

  return contentRef;
}
