// Rivano Realty vector brand marks. Paths follow the official logo
// (public/images/rivano-logo-full.webp, 1536×1024): R monogram, roofline,
// chimney, window and leaf. Animation lives in style.css (.brand-mark).

const construction = `
<path class="bp bp-stem" d="M568 228V492"/>
<path class="bp bp-bowl" d="M548 228H640C722 228 766 262 766 300C766 344 716 366 636 366H588"/>
<path class="bp bp-leg" d="M506 492C586 404 672 364 744 400C806 432 840 486 930 492"/>
<path class="bp bp-roof gold" d="M760 282L812 218L998 376"/>
<path class="bp bp-chimney gold" d="M916 296V264H948V324"/>
<path class="bp bp-window gold" d="M802 333H858V389H802ZM830 333V389M802 361H858"/>
<path class="bp bp-leaf" d="M930 492C978 472 1010 432 1040 386M968 466C946 438 948 414 968 404C984 424 982 450 968 466ZM1004 430C996 402 1006 382 1030 376C1032 404 1022 424 1004 430ZM1000 478C1018 462 1040 458 1062 470C1044 486 1022 488 1000 478Z"/>`;

// Compact animated mark for success pages and page transitions.
export function brandMark(className = '') {
  return `<svg class="brand-mark ${className}" viewBox="480 190 620 330" aria-hidden="true" focusable="false">${construction}</svg>`;
}
