/** The size of a shared story, a phone screen in portrait. */
export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;
/** The slide is laid out at half size, as on a phone, and printed twice as sharp. */
export const STAGE_WIDTH = STORY_WIDTH / 2;
export const STAGE_HEIGHT = STORY_HEIGHT / 2;

/** Only these faces carry the letters of the app; the rest would only weigh. */
const EMBEDDED_FONT = /anybody-latin(-ext)?-wdth-normal/;

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Cannot read'));
    reader.readAsDataURL(blob);
  });
}

async function embedFonts(rule: CSSFontFaceRule, base: string) {
  const urls = [...rule.cssText.matchAll(/url\("?([^")]+)"?\)/g)];
  const file = urls.find(([, url]) => url && EMBEDDED_FONT.test(url));
  if (!file?.[1]) {
    return '';
  }
  const response = await fetch(new URL(file[1], base));
  const data = await readAsDataUrl(await response.blob());
  return rule.cssText.replace(
    /src:[^;]+;/,
    `src: url("${data}") format("woff2");`,
  );
}

function rulesOf(sheet: CSSStyleSheet): CSSRule[] {
  try {
    return [...sheet.cssRules];
  } catch {
    // A sheet from another origin keeps its rules to itself.
    return [];
  }
}

async function pageCss(): Promise<string> {
  const parts = await Promise.all(
    [...document.styleSheets].flatMap((sheet) =>
      rulesOf(sheet).map((rule) =>
        rule instanceof CSSFontFaceRule
          ? embedFonts(rule, sheet.href ?? location.href)
          : Promise.resolve(rule.cssText),
      ),
    ),
  );
  return parts.join('\n');
}

/**
 * The page sets its tokens and type on `html` and `body`, which a picture does
 * not have; the root of the picture takes them over as they are right now.
 */
function rootCss(css: string): string {
  const html = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const names = new Set(css.match(/--[\w-]+(?=\s*:)/g));
  // An empty value would beat the fallback of var(), so unset tokens stay out.
  const tokens = [...names]
    .map((name) => [name, html.getPropertyValue(name).trim()])
    .filter(([, value]) => value !== '')
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ');
  return `.export-root { ${tokens} color-scheme: ${html.colorScheme};
    font-family: ${body.fontFamily}; line-height: ${body.lineHeight};
    color: ${body.color}; width: ${STAGE_WIDTH}px; height: ${STAGE_HEIGHT}px; }`;
}

/** Nothing moves in a picture except what the time of the frame says. */
function frameCss(printed: number): string {
  return `.export-root *, .export-root *::before, .export-root *::after {
    animation: none !important; transition: none !important; }
  .export-root .print { clip-path: inset(0 ${(1 - printed) * 100}% 0 0); }
  .export-root button { visibility: hidden; }`;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = source;
  return image.decode().then(() => image);
}

export interface Snapshotter {
  /** Prints the element, as it is now, over the whole canvas. */
  print: (
    element: Element,
    canvas: HTMLCanvasElement,
    printed: number,
  ) => Promise<void>;
}

/** Reads the styles and fonts of the page once, for many pictures. */
export async function createSnapshotter(): Promise<Snapshotter> {
  const css = await pageCss();
  const base = `${css}\n${rootCss(css)}`;
  const serializer = new XMLSerializer();
  return {
    async print(element, canvas, printed) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${STORY_WIDTH}" height="${STORY_HEIGHT}" viewBox="0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}"><style><![CDATA[${base}\n${frameCss(printed)}]]></style><foreignObject width="100%" height="100%">${serializer.serializeToString(element)}</foreignObject></svg>`;
      const image = await loadImage(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
      );
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('The canvas has no 2d context');
      }
      canvas.width = STORY_WIDTH;
      canvas.height = STORY_HEIGHT;
      ctx.drawImage(image, 0, 0, STORY_WIDTH, STORY_HEIGHT);
    },
  };
}
