/**
 * Dev-only end-to-end check, compiled in only when VITE_SELFTEST=1 (never in the published bundle).
 * Draws a small Japanese izakaya menu and feeds the image to the
 * scanner's gallery input exactly like a user picking a photo, so the whole path runs:
 * compress → anna.llm.complete → JSON repair/validation → results UI.
 */
export async function runSelfTest() {
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const log = (msg: string) => console.info(`[selftest] ${msg}`);

  let input: HTMLInputElement | undefined;
  for (let i = 0; i < 50 && !input; i++) {
    input = document.querySelectorAll<HTMLInputElement>('input[type="file"]')[1];
    if (!input) await wait(200);
  }
  if (!input) return log("gallery input not found");

  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 900;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f4ecdc";
  g.fillRect(0, 0, 900, 900);
  g.fillStyle = "#2a241b";
  g.textAlign = "center";
  g.font = 'bold 60px "Yu Mincho","MS Mincho",serif';
  g.fillText("居酒屋 たぬき", 450, 100);
  g.font = '24px "Yu Gothic","Meiryo",sans-serif';
  g.fillText("お品書き ・ 東京 浅草", 450, 145);
  const sections: [string, [string, string][]][] = [
    ["焼き鳥", [["ねぎま（タレ・塩）", "220円"], ["つくね 卵黄添え", "280円"]]],
    ["揚げ物", [["鶏の唐揚げ", "580円"], ["海老天ぷら", "780円"], ["揚げ出し豆腐", "480円"]]],
    ["一品", [["だし巻き玉子", "520円"], ["枝豆", "380円"]]],
    ["お食事", [["焼きおにぎり", "300円"], ["豚の生姜焼き定食", "950円"]]],
  ];
  let y = 220;
  for (const [title, items] of sections) {
    g.textAlign = "left";
    g.font = 'bold 34px "Yu Mincho","MS Mincho",serif';
    g.fillText(title, 90, y);
    g.fillRect(90, y + 12, 720, 2);
    y += 58;
    g.font = '28px "Yu Gothic","Meiryo",sans-serif';
    for (const [n, p] of items) {
      g.textAlign = "left";
      g.fillText(n, 110, y);
      g.textAlign = "right";
      g.fillText(p, 810, y);
      y += 44;
    }
    y += 20;
  }
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/jpeg", 0.9));
  const dt = new DataTransfer();
  dt.items.add(new File([blob], "izakaya.jpg", { type: "image/jpeg" }));
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  const t0 = Date.now();
  log("menu submitted");

  for (let i = 0; i < 400; i++) {
    await wait(500);
    const text = document.body.innerText;
    if (/Something went wrong|Ceva n-a mers/.test(text)) {
      document.title = `SELFTEST FAIL ${Math.round((Date.now() - t0) / 1000)}s`;
      return log(`FAILED: ${text.slice(0, 400)}`);
    }
    if (document.querySelector("main h1") && /dishes|feluri/.test(text) && !/Reading the menu/.test(text)) {
      document.title = `SELFTEST OK ${Math.round((Date.now() - t0) / 1000)}s`;
      return log(`OK after ${Date.now() - t0}ms`);
    }
  }
  document.title = "SELFTEST TIMEOUT";
}
