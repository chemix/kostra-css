import type { ComponentChildren, JSX } from "preact";

/**
 * Showcase of the kostra design system in Preact.
 *
 * Renders exactly the same markup and the same CSS classes as the /html
 * page — only the syntax differs (`class` → `className`? No, Preact
 * handles both; here we use JSX `class` to match native HTML).
 *
 * This module is side-effect free on purpose: it only defines components
 * and data, never touches `document`. The client entry (`main.tsx`) mounts
 * it, and the build imports it to prerender the page without a DOM.
 *
 * Migrating to React = `package.json` alias `"react": "preact/compat"`.
 */

type SectionProps = {
  id: string;
  title: string;
  hint?: ComponentChildren;
  children: ComponentChildren;
};

function Section({ id, title, hint, children }: SectionProps) {
  return (
    <section class="ds-section" id={id}>
      <h2>{title}</h2>
      {hint && <p class="ds-section__hint">{hint}</p>}
      {children}
    </section>
  );
}

function Block({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div class="ds-block">
      <p class="ds-block__label">{label}</p>
      {children}
    </div>
  );
}

type ColorToken = { name: string; value: string; note: string };
const colorTokens: ColorToken[] = [
  { name: "--background", value: "#f4f4f2", note: "App background" },
  { name: "--card", value: "#fbfbfa", note: "Cards, panels" },
  { name: "--muted", value: "#f0f0ed", note: "Muted bg, inset" },
  { name: "--border", value: "#c8c8c2", note: "Default border" },
  { name: "--border-soft", value: "#deded9", note: "Subtle border" },
  { name: "--foreground", value: "#171a1f", note: "Primary text" },
  { name: "--muted-foreground", value: "#626760", note: "Secondary text" },
  { name: "--primary", value: "#2458a6", note: "Primary action, links" },
  { name: "--secondary", value: "= --muted", note: "Secondary action bg" },
  {
    name: "--secondary-foreground",
    value: "= --foreground",
    note: "Text on secondary",
  },
  { name: "--accent", value: "#e7eefb", note: "Subtle fill, hover" },
  { name: "--destructive", value: "#b42318", note: "Errors" },
  { name: "--success", value: "#16803c", note: "Connected" },
  { name: "--warning", value: "#a15c00", note: "Connecting / warn" },
];

type ScaleToken = { name: string; value: string; note: string };
const radiusTokens: ScaleToken[] = [
  { name: "--radius-xs", value: "4px", note: "kbd, code, tiny chips" },
  { name: "--radius-sm", value: "6px", note: "buttons, inputs" },
  { name: "--radius", value: "8px", note: "panels, dropdowns" },
  { name: "--radius-lg", value: "14px", note: "large floating panel" },
  { name: "--radius-pill", value: "999px", note: "pill, tag, dot" },
];

const shadowTokens: Array<{ name: string; note: string }> = [
  { name: "--shadow-sm", note: "Outline button at rest" },
  { name: "--shadow-md", note: "Filled button" },
  { name: "--shadow-lg", note: "Dropdown popup" },
];

const statusStates: Array<{ key: string; label: string }> = [
  { key: "idle", label: "Idle" },
  { key: "connecting", label: "Connecting…" },
  { key: "connected", label: "Connected" },
  { key: "disconnected", label: "Disconnected" },
  { key: "error", label: "Error" },
];

/** Rows for the datagrid demo: time, method, path, status, duration. */
const requestLog: Array<[string, string, string, string, string]> = [
  ["09:41:02", "GET", "/healthz", "200", "2 ms"],
  ["09:41:07", "GET", "/api/sessions", "200", "38 ms"],
  ["09:41:11", "POST", "/api/sessions", "201", "54 ms"],
  ["09:41:19", "GET", "/api/sessions/8f31", "200", "21 ms"],
  ["09:41:23", "PATCH", "/api/sessions/8f31", "200", "47 ms"],
  ["09:41:30", "GET", "/api/metrics?range=1h", "200", "112 ms"],
  ["09:41:34", "DELETE", "/api/sessions/2c77", "204", "33 ms"],
  ["09:41:41", "GET", "/api/logs?tail=50", "200", "89 ms"],
  ["09:41:48", "POST", "/api/deploy", "202", "641 ms"],
  ["09:41:52", "GET", "/api/deploy/status", "200", "18 ms"],
  ["09:41:57", "GET", "/api/deploy/status", "200", "17 ms"],
  ["09:42:03", "GET", "/healthz", "200", "2 ms"],
];

