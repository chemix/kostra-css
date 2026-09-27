// Build-time render of the /preact showcase (TASK-006). `scripts/build.ts`
// injects this string into the page's #root, so production /preact is static
// HTML rendered from the same Preact components the dev server mounts live
// via main.tsx — no Preact runtime ships.
import { renderToString } from "preact-render-to-string";

import { Showcase } from "../src/client/pages/preact/showcase.tsx";

export function renderShowcase(): string {
  return renderToString(<Showcase />);
}
