import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

function luminance(token: string) {
  const hex = css.match(new RegExp("--color-" + token + ": #([a-f0-9]{6});"))?.[1];
  if (!hex) throw new Error("Missing color token " + token);
  const [r,g,b] = [0,2,4].map(i => {
    const c = parseInt(hex.slice(i,i+2),16) / 255;
    return c <= .04045 ? c / 12.92 : ((c+.055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}

it.each([
  ["coffee","cream",4.5], ["coffee","butter",4.5], ["coffee","sage",4.5],
  ["coffee","petal",4.5], ["coffee","peach",4.5], ["coffee","lavender",4.5],
  ["action","vanilla",4.5], ["error","cream",4.5], ["muted","cream",4.5],
  ["focus","cream",3], ["focus","butter",3], ["control","cream",3],
  ["success","line",3],
] as const)("%s on %s meets contrast %s", (fg,bg,minimum) => {
  expect((luminance(bg)+.05)/(luminance(fg)+.05)).toBeGreaterThanOrEqual(minimum);
});
