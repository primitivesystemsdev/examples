import { createElement as h } from "react";
import { render } from "takumi-js";

export async function renderCards({ series, title, details }) {
  async function draw(width, height) {
    const card = h(
      "div",
      { tw: "flex flex-col justify-between w-full h-full bg-zinc-950 text-white p-20" },
      h("div", { tw: "text-4xl text-lime-300" }, series),
      h("div", { tw: "text-9xl font-bold tracking-tight" }, title),
      h("div", { tw: "text-4xl" }, details),
    );
    const bytes = await render(card, { width, height, format: "webp", emoji: false });
    return Buffer.from(bytes).toString("base64");
  }

  return { wide: await draw(1200, 630), square: await draw(1080, 1080) };
}
