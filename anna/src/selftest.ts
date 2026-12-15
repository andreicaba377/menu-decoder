/**
 * Dev-only end-to-end check, compiled in only when VITE_SELFTEST=1 (never in the published bundle).
 * Runs several generated menus through the real scanner flow inside the Anna harness, like a user
 * picking photos from the gallery, and logs what every dish card shows:
 *   compress → anna.llm.complete → JSON repair/validation → certainty rules → results UI.
 *
 * Scenarios
 *  - review (×3): the Anna store review case. A dish that names peanuts must show
 *    "Contains: Peanuts"; the "surprise" dish must show "Allergen information unknown" and no
 *    confirmed allergen or diet label.
 *  - edge: a dish with a printed "may contain traces of nuts" (precaution, kept separate), a chef's
 *    suggestion with no details (unknown), and two ordinary dishes.
 * Each run also checks that "Safe for me" hides flagged and unknown dishes.
 */
type Scenario = { name: string; title: string; subtitle: string; items: [string, string][]; allergies: string[] };

const SCENARIOS: Scenario[] = [
  ...[1, 2, 3].map((n) => ({
    name: `review-${n}`,
    title: "Casa Lucía",
    subtitle: "Cocina casera · Granada",
    items: [
      ["PLATOS", ""],
      ["Pollo con salsa de cacahuete", "14,00 €"],
      ["Plato sorpresa", "11,00 €"],
      ["Ensalada mixta", "7,50 €"],
    ] as [string, string][],
    allergies: ["Peanuts"],
  })),
  {
    name: "edge",
    title: "Bar El Puerto",
    subtitle: "Menú del día · Cádiz",
    items: [
      ["MENÚ", ""],
      ["Gazpacho andaluz", "6,00 €"],
      ["Croquetas caseras", "8,00 €"],
      ["Sugerencia del chef", "15,00 €"],
      ["POSTRES", ""],
      ["Tarta de la casa (puede contener trazas de frutos secos)", "5,50 €"],
    ],
    allergies: ["Peanuts", "Tree nuts"],
  },
  {
    // A full page, to measure what a realistic scan costs in Energy
    name: "long",
    title: "Taberna La Esquina",
    subtitle: "Tapas y raciones · Sevilla",
    items: [
      ["TAPAS", ""],
      ["Salmorejo cordobés", "5,50 €"],
      ["Espinacas con garbanzos", "6,00 €"],
      ["Croquetas de jamón", "7,00 €"],
      ["Pimientos de Padrón", "6,50 €"],
      ["Boquerones en vinagre", "7,50 €"],
      ["Tortilla de patatas", "6,00 €"],
      ["RACIONES", ""],
      ["Gambas al ajillo", "12,00 €"],
      ["Pulpo a la gallega", "16,00 €"],
      ["Calamares fritos", "11,00 €"],
      ["Carrillada ibérica al vino tinto", "14,00 €"],
      ["Solomillo al whisky", "13,50 €"],
      ["Pollo al ajillo", "10,00 €"],
      ["POSTRES", ""],
      ["Torrijas", "5,00 €"],
      ["Tarta de queso", "5,50 €"],
      ["Arroz con leche", "4,50 €"],
    ],
    allergies: ["Peanuts"],
  },
];

import { platform } from "@/lib/platform";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lines: string[] = [];
// Mirrored into anna.storage so the result is readable in the harness RPC log, not only the console
const log = (msg: string) => {
  console.info(`[selftest] ${msg}`);
  lines.push(msg);
  platform.kv.set("md.selftest", lines.join("\n"));
};
const buttons = () => [...document.querySelectorAll("button")];

