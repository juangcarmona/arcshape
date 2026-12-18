import { UML_FONT, UML_LINE_HEIGHT } from "./uml-component-notation.mjs";
import puppeteer from "puppeteer";
import { getPuppeteerLaunchOptions } from "./browser-options.mjs";

const cache = new Map();

// Measure the same SVG font used by the renderer before layout. ELK receives
// bounds, never responsibility for measuring or interpreting labels.
export async function measureSvgLabels(labels) {
  const key = JSON.stringify([UML_FONT, UML_LINE_HEIGHT, labels]);
  if (cache.has(key)) return cache.get(key);
  const pending = (async () => {
    const browser = await puppeteer.launch({
      ...getPuppeteerLaunchOptions(),
      headless: true,
    });
    try {
      const page = await browser.newPage();
      await page.setContent(
        '<svg xmlns="http://www.w3.org/2000/svg"><text id="measure"></text></svg>',
      );
      return await page.evaluate(
        ({ labels, font, lineHeight }) => {
          const text = document.getElementById("measure");
          text.style.font = font;
          const bounds = (value) => {
            text.textContent = value;
            const { x, y, width, height } = text.getBBox();
            return { x, y, width, height };
          };
          const sample = bounds("Ag");
          return labels.map((label) => {
            const lines = [];
            let line = "";
            for (const word of label.split(/\s+/)) {
              const candidate = line ? line + " " + word : word;
              if (line && bounds(candidate).width > 190) {
                lines.push(line);
                line = word;
              } else line = candidate;
              if (bounds(line).width > 190) {
                let fragment = "";
                for (const char of Array.from(line)) {
                  if (fragment && bounds(fragment + char).width > 190) {
                    lines.push(fragment);
                    fragment = "";
                  }
                  fragment += char;
                }
                line = fragment;
              }
            }
            if (line) lines.push(line);
            const boxes = lines.map(bounds);
            return {
              lines,
              width: Math.max(0, ...boxes.map((box) => box.width)),
              ascent: Math.max(-sample.y, ...boxes.map((box) => -box.y)),
              descent: Math.max(0, ...boxes.map((box) => box.y + box.height)),
              lineHeight,
            };
          });
        },
        { labels, font: UML_FONT, lineHeight: UML_LINE_HEIGHT },
      );
    } finally {
      await browser.close();
    }
  })();
  cache.set(key, pending);
  try {
    return await pending;
  } catch (error) {
    cache.delete(key);
    throw error;
  }
}