const iconProps: JSX.SVGAttributes<SVGSVGElement> = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 2,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  "aria-hidden": "true",
};

function IconPlus() {
  return (
    <svg {...iconProps}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconRefresh() {
  return (
    <svg {...iconProps}>
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  );
}

const toc: Array<[string, string]> = [
  ["colors", "Colors"],
  ["radii", "Radii"],
  ["shadows", "Shadows"],
  ["typography", "Typography"],
  ["buttons", "Buttons"],
  ["inputs", "Inputs"],
  ["form-controls", "Form controls"],
  ["status", "Status"],
  ["menu", "Menu"],
  ["dialog", "Dialog"],
  ["badges", "Badges"],
  ["card", "Card"],
  ["table", "Table"],
];

export function Showcase() {
  return (
    <div class="ds-page">
      <header class="ds-header">
        <h1>kostra — Preact showcase</h1>
        <p>
          The same design system via Preact. Same classes, same layout —
          just JSX instead of static HTML. <a href="../">← back to intro</a>
          {" · "}<a href="../html">/html</a>
          {" · "}<a href="../plugins">/plugins</a>
          {" · "}<a href="../palettes">/palettes</a>
        </p>
        <ul class="ds-toc">
          {toc.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ul>
      </header>

      <Section
        id="colors"
        title="Colors"
        hint={
          <>
            CSS custom properties from a single <code>:root</code> block. Every
            color is one <code>{"light-dark(<light>, <dark>)"}</code> pair —
            there is no separate dark block to keep in sync — and{" "}
            <code>color-scheme</code> is <code>light dark</code>, so a chip
            resolves to whichever half your system asks for while the hex
            printed beside it is always the light one. The lone exception is{" "}
            <code>--select-chevron</code>: a data URI cannot read a custom
            property, so it is derived from{" "}
            <code>--select-chevron-color</code> and its dark half is the one{" "}
            <code>prefers-color-scheme</code> override left in the file.
          </>
        }
      >
        <div class="ds-swatches">
          {colorTokens.map((token) => (
            <div class="ds-swatch" key={token.name}>
              <div
                class="ds-swatch__chip"
                style={{ background: `var(${token.name})` }}
              />
              <div class="ds-swatch__meta">
                <div class="ds-swatch__name">{token.name}</div>
                <div class="ds-swatch__value">
                  {token.value} · {token.note}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="radii"
        title="Radii"
        hint="A five-step scale from internal detail to pill."
      >
        <div class="ds-stage ds-row">
          {radiusTokens.map((token) => (
            <div class="ds-scale" key={token.name}>
              <div
                class="ds-scale__chip"
                style={{ borderRadius: `var(${token.name})` }}
              />
              <div>
                <div class="ds-swatch__name">{token.name}</div>
                <div class="ds-swatch__value">
                  {token.value} · {token.note}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="shadows"
        title="Shadows"
        hint="Three levels of elevation — from a subtle outline button to a raised dropdown."
      >
        <div class="ds-stage ds-row">
          {shadowTokens.map((token) => (
            <div class="ds-scale" key={token.name}>
              <div
                class="ds-scale__chip ds-scale__chip--neutral"
                style={{
                  boxShadow: `var(${token.name})`,
                  borderRadius: "var(--radius)",
                }}
              />
              <div>
                <div class="ds-swatch__name">{token.name}</div>
                <div class="ds-swatch__value">{token.note}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="typography"
        title="Typography"
        hint={
          <>
            Font stacks <code>--font-sans</code> and <code>--font-mono</code>,
            inline code and keys.
          </>
        }
      >
        <div class="ds-stage ds-grid">
          <Block label="--font-sans">
            <p
              style={{
                margin: 0,
                fontFamily: "var(--font-sans)",
                fontSize: "0.95rem",
              }}
            >
              Sans-serif: interface, labels, buttons. The quick brown fox
              jumps over the lazy dog. 0123456789.
            </p>
          </Block>
          <Block label="--font-mono">
            <p
              style={{
                margin: 0,
                fontFamily: "var(--font-mono)",
                fontSize: "0.95rem",
              }}
            >
              ui-monospace: <code>code</code>, <code>.kbd</code>, IDs.
              fn() =&gt; 42;
            </p>
          </Block>
          <Block label="Keys (.kbd)">
            <p style={{ margin: 0 }}>
              <kbd class="kbd">Ctrl</kbd> + <kbd class="kbd">K</kbd> opens the
              command palette, <kbd class="kbd">Esc</kbd> closes it.
            </p>
          </Block>
        </div>
      </Section>

      <Section
        id="buttons"
        title="Buttons"
        hint={
          <>
            The <code>.btn</code> component, inspired by shadcn/ui — 6 variants,
            sm/default/lg sizes, icon buttons and Button Group.
          </>
        }
      >
        <div class="ds-stage">
          <Block label="Variants">
            <div class="ds-row">
              <button class="btn btn--default" type="button">Default</button>
              <button class="btn btn--secondary" type="button">Secondary</button>
              <button class="btn btn--destructive" type="button">Destructive</button>
              <button class="btn btn--outline" type="button">Outline</button>
              <button class="btn btn--ghost" type="button">Ghost</button>
              <button class="btn btn--link" type="button">Link</button>
            </div>
          </Block>

          <Block label="Sizes">
            <div class="ds-row" style={{ alignItems: "center" }}>
              <button class="btn btn--outline btn--sm" type="button">Small</button>
              <button class="btn btn--outline" type="button">Default</button>
              <button class="btn btn--outline btn--lg" type="button">Large</button>
            </div>
          </Block>

          <Block label="With icon">
            <div class="ds-row" style={{ alignItems: "center" }}>
              <button class="btn btn--default" type="button">
                <IconPlus />
                New record
              </button>
              <button class="btn btn--outline" type="button">
                <IconRefresh />
                Refresh
              </button>
            </div>
          </Block>

          <Block label="Icon only">
            <div class="ds-row" style={{ alignItems: "center" }}>
              <button class="btn btn--outline btn--icon btn--sm" type="button" aria-label="Refresh">
                <IconRefresh />
              </button>
              <button class="btn btn--outline btn--icon" type="button" aria-label="Refresh">
                <IconRefresh />
              </button>
              <button class="btn btn--default btn--icon" type="button" aria-label="Add">
                <IconPlus />
              </button>
              <button class="btn btn--default btn--icon btn--lg" type="button" aria-label="Add">
                <IconPlus />
              </button>
            </div>
          </Block>

          <Block label="Disabled">
            <div class="ds-row">
              <button class="btn btn--default" type="button" disabled>Default</button>
              <button class="btn btn--outline" type="button" disabled>Outline</button>
              <button class="btn btn--ghost" type="button" disabled>Ghost</button>
            </div>
          </Block>

          <Block label="Button group — adjacent buttons share an edge">
            <div class="ds-row">
              <div class="btn-group" role="group" aria-label="Range">
                <button class="btn btn--outline" type="button">Day</button>
                <button class="btn btn--outline" type="button">Week</button>
                <button class="btn btn--outline" type="button">Month</button>
              </div>
            </div>
          </Block>

          <Block label="Toolbar — ghost buttons with separators">
            <div class="ds-row">
              <div class="btn-group" role="group" aria-label="Tools">
                <button class="btn btn--ghost btn--sm" type="button">Copy</button>
                <span class="btn-group__separator" aria-hidden />
                <button class="btn btn--ghost btn--sm" type="button">Paste</button>
                <span class="btn-group__separator" aria-hidden />
                <button class="btn btn--ghost btn--sm" type="button">Clear</button>
              </div>
            </div>
          </Block>

          <Block label="Vertical group">
            <div class="ds-row">
              <div class="btn-group btn-group--vertical" role="group" aria-label="Navigation">
                <button class="btn btn--outline" type="button">Top</button>
                <button class="btn btn--outline" type="button">Middle</button>
                <button class="btn btn--outline" type="button">Bottom</button>
              </div>
            </div>
          </Block>
        </div>
      </Section>

      <Section
        id="inputs"
        title="Inputs"
        hint={
          <>
            The <code>.input</code> component — slim border, accent focus ring.
            Sizes sm / default / lg.
          </>
        }
      >
        <div class="ds-stage ds-grid" style={{ maxWidth: "32rem" }}>
          <Block label="Small">
            <input class="input input--sm" placeholder="Small input" />
          </Block>
          <Block label="Default">
            <input class="input" placeholder="Default input" />
          </Block>
          <Block label="Large">
            <input class="input input--lg" placeholder="Large input" />
          </Block>
          <Block label="Disabled">
            <input class="input" placeholder="Disabled" disabled />
          </Block>
        </div>
      </Section>

      <Section
        id="form-controls"
        title="Form controls"
        hint={
          <>
            <code>.select</code> and <code>.textarea</code> — visual twins of{" "}
            <code>.input</code> over native elements. Select replaces the native
            arrow with a chevron from a token, textarea grows with its content via{" "}
            <code>field-sizing: content</code> (progressive enhancement).
          </>
        }
      >
        <div class="ds-stage ds-grid" style={{ maxWidth: "32rem" }}>
          <Block label="Select — small">
            <select class="select select--sm" aria-label="Environment (small)">
              <option>Production</option>
              <option>Staging</option>
              <option>Development</option>
            </select>
          </Block>
          <Block label="Select — default">
            <select class="select" aria-label="Environment (default)">
              <option>Production</option>
              <option>Staging</option>
              <option>Development</option>
            </select>
          </Block>
          <Block label="Select — large">
            <select class="select select--lg" aria-label="Environment (large)">
              <option>Production</option>
              <option>Staging</option>
              <option>Development</option>
            </select>
          </Block>
          <Block label="Select — disabled">
            <select class="select" aria-label="Environment (disabled)" disabled>
              <option>Production</option>
            </select>
          </Block>
          <Block label="Textarea">
            <textarea class="textarea" placeholder="Deployment note…" />
          </Block>
          <Block label="Textarea — disabled">
            <textarea class="textarea" placeholder="Disabled" disabled />
          </Block>
        </div>
      </Section>

      <Section
        id="status"
        title="Status indicators"
        hint={
          <>
            Status dot. <code>connecting</code> additionally pulses via{" "}
            <code>@keyframes kostra-pulse</code> (off under{" "}
            <code>prefers-reduced-motion: reduce</code>). <code>dot--ok</code> and{" "}
            <code>dot--danger</code> are aliases for <code>connected</code> and{" "}
            <code>error</code>.
          </>
        }
      >
        <div class="ds-stage ds-grid ds-grid--gap-sm">
          {statusStates.map((state) => (
            <span class="status" key={state.key}>
              <span class={`dot dot--${state.key}`} aria-hidden />
              <span>{state.label}</span>
            </span>
          ))}
        </div>
      </Section>

      <Section
        id="menu"
        title="Dropdown menu"
        hint={
          <>
            Built on native <code>&lt;details&gt;</code> /{" "}
            <code>&lt;summary&gt;</code> — no JS to open it. The inner{" "}
            <code>.btn</code> behaves as a menu row.
          </>
        }
      >
        <div class="ds-stage">
          <div class="ds-popup-host">
            <details class="menu" open>
              <summary>Options ⋮</summary>
              <div class="menu__popup" role="menu">
                <button class="btn btn--ghost" type="button" role="menuitem">
                  Reconnect
                </button>
                <button class="btn btn--ghost" type="button" role="menuitem">
                  Settings
                </button>
                <button
                  class="btn btn--ghost"
                  type="button"
                  role="menuitem"
                  disabled
                >
                  Disabled action
                </button>
              </div>
            </details>
          </div>
        </div>
      </Section>

      <Section
        id="dialog"
        title="Dialog"
        hint={
          <>
            Native <code>&lt;dialog&gt;</code> — opened via{" "}
            <code>showModal()</code>, closed via{" "}
            <code>&lt;form method="dialog"&gt;</code>. Kostra ships only the CSS;
            the trigger button below has a one-line open handler.
          </>
        }
      >
        <div class="ds-stage">
          <button
            class="btn btn--outline"
            type="button"
            data-dialog-open="demo-dialog"
            onClick={() =>
              (document.getElementById("demo-dialog") as HTMLDialogElement)
                .showModal()
            }
          >
            Open dialog
          </button>
          <dialog class="dialog" id="demo-dialog">
            <h3 style={{ margin: 0 }}>Restart the server?</h3>
            <p style={{ margin: 0, color: "var(--muted-foreground)" }}>
              Active sessions will be disconnected. The server comes back
              up within a few seconds.
            </p>
            <form method="dialog" class="dialog__footer">
              <button class="btn btn--outline" value="cancel">Cancel</button>
              <button class="btn btn--default" value="restart">Restart</button>
            </form>
          </dialog>
        </div>
      </Section>

      <Section
        id="badges"
        title="Badges"
        hint="Pill chips for states and categories."
      >
        <div class="ds-stage ds-row">
          <span class="badge badge--default">Default</span>
          <span class="badge badge--secondary">Secondary</span>
          <span class="badge badge--outline">Outline</span>
          <span class="badge badge--destructive">Destructive</span>
          <span class="badge badge--success">Success</span>
        </div>
      </Section>

      <Section
        id="card"
        title="Card"
        hint={
          <>
            A container for a group of content. A bare card manages the vertical
            rhythm of its direct children on its own; the <code>.card__*</code>{" "}
            anatomy (shadcn CardHeader / CardTitle / CardDescription / CardAction /
            CardFooter)
            is an optional layer. There is no CardContent equivalent —
            content is a direct child of the card.
          </>
        }
      >
        <div class="ds-stage">
          <Block label="Bare card (direct-children rhythm)">
            <div class="card" style={{ maxWidth: "28rem" }}>
              <h3 style={{ margin: 0 }}>Connect a terminal</h3>
              <p style={{ margin: 0, color: "var(--muted-foreground)" }}>
                You'll find the token in the server's <code>.env</code> file.
              </p>
              <input class="input input--lg" type="password" placeholder="TOKEN" />
              <button class="btn btn--default" type="button">Connect</button>
            </div>
          </Block>

          <Block label="Full anatomy (.card__header … .card__footer)">
            <div class="card" style={{ maxWidth: "28rem" }}>
              <div class="card__header">
                <h3 class="card__title">Production database</h3>
                <p class="card__description">Primary PostgreSQL cluster, eu-central.</p>
                <button class="btn btn--ghost btn--icon card__action" type="button" aria-label="Options">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="5" r="1" />
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="12" cy="19" r="1" />
                  </svg>
                </button>
              </div>
              <p style={{ margin: 0 }}>
                The last backup ran 2 hours ago. Replication to the
                standby node is running with no lag.
              </p>
              <span class="status">
                <span class="dot dot--connected" aria-hidden /> primary online
              </span>
              <div class="card__footer">
                <button class="btn btn--outline btn--sm" type="button">Backups</button>
                <button class="btn btn--default btn--sm" type="button">Open console</button>
              </div>
            </div>
          </Block>
        </div>
      </Section>

      <Section
        id="table"
        title="Table"
        hint={
          <>
            <code>.table</code> — a reading table over native{" "}
            <code>&lt;table&gt;</code>: no frame, no zebra striping, just bottom
            rules and row hover. <code>.table--grid</code> (kostra extension)
            tightens the grid for application data — mono cells with tabular-nums,
            vertical rules, sticky header. Responsiveness is the consumer's job:
            wrap it with <code>overflow-x: auto</code>.
          </>
        }
      >
        <div class="ds-stage">
          <Block label="Data table (.table)">
            {/* Responsiveness is the consumer's concern: wrap with overflow-x: auto. */}
            <div style={{ overflowX: "auto" }}>
              <table class="table">
                <caption>Service overview — as of July 12, 2026.</caption>
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Version</th>
                    <th>Environment</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>kostra</td>
                    <td><code>2.3.0</code></td>
                    <td>production</td>
                    <td>
                      <span class="status">
                        <span class="dot dot--connected" aria-hidden /> running
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>warpwrap</td>
                    <td><code>1.8.4</code></td>
                    <td>production</td>
                    <td>
                      <span class="status">
                        <span class="dot dot--connecting" aria-hidden /> deploying
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>billing-api</td>
                    <td><code>0.12.1</code></td>
                    <td>staging</td>
                    <td>
                      <span class="status">
                        <span class="dot dot--error" aria-hidden /> error
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Block>

          <Block label="Datagrid (.table--grid) — sticky header in a scroll container">
            <div
              style={{
                maxHeight: "13rem",
                overflow: "auto",
                border: "1px solid var(--border-soft)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              <table class="table table--grid">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Status</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {requestLog.map(([time, method, path, status, duration]) => (
                    <tr key={`${time}-${path}`}>
                      <td>{time}</td>
                      <td>{method}</td>
                      <td>{path}</td>
                      <td>{status}</td>
                      <td>{duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Block>
        </div>
      </Section>
    </div>
  );
}
