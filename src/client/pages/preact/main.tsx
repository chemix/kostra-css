import { render } from "preact";
import { Showcase } from "./showcase";

/**
 * Client entry of the Preact showcase: mounts `Showcase` (see
 * `showcase.tsx`) into `#root`. All markup lives in the side-effect-free
 * `showcase.tsx`; this file is the only place that touches the DOM.
 */

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
render(<Showcase />, root);
