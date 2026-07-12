import { render } from "preact";
import type { ComponentChildren, JSX } from "preact";

/**
 * Showcase design systému kostra v Preactu.
 *
 * Renderuje úplně stejný markup a stejné CSS třídy jako /html stránka —
 * mění se jen syntax (`class` → `className` ne, Preact zvládá obojí; tady
 * používáme JSX `class` v shodě s nativním HTML).
 *
 * Migrace na React = `package.json` alias `"react": "preact/compat"`.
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
  { name: "--radius-xs", value: "4px", note: "kbd, code, drobné chipy" },
  { name: "--radius-sm", value: "6px", note: "tlačítka, inputy" },
  { name: "--radius", value: "8px", note: "panely, dropdowny" },
  { name: "--radius-lg", value: "14px", note: "velký floating panel" },
  { name: "--radius-pill", value: "999px", note: "pill, tag, dot" },
];

const shadowTokens: Array<{ name: string; note: string }> = [
  { name: "--shadow-sm", note: "Outline button v klidu" },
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

/** Řádky datagrid ukázky: čas, metoda, cesta, status, trvání. */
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

function Showcase() {
  return (
    <div class="ds-page">
      <header class="ds-header">
        <h1>kostra — Preact showcase</h1>
        <p>
          Stejný design system přes Preact. Stejné třídy, stejný layout —
          jen JSX místo statického HTML. <a href="/">← zpět na intro</a>
          {" · "}<a href="/html">/html verze →</a>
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
            CSS custom properties z <code>:root</code>. Hodnoty platí pro
            světlé schéma; <code>color-scheme</code> je{" "}
            <code>light dark</code>.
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
        hint="Pětistupňová škála od interního detailu po pill."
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
        hint="Tři stupně elevace — od jemného outline buttonu po zvednutý dropdown."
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
            Font stacky <code>--font-sans</code> a <code>--font-mono</code>,
            inline kód a klávesy.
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
              Sans-serif: rozhraní, popisky, tlačítka. The quick brown fox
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
              <kbd class="kbd">Ctrl</kbd> + <kbd class="kbd">K</kbd> otevře
              command palette, <kbd class="kbd">Esc</kbd> ji zavře.
            </p>
          </Block>
        </div>
      </Section>

      <Section
        id="buttons"
        title="Buttons"
        hint="Šest variant, tři velikosti, ikonková tlačítka a Button Group."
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
                Nový záznam
              </button>
              <button class="btn btn--outline" type="button">
                <IconRefresh />
                Refresh
              </button>
            </div>
          </Block>

          <Block label="Icon only">
            <div class="ds-row" style={{ alignItems: "center" }}>
              <button class="btn btn--outline btn--icon btn--sm" type="button" aria-label="Obnovit">
                <IconRefresh />
              </button>
              <button class="btn btn--outline btn--icon" type="button" aria-label="Obnovit">
                <IconRefresh />
              </button>
              <button class="btn btn--default btn--icon" type="button" aria-label="Přidat">
                <IconPlus />
              </button>
              <button class="btn btn--default btn--icon btn--lg" type="button" aria-label="Přidat">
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

          <Block label="Button group — sousedící tlačítka sdílí okraj">
            <div class="ds-row">
              <div class="btn-group" role="group" aria-label="Rozsah">
                <button class="btn btn--outline" type="button">Den</button>
                <button class="btn btn--outline" type="button">Týden</button>
                <button class="btn btn--outline" type="button">Měsíc</button>
              </div>
            </div>
          </Block>

          <Block label="Toolbar — ghost tlačítka s oddělovači">
            <div class="ds-row">
              <div class="btn-group" role="group" aria-label="Nástroje">
                <button class="btn btn--ghost btn--sm" type="button">Kopírovat</button>
                <span class="btn-group__separator" aria-hidden />
                <button class="btn btn--ghost btn--sm" type="button">Vložit</button>
                <span class="btn-group__separator" aria-hidden />
                <button class="btn btn--ghost btn--sm" type="button">Vymazat</button>
              </div>
            </div>
          </Block>

          <Block label="Vertical group">
            <div class="ds-row">
              <div class="btn-group btn-group--vertical" role="group" aria-label="Navigace">
                <button class="btn btn--outline" type="button">Nahoru</button>
                <button class="btn btn--outline" type="button">Doprostřed</button>
                <button class="btn btn--outline" type="button">Dolů</button>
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
            Komponenta <code>.input</code> — slim border, accent focus ring.
            Velikosti sm / default / lg.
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
            <code>.select</code> a <code>.textarea</code> — vizuální dvojčata{" "}
            <code>.input</code> nad nativními prvky. Select nahrazuje nativní
            šipku chevronem z tokenu, textarea roste s obsahem přes{" "}
            <code>field-sizing: content</code> (progressive enhancement).
          </>
        }
      >
        <div class="ds-stage ds-grid" style={{ maxWidth: "32rem" }}>
          <Block label="Select — small">
            <select class="select select--sm" aria-label="Prostředí (small)">
              <option>Production</option>
              <option>Staging</option>
              <option>Development</option>
            </select>
          </Block>
          <Block label="Select — default">
            <select class="select" aria-label="Prostředí (default)">
              <option>Production</option>
              <option>Staging</option>
              <option>Development</option>
            </select>
          </Block>
          <Block label="Select — large">
            <select class="select select--lg" aria-label="Prostředí (large)">
              <option>Production</option>
              <option>Staging</option>
              <option>Development</option>
            </select>
          </Block>
          <Block label="Select — disabled">
            <select class="select" aria-label="Prostředí (disabled)" disabled>
              <option>Production</option>
            </select>
          </Block>
          <Block label="Textarea">
            <textarea class="textarea" placeholder="Poznámka k nasazení…" />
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
            Stavová tečka. <code>connecting</code> navíc pulzuje přes{" "}
            <code>@keyframes kostra-pulse</code>. <code>dot--ok</code> a{" "}
            <code>dot--danger</code> jsou aliasy pro <code>connected</code> a{" "}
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
            Postavené nad nativním <code>&lt;details&gt;</code> /{" "}
            <code>&lt;summary&gt;</code> — žádný JS pro otevření.
          </>
        }
      >
        <div class="ds-stage">
          <div class="ds-popup-host">
            <details class="menu" open>
              <summary>Možnosti ⋮</summary>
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
                  Zablokovaná akce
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
            Nativní <code>&lt;dialog&gt;</code> — otevření přes{" "}
            <code>showModal()</code>, zavření přes{" "}
            <code>&lt;form method="dialog"&gt;</code>. Kostra dodává jen CSS;
            otevírací tlačítko má jednořádkový handler.
          </>
        }
      >
        <div class="ds-stage">
          <button
            class="btn btn--outline"
            type="button"
            onClick={() =>
              (document.getElementById("demo-dialog") as HTMLDialogElement)
                .showModal()
            }
          >
            Otevřít dialog
          </button>
          <dialog class="dialog" id="demo-dialog">
            <h3 style={{ margin: 0 }}>Restartovat server?</h3>
            <p style={{ margin: 0, color: "var(--muted-foreground)" }}>
              Aktivní session budou odpojeny. Server naběhne zpátky během
              pár sekund.
            </p>
            <form method="dialog" class="dialog__footer">
              <button class="btn btn--outline" value="cancel">Zrušit</button>
              <button class="btn btn--default" value="restart">Restartovat</button>
            </form>
          </dialog>
        </div>
      </Section>

      <Section
        id="badges"
        title="Badges"
        hint="Pill chipy pro stavy a kategorie."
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
            Kontejner pro skupinu obsahu. Holá karta spravuje vertikální
            rytmus přímých potomků sama; anatomie <code>.card__*</code>{" "}
            (shadcn CardHeader / CardTitle / CardDescription / CardAction /
            CardFooter)
            je volitelná nadstavba. CardContent ekvivalent neexistuje —
            obsahem je přímý potomek karty.
          </>
        }
      >
        <div class="ds-stage">
          <Block label="Holá karta (rytmus přímých potomků)">
            <div class="card" style={{ maxWidth: "28rem" }}>
              <h3 style={{ margin: 0 }}>Připojit terminál</h3>
              <p style={{ margin: 0, color: "var(--muted-foreground)" }}>
                Token najdeš v <code>.env</code> souboru serveru.
              </p>
              <input class="input input--lg" type="password" placeholder="TOKEN" />
              <button class="btn btn--default" type="button">Connect</button>
            </div>
          </Block>

          <Block label="Plná anatomie (.card__header … .card__footer)">
            <div class="card" style={{ maxWidth: "28rem" }}>
              <div class="card__header">
                <h3 class="card__title">Produkční databáze</h3>
                <p class="card__description">Primární PostgreSQL cluster, eu-central.</p>
                <button class="btn btn--ghost btn--icon card__action" type="button" aria-label="Možnosti">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="5" r="1" />
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="12" cy="19" r="1" />
                  </svg>
                </button>
              </div>
              <p style={{ margin: 0 }}>
                Poslední záloha proběhla před 2 hodinami. Replikace na
                standby uzel běží bez zpoždění.
              </p>
              <span class="status">
                <span class="dot dot--connected" aria-hidden /> primary online
              </span>
              <div class="card__footer">
                <button class="btn btn--outline btn--sm" type="button">Zálohy</button>
                <button class="btn btn--default btn--sm" type="button">Otevřít konzoli</button>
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
            <code>.table</code> — čtecí tabulka nad nativním{" "}
            <code>&lt;table&gt;</code>: žádný rámeček ani zebra, jen spodní
            linky a hover řádku. <code>.table--grid</code> (kostra extension)
            zhustí mřížku pro aplikační data — mono buňky s tabular-nums,
            svislé linky, sticky hlavička. Responsivitu řeší konzument
            obalem s <code>overflow-x: auto</code>.
          </>
        }
      >
        <div class="ds-stage">
          <Block label="Datová tabulka (.table)">
            {/* Responsivita je věc konzumenta: obal s overflow-x: auto. */}
            <div style={{ overflowX: "auto" }}>
              <table class="table">
                <caption>Přehled služeb — stav k 12. 7. 2026.</caption>
                <thead>
                  <tr>
                    <th>Služba</th>
                    <th>Verze</th>
                    <th>Prostředí</th>
                    <th>Stav</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>kostra</td>
                    <td><code>2.3.0</code></td>
                    <td>production</td>
                    <td>
                      <span class="status">
                        <span class="dot dot--connected" aria-hidden /> běží
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>warpwrap</td>
                    <td><code>1.8.4</code></td>
                    <td>production</td>
                    <td>
                      <span class="status">
                        <span class="dot dot--connecting" aria-hidden /> nasazuje se
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>lithium-api</td>
                    <td><code>0.12.1</code></td>
                    <td>staging</td>
                    <td>
                      <span class="status">
                        <span class="dot dot--error" aria-hidden /> chyba
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Block>

          <Block label="Datagrid (.table--grid) — sticky hlavička ve scroll kontejneru">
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
                    <th>Čas</th>
                    <th>Metoda</th>
                    <th>Cesta</th>
                    <th>Status</th>
                    <th>Trvání</th>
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

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
render(<Showcase />, root);
