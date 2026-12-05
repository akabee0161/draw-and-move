// 絵のボタンに使う SVG の絵。字を出さないゲームなので、ボタンはすべて絵。
// 固定の SVG の文字列を DOMParser で読んで作る（innerHTML を使わない）。

const NS = 'http://www.w3.org/2000/svg';

/** SVG の文字列から、見た目だけの要素（aria-hidden）を作る。文字列が SVG として読めなければ止める */
export function svgIcon(markup: string): HTMLElement {
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.localName !== 'svg' || svg.namespaceURI !== NS || doc.querySelector('parsererror')) {
    throw new Error(`svgIcon: SVG として読めない: ${markup.slice(0, 40)}`);
  }
  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  span.append(document.importNode(svg, true));
  return span;
}

const wrap = (inner: string) =>
  `<svg xmlns="${NS}" viewBox="0 0 24 24" width="100%" height="100%">${inner}</svg>`;

export const CHECK_ICON = wrap(
  '<path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
);
export const CLEAR_ICON = wrap(
  '<path d="M14.5 4.5l5 5-9 9H6l-2.5-2.5a1.5 1.5 0 010-2.1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 7l8 8M12 20h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
);
/** おえかき（筆と紙） */
export const DRAW_ICON = wrap(
  '<rect x="3" y="5" width="14" height="16" rx="2" fill="#fff" stroke="currentColor" stroke-width="1.6"/><path d="M20.5 3.5l-9 9-.8 3.3 3.3-.8 9-9z" fill="#fb8c00" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
);
/** もういちど（筆） */
export const BRUSH_ICON = wrap(
  '<path d="M20 3.5l-9.5 9.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M10.5 13c-2.5-.5-4.5 1.2-4.5 3.5 0 1.6-1 2.6-2.5 3 3 1.2 8 .6 8-3.5 0-1.1-.4-2.5-1-3z" fill="currentColor"/>',
);
/** おわり（家） */
export const HOME_ICON = wrap(
  '<path d="M3.5 11.5L12 4l8.5 7.5M6 10.5V20h12v-9.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><rect x="10" y="14" width="4" height="6" fill="currentColor"/>',
);
/** うみ（波） */
export const SEA_ICON = wrap(
  '<rect width="24" height="24" rx="4" fill="#bde6ff"/><path d="M1 12c2.5-3 4.5-3 7 0s4.5 3 7 0 4.5-3 7 0v10H1z" fill="#1e88e5"/><path d="M1 17c2.5-3 4.5-3 7 0s4.5 3 7 0 4.5-3 7 0v5H1z" fill="#1565c0"/>',
);
/** そら（雲） */
export const SKY_ICON = wrap(
  '<rect width="24" height="24" rx="4" fill="#9bd4ff"/><path d="M7 18a4 4 0 010-8 5 5 0 019.5-1A4.5 4.5 0 0117 18z" fill="#fff"/>',
);
/** のはら（草と丘） */
export const FIELD_ICON = wrap(
  '<rect width="24" height="24" rx="4" fill="#c9ecff"/><path d="M0 24V17c4-4 9-4 13 0 3-2 8-2 11 1v6z" fill="#7bc46a"/><path d="M6 24l1-5M9 24l-.5-4M17 24l1-5M20 24l-1-4" stroke="#2e7d32" stroke-width="1.4" stroke-linecap="round"/>',
);