function drawMenu(s: Scenario): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 200 + s.items.length * 62;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbf6ea";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#3a1f12";
  g.textAlign = "center";
  g.font = "italic bold 54px Georgia, serif";
  g.fillText(s.title, 450, 90);
  g.font = "22px Georgia, serif";
  g.fillText(s.subtitle, 450, 128);
  let y = 205;
  for (const [n, p] of s.items) {
    g.textAlign = "left";
    if (!p) {
      g.font = "bold 30px Georgia, serif";
      g.fillText(n, 70, y);
      y += 62;
      continue;
    }
    g.font = n.length > 34 ? "22px Georgia, serif" : "28px Georgia, serif";
    g.fillText(n, 90, y);
    g.textAlign = "right";
    g.font = "28px Georgia, serif";
    g.fillText(p, 830, y);
    y += 60;
  }
  return new Promise((r) => c.toBlob((b) => r(b!), "image/jpeg", 0.9));
}

async function setAllergies(wanted: string[]) {
  for (const b of buttons()) {
    const label = b.textContent?.trim() ?? "";
    const pressed = b.getAttribute("aria-pressed");
    if (pressed === null) continue;
    const want = wanted.some((w) => label.endsWith(w));
    if ((pressed === "true") !== want) b.click();
  }
  await wait(300);
}

async function runScenario(s: Scenario) {
  let input: HTMLInputElement | undefined;
  for (let i = 0; i < 50 && !input; i++) {
    input = document.querySelectorAll<HTMLInputElement>('input[type="file"]')[1];
    if (!input) await wait(200);
  }
  if (!input) return log(`${s.name}: gallery input not found`);

  buttons().find((b) => b.textContent?.trim() === "English")?.click();
  await setAllergies(s.allergies);

  const dt = new DataTransfer();
  dt.items.add(new File([await drawMenu(s)], `${s.name}.jpg`, { type: "image/jpeg" }));
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  const t0 = Date.now();

  for (let i = 0; i < 400; i++) {
    await wait(500);
    const text = document.body.innerText;
    if (/Something went wrong/.test(text)) return log(`${s.name}: FAILED ${text.slice(0, 300)}`);
    if (document.querySelector("main h1") && /\d+ dishes/.test(text) && !/Reading the menu/.test(text)) break;
  }
  await wait(1500);

  const cards = () => [...document.querySelectorAll("main button")].filter((b) => b.querySelector("h3")) as HTMLElement[];
  for (const card of cards()) {
    const t = card.innerText;
    const name = card.querySelector("h3")?.textContent?.trim();
    const contains = /Contains:[^\n]*/.exec(t)?.[0] ?? "-";
    const unknown = /Allergen information unknown/.test(t);
    const diet = /\b(Vegan|Vegetarian)\b/.exec(t)?.[0] ?? "-";
    const note = card.querySelectorAll("p").length > 2 && !unknown && /may contain|trace|ask the staff/i.test(t) ? "note" : "-";
    log(`${s.name} | ${name} | ${contains} | unknown=${unknown} | diet=${diet} | ${note}`);
  }
  for (const m of document.body.innerText.match(/\d+ of \d+ dishes[^\n]*|\d+ dish(es)? ha(s|ve) no ingredient information[^\n]*/g) ?? []) {
    log(`${s.name} | BANNER ${m}`);
  }

  // "Safe for me" must hide flagged and unknown dishes
  buttons().find((b) => b.textContent?.trim() === "Safe for me")?.click();
  // Exit animations run slowly when the harness pane is in the background
  await wait(4000);
  log(`${s.name} | SAFE FOR ME → ${cards().map((c) => c.querySelector("h3")?.textContent?.trim()).join(", ") || "(none)"}`);
  buttons().find((b) => b.textContent?.trim() === "All")?.click();

  log(`${s.name} | ENERGY ${/AI scan · ([\d.]+) Energy/.exec(document.body.innerText)?.[1] ?? "?"}`);
  log(`${s.name} | done in ${Math.round((Date.now() - t0) / 1000)}s`);
  buttons().find((b) => b.textContent?.trim() === "Home")?.click();
  await wait(1500);
}

export async function runSelfTest() {
  for (const s of SCENARIOS) await runScenario(s);
  document.title = "SELFTEST DONE";
  log("ALL DONE");
}
