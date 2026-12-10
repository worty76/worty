/**
 * Curated retro palettes for the Studio '95 style.
 *
 * On every visit one palette is picked at random and its seven colors are shuffled
 * onto the seven category slots (--rc1 … --rc7), so the navbar tabs, article rows and
 * card strips get a different, era-appropriate rainbow each time. The window, text and
 * menu bar stay cream/ink, so legibility never depends on the palette.
 *
 * Each color is [background, text]. Text is ink (#1f1a17) or white, whichever passes
 * WCAG AA (4.5:1) against the background; a few historical shades were nudged slightly
 * to reach it. `desktop` is the background behind the window.
 */
export interface RetroPalette {
  id: string;
  name: string;
  year: string;
  desktop: string;
  colors: [string, string][];
}

export const RETRO_PALETTES: RetroPalette[] = [
  {
    id: "studio95",
    name: "Studio '95",
    year: "1995",
    desktop: "#257da3",
    colors: [
      ["#a16374", "#ffffff"],
      ["#dc8a74", "#1f1a17"],
      ["#e8a54a", "#1f1a17"],
      ["#679ba6", "#1f1a17"],
      ["#367d9a", "#ffffff"],
      ["#3f768b", "#ffffff"],
      ["#9886ae", "#1f1a17"],
    ],
  },
  {
    id: "apple77",
    name: "Apple Rainbow",
    year: "1977",
    desktop: "#5b5b9a",
    colors: [
      ["#61bb46", "#1f1a17"],
      ["#fdb827", "#1f1a17"],
      ["#f5821f", "#1f1a17"],
      ["#dd2e32", "#ffffff"],
      ["#963d97", "#ffffff"],
      ["#009ddc", "#1f1a17"],
      ["#c9bfa6", "#1f1a17"],
    ],
  },
  {
    id: "imac98",
    name: "iMac G3 Flavors",
    year: "1998",
    desktop: "#1f7f96",
    colors: [
      ["#0095b6", "#1f1a17"],
      ["#e35358", "#1f1a17"],
      ["#7ac143", "#1f1a17"],
      ["#6e3b8e", "#ffffff"],
      ["#f39237", "#1f1a17"],
      ["#3a6ea5", "#ffffff"],
      ["#8a8d8f", "#1f1a17"],
    ],
  },
  {
    id: "win31",
    name: "Windows 3.1",
    year: "1992",
    desktop: "#008080",
    colors: [
      ["#000080", "#ffffff"],
      ["#800000", "#ffffff"],
      ["#767600", "#ffffff"],
      ["#800080", "#ffffff"],
      ["#008000", "#ffffff"],
      ["#c0c0c0", "#1f1a17"],
      ["#008080", "#ffffff"],
    ],
  },
  {
    id: "memphis86",
    name: "Memphis Milano",
    year: "1986",
    desktop: "#1b9aaa",
    colors: [
      ["#ff6f91", "#1f1a17"],
      ["#ffc75f", "#1f1a17"],
      ["#00c9a7", "#1f1a17"],
      ["#845ec2", "#ffffff"],
      ["#2c73d2", "#ffffff"],
      ["#f9f871", "#1f1a17"],
      ["#ff9671", "#1f1a17"],
    ],
  },
  {
    id: "kodachrome74",
    name: "Kodachrome",
    year: "1974",
    desktop: "#6b4f3a",
    colors: [
      ["#d9a441", "#1f1a17"],
      ["#c45037", "#ffffff"],
      ["#7d8b3a", "#1f1a17"],
      ["#2f7f79", "#ffffff"],
      ["#8b5a2b", "#ffffff"],
      ["#c97c7c", "#1f1a17"],
      ["#4a6fa5", "#ffffff"],
    ],
  },
  {
    id: "miami84",
    name: "Miami Nights",
    year: "1984",
    desktop: "#2b1b54",
    colors: [
      ["#ff71ce", "#1f1a17"],
      ["#01cdfe", "#1f1a17"],
      ["#05ffa1", "#1f1a17"],
      ["#b967ff", "#1f1a17"],
      ["#fffb96", "#1f1a17"],
      ["#ff9e5e", "#1f1a17"],
      ["#3d5afe", "#ffffff"],
    ],
  },
];

/**
 * Inline script for <head>: runs before first paint.
 * 1. Style: 50/50 coin flip per visit (tab session), unless the visitor already
 *    picked or was assigned one in this session.
 * 2. Palette: random palette + shuffled slot order on every page load.
 */
export function retroBootScript(): string {
  const data = JSON.stringify(RETRO_PALETTES.map((p) => [p.name + " \u00b7 " + p.year, p.desktop, p.colors]));
  return `(function(){var d=document.documentElement;try{var s=null;try{s=sessionStorage.getItem("style-preference")}catch(e){}if(s!=="studio95"&&s!=="manga"){s=Math.random()<0.5?"studio95":"manga";try{sessionStorage.setItem("style-preference",s)}catch(e){}}if(s==="studio95")d.setAttribute("data-style","studio95");var P=${data};var p=P[Math.floor(Math.random()*P.length)];var c=p[2].slice();for(var i=c.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=c[i];c[i]=c[j];c[j]=t}var v=":root{--rc-desktop:"+p[1]+";--rc-name:"+JSON.stringify(p[0])+";";for(var k=0;k<c.length;k++){v+="--rc"+(k+1)+"-bg:"+c[k][0]+";--rc"+(k+1)+"-fg:"+c[k][1]+";"}var el=document.createElement("style");el.id="retro-palette";el.textContent=v+"}";document.head.appendChild(el)}catch(e){}})();`;
}
