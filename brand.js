// Rivano Realty vector brand marks. Paths follow the official logo
// (public/images/rivano-logo-full.webp, 1536×1024): R monogram, roofline,
// chimney, window and leaf. Animation lives in style.css (.brand-intro, .brand-mark).

const construction = `
<path class="bp bp-stem" d="M568 228V492"/>
<path class="bp bp-bowl" d="M548 228H640C722 228 766 262 766 300C766 344 716 366 636 366H588"/>
<path class="bp bp-leg" d="M506 492C586 404 672 364 744 400C806 432 840 486 930 492"/>
<path class="bp bp-roof gold" d="M760 282L812 218L998 376"/>
<path class="bp bp-chimney gold" d="M916 296V264H948V324"/>
<path class="bp bp-window gold" d="M802 333H858V389H802ZM830 333V389M802 361H858"/>
<path class="bp bp-leaf" d="M930 492C978 472 1010 432 1040 386M968 466C946 438 948 414 968 404C984 424 982 450 968 466ZM1004 430C996 402 1006 382 1030 376C1032 404 1022 424 1004 430ZM1000 478C1018 462 1040 458 1062 470C1044 486 1022 488 1000 478Z"/>`;

const grid = `
<g class="blueprint">
  <path d="M380 228H1160"/><path d="M380 366H1160"/><path d="M380 492H1160"/>
  <path d="M568 150V560"/><path d="M812 150V560"/><path d="M998 150V560"/>
  <circle cx="812" cy="360" r="210"/>
  <path d="M600 560L1040 150" class="diag"/>
</g>`;

export function brandIntro() {
  const letters = (word, cls, step, y) => [...word].map((ch, i) =>
    `<text class="${cls} l${i}" x="${812 + (i - (word.length - 1) / 2) * step}" y="${y}" text-anchor="middle">${ch}</text>`).join('');
  return `<div class="brand-intro" aria-hidden="true"><div class="brand-intro-mark">
<svg viewBox="380 160 864 580" role="presentation" focusable="false">
<defs>
  <clipPath id="intro-monogram"><rect x="480" y="190" width="600" height="330"/></clipPath>
  <linearGradient id="intro-sweep" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#fff7e6" stop-opacity="0"/><stop offset=".5" stop-color="#fff7e6" stop-opacity=".85"/><stop offset="1" stop-color="#fff7e6" stop-opacity="0"/>
  </linearGradient>
</defs>
${grid}
<g class="construction">${construction}</g>
<g clip-path="url(#intro-monogram)">
  <image class="intro-logo" href="/images/rivano-logo-full.webp" x="0" y="0" width="1536" height="1024"/>
  <rect class="intro-sweep" x="380" y="190" width="160" height="330" fill="url(#intro-sweep)"/>
</g>
<g class="wordmark">${letters('RIVANO', 'wm', 118, 650)}</g>
<g class="wordmark-sub"><path class="wm-rule" d="M486 698H616M1008 698H1138"/>${letters('REALTY', 'wm-sub', 62, 716)}</g>
</svg></div></div>`;
}

// Compact animated mark for success pages and page transitions.
export function brandMark(className = '') {
  return `<svg class="brand-mark ${className}" viewBox="480 190 620 330" aria-hidden="true" focusable="false">${construction}</svg>`;
}
