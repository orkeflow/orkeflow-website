// Interaction checks for the critical user flows (prd.md §8, §11).
// Runs against a running server with the installed Edge/Chrome:
//   node scripts/qa-flows.mjs --base http://localhost:3000
// Each check prints PASS or FAIL; the exit code is non-zero on any failure.
import { chromium } from "playwright-core";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, value, index, all) => {
    if (value.startsWith("--")) pairs.push([value.slice(2), all[index + 1]]);
    return pairs;
  }, []),
);
const base = args.base ?? "http://localhost:3000";
const only = args.only ? args.only.split(",") : null;
const expectDelivery = args.delivery ?? "file"; // "file" | "none"

const browser = await chromium.launch({ channel: args.channel ?? "msedge", headless: true });
let failures = 0;

function result(name, ok, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

async function check(name, fn) {
  if (only && !only.some((o) => name.startsWith(o))) return;
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  try {
    await fn(page, context);
  } catch (error) {
    result(name, false, String(error).split("\n")[0]);
  } finally {
    await context.close();
  }
}

const url = (path) => new URL(path, base).toString();

// Role checks sign in with the demo accounts from `npm run db:seed`. The password only
// comes from the environment (`qa:flows` loads .env.local) and is never printed.
const seedPassword = process.env.SEED_PASSWORD;
async function login(page, email) {
  await page.goto(url("/giris"), { waitUntil: "networkidle" });
  // The page also carries a "Şifremi unuttum" form with its own "E-posta" field, so scope to the sign-in form.
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Giriş yap" }) });
  await form.getByLabel("E-posta", { exact: true }).fill(email);
  await form.getByLabel("Şifre", { exact: true }).fill(seedPassword);
  await form.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL("**/panel/**");
}

await check("video", async (page) => {
  await page.goto(url("/"), { waitUntil: "networkidle" });
  const frame = await page.locator("figure .aspect-video").boundingBox();
  result("video: frame keeps 16:9", Math.abs(frame.width / frame.height - 16 / 9) < 0.02);
  result("video: no play/pause button", (await page.getByRole("button", { name: /Film/ }).count()) === 0);
  await page.waitForFunction(() => !document.querySelector("video").paused, null, { timeout: 8000 });
  result("video: autoplays when in view", true);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  const pausedAway = await page.evaluate(() => document.querySelector("video").paused);
  result("video: pauses when scrolled out of view", pausedAway);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
  const resumed = await page.evaluate(() => !document.querySelector("video").paused);
  result("video: resumes when back in view", resumed);
});

await check("menu", async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url("/"), { waitUntil: "networkidle" });
  const button = page.getByRole("button", { name: "Menüyü aç" });
  await button.focus();
  await page.keyboard.press("Enter");
  const dialog = page.locator("dialog#site-menu");
  await dialog.waitFor({ state: "visible" });
  result("menu: opens from keyboard", await dialog.evaluate((d) => d.open));
  result("menu: button reports expanded", (await button.getAttribute("aria-expanded")) === "true");
  for (let i = 0; i < 25; i++) await page.keyboard.press("Tab");
  const focusInside = await page.evaluate(() => document.querySelector("dialog#site-menu").contains(document.activeElement));
  result("menu: focus stays inside while open", focusInside);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  result("menu: Escape closes", !(await dialog.evaluate((d) => d.open)));
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  result("menu: focus returns to the menu button", focused === "Menüyü aç", focused ?? "none");
  await button.click();
  await dialog.getByRole("link", { name: "Hakkımızda" }).click();
  await page.waitForURL("**/hakkimizda");
  await page.waitForTimeout(200);
  result("menu: link navigates and closes the menu", !(await dialog.evaluate((d) => d.open)));
});

await check("404", async (page) => {
  for (const path of ["/olmayan-sayfa", "/hizmetler/olmayan-hizmet"]) {
    const response = await page.goto(url(path), { waitUntil: "domcontentloaded" });
    result(`404: ${path} returns 404`, response.status() === 404, String(response.status()));
    const headers = await page.locator("header.sticky").count();
    result(`404: ${path} renders exactly one site header`, headers === 1, String(headers));
    result(`404: ${path} shows the message`, (await page.getByRole("heading", { name: "Bu sayfa bulunamadı." }).count()) === 1);
  }
});

await check("access", async (page) => {
  const anon = await page.goto(url("/panel/agents"), { waitUntil: "domcontentloaded" });
  result("access: anonymous /panel/agents goes to login", page.url().includes("/giris?next=%2Fpanel%2Fagents"), page.url());
  result("access: login page is served", anon.ok());
  const api = await page.request.get(url("/api/panel/agents"));
  result("access: anonymous API call is 404", api.status() === 404, String(api.status()));
  if (!seedPassword) {
    result("access: role checks (set SEED_PASSWORD to run)", true, "skipped");
    return;
  }

  await login(page, "client@orkeflow.test");
  result("access: client lands on /panel/musteri", page.url().endsWith("/panel/musteri"), page.url());
  const html = await page.content();
  result("access: client HTML has no Agents link", !html.includes("/panel/agents"));
  result("access: client sees own project", html.includes("Destek otomasyonu"));
  result("access: client does not see other organisation", !html.includes("B firması"));
  for (const path of ["/panel/agents", "/panel/ekip"]) {
    const res = await page.goto(url(path), { waitUntil: "domcontentloaded" });
    result(`access: client ${path} is 404`, res.status() === 404, String(res.status()));
  }
  const clientApi = await page.request.get(url("/api/panel/agents"));
  result("access: client API call is 404", clientApi.status() === 404, String(clientApi.status()));
});

await check("access-team", async (page) => {
  if (!seedPassword) return;
  await login(page, "team@orkeflow.test");
  result("access: team lands on /panel/agents", page.url().endsWith("/panel/agents"), page.url());
  // A team-role 404 keeps the URL and the sidebar, so prove the page itself rendered.
  const agentsPage = await page.goto(url("/panel/agents"), { waitUntil: "domcontentloaded" });
  result("access: team /panel/agents is 200", agentsPage.status() === 200, String(agentsPage.status()));
  const visible = (locator) => locator.waitFor({ state: "visible", timeout: 5000 }).then(() => true, () => false);
  result("access: team sees the Agents heading", await visible(page.getByRole("heading", { level: 1, name: "Agents", exact: true })));
  result("access: team sees a seeded agent", await visible(page.getByRole("main").getByText("Atlas").first()));
  const nav = page.getByRole("navigation", { name: "Panel menüsü" });
  result("access: team menu has Agents", (await nav.getByRole("link", { name: "Agents" }).count()) === 1);
  result("access: team menu has no Ekip", (await nav.getByRole("link", { name: "Ekip" }).count()) === 0);
  const ekip = await page.goto(url("/panel/ekip"), { waitUntil: "domcontentloaded" });
  result("access: team /panel/ekip is 404", ekip.status() === 404, String(ekip.status()));
  const api = await page.request.get(url("/api/panel/agents"));
  result("access: team API returns 8 agents", api.status() === 200 && (await api.json()).agents.length === 8);
  // Sign out through the sidebar form, then prove the session is gone: a protected page must send us to login.
  await page.getByRole("button", { name: "Çıkış yap" }).click();
  await page.waitForURL("**/giris");
  await page.goto(url("/panel/agents"), { waitUntil: "domcontentloaded" });
  result("access: after sign-out /panel/agents goes to login", page.url().includes("/giris?next=%2Fpanel%2Fagents"), page.url());
});

await check("access-owner", async (page) => {
  if (!seedPassword) return;
  await login(page, "owner@orkeflow.test");
  const nav = page.getByRole("navigation", { name: "Panel menüsü" });
  result("access: owner menu has Ekip", (await nav.getByRole("link", { name: "Ekip" }).count()) === 1);
  const ekip = await page.goto(url("/panel/ekip"), { waitUntil: "networkidle" });
  result("access: owner /panel/ekip opens", ekip.status() === 200, String(ekip.status()));
});

await check("faq", async (page) => {
  await page.goto(url("/yaklasimimiz"), { waitUntil: "networkidle" });
  const q = page.getByRole("button", { name: "Bir proje ne kadar sürer?" });
  await q.focus();
  await page.keyboard.press("Enter");
  result("faq: Enter opens", (await q.getAttribute("aria-expanded")) === "true");
  const region = page.locator(`#${await q.getAttribute("aria-controls")}`);
  await page.waitForTimeout(400);
  result("faq: answer visible when open", await region.isVisible());
  await page.keyboard.press("Space");
  await page.waitForTimeout(400);
  result("faq: Space closes", (await q.getAttribute("aria-expanded")) === "false");
});

await check("workflow", async (page, context) => {
  await page.goto(url("/cozumler/musteri-destegi"), { waitUntil: "networkidle" });
  const posts = [];
  const errors = [];
  page.on("request", (r) => r.method() === "POST" && posts.push(r.url()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.getByText("Kargo gecikmesi").click();
  await page.getByRole("button", { name: "Örneği çalıştır" }).click();
  const status = page.locator('[role="status"][aria-live="polite"]').filter({ hasText: "Örnek tamamlandı" });
  await status.waitFor({ timeout: 8000 });
  const text = await status.textContent();
  result("workflow: completes and announces the result", text.includes("İnsan onayına hazır"), text.trim().slice(0, 60));
  result("workflow: sends no network data", posts.length === 0, posts.join(" "));
  result("workflow: no runtime errors", errors.length === 0, errors[0]?.slice(0, 80));
  await page.getByRole("button", { name: "Sıfırla" }).click();
  const waiting = await page.locator(".board__row[data-state='waiting']").count();
  result("workflow: reset returns every step to waiting", waiting === 4, `${waiting}/4`);

  const reduced = await context.newPage();
  await reduced.emulateMedia({ reducedMotion: "reduce" });
  await reduced.goto(url("/cozumler/satis-ve-crm"), { waitUntil: "networkidle" });
  await reduced.getByRole("button", { name: "Örneği çalıştır" }).click();
  await reduced.locator('[role="status"]').filter({ hasText: "Takip görevi hazır" }).waitFor({ timeout: 8000 });
  result("workflow: completes with reduced motion (scenario page preset)", true);
});

await check("estimator", async (page) => {
  await page.goto(url("/yaklasimimiz"), { waitUntil: "networkidle" });
  const repeats = page.getByLabel("Aylık tekrar sayısı");
  const current = page.getByLabel("İşlem başına mevcut süre");
  const next = page.getByLabel("Otomasyon sonrası tahmini süre");
  const value = () => page.locator(".estimator__value").textContent();
  result("estimator: example 120 × (15 − 3) / 60 = 24", (await value()) === "24");
  await current.fill("3");
  result("estimator: equal times give zero", (await value()) === "0");
  await current.fill("2");
  const slower = await page.getByText("Otomasyon sonrası süre mevcut süreden uzun").isVisible();
  result("estimator: longer new time explained and zero", slower && (await value()) === "0");
  await repeats.fill("-4");
  result("estimator: negative rejected", await page.getByText("Değer negatif olamaz.").isVisible());
  await repeats.fill("abc");
  result("estimator: non-numeric rejected", await page.getByText("Yalnızca rakam kullanın").isVisible());
  await repeats.fill("");
  result("estimator: empty rejected", await page.getByText("Bir sayı girin.").first().isVisible());
  await repeats.fill("45");
  await current.fill("10");
  await next.fill("2,5");
  result("estimator: decimal comma 45 × 7,5 / 60 = 5,6", (await value()) === "5,6");
  await page.getByRole("button", { name: "Bu tahmini proje formuna ekle" }).click();
  await page.getByRole("link", { name: "Proje formuna git" }).click();
  await page.waitForURL("**/iletisim");
  await page.getByText("Eklenen tahmin:").waitFor({ timeout: 5000 });
  result("estimator: estimate travels to the form by choice", true);
  result("estimator: nothing personal in the URL", !page.url().includes("?"));
});

await check("filters", async (page) => {
  await page.goto(url("/cozumler"), { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Müşteri desteği", exact: true }).click();
  await page.waitForURL("**/cozumler?ekip=destek");
  result("filters: team filter updates the list", (await page.locator(".scenario-row").count()) === 1);
  await page.getByRole("button", { name: "Raporlama", exact: true }).click();
  await page.waitForURL("**hizmet=raporlama**");
  result("filters: empty state for an unmatched combination", await page.getByText("henüz bir örnek senaryomuz yok").isVisible());
  await page.goBack();
  await page.waitForURL("**/cozumler?ekip=destek");
  result("filters: Back restores the previous selection", (await page.locator(".scenario-row").count()) === 1);
  await page.goto(url("/cozumler?ekip=e-ticaret"), { waitUntil: "networkidle" });
  const pressed = await page.getByRole("button", { name: "E-ticaret", exact: true }).getAttribute("aria-pressed");
  result("filters: state restored from the URL", pressed === "true");

  await page.goto(url("/kaynaklar"), { waitUntil: "networkidle" });
  await page.getByLabel("Yazılarda ara").fill("zzzz");
  result("resources: empty search result explained", await page.getByText("için sonuç bulunamadı").isVisible());
  await page.getByLabel("Yazılarda ara").fill("ajan");
  await page.waitForTimeout(200);
  result("resources: search narrows the list", (await page.locator("main ul > li a[href^='/kaynaklar/']").count()) >= 1);
  await page.goto(url("/kaynaklar?konu=planlama"), { waitUntil: "networkidle" });
  result("resources: topic filter from URL", (await page.locator("main ul > li a[href^='/kaynaklar/']").count()) === 1);
});

await check("form", async (page) => {
  await page.goto(url("/hizmetler/raporlama"), { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Bu hizmet için projenizi anlatın" }).click();
  await page.waitForURL("**/iletisim?hizmet=raporlama");
  const select = page.getByLabel("İlgilendiğiniz hizmet");
  result("form: service preselected from the service page", (await select.inputValue()) === "raporlama");
  await select.selectOption("entegrasyonlar");
  result("form: preselected service can be changed", (await select.inputValue()) === "entegrasyonlar");

  await page.getByRole("button", { name: "Talebi gönder" }).click();
  const summary = page.locator(".error-summary[role='alert']");
  await summary.waitFor();
  const summaryFocused = await summary.evaluate((el) => el === document.activeElement);
  result("form: error summary shown and focused", summaryFocused);
  const invalid = await page.locator("[aria-invalid='true']").count();
  result("form: invalid fields marked", invalid >= 4, `${invalid}`);
  const describedBy = await page.getByLabel("Ad soyad").getAttribute("aria-describedby");
  result("form: error linked to its field", Boolean(describedBy?.includes("error")));

  await page.getByLabel("Ad soyad").fill("Deneme Kişisi");
  await page.getByLabel("İş e-postası").fill("deneme@ornek.com.tr");
  await page.getByLabel("Şirket / organizasyon").fill("Test Organizasyonu");
  await page.getByLabel("İhtiyacınız").fill("Bu bir QA test talebidir; web formundan gelen kayıtları CRM'e elle aktarıyoruz.");
  await page.getByLabel("Telefon").fill("+90 (555) 000 00 00");
  await page.waitForTimeout(2100);

  let posts = 0;
  page.on("request", (r) => r.url().includes("/api/lead") && posts++);
  const submit = page.getByRole("button", { name: /Talebi gönder|Tekrar gönder/ });
  await submit.click();
  await submit.click({ timeout: 500 }).catch(() => undefined);

  if (expectDelivery === "none") {
    const alert = page.locator(".error-summary[role='alert']").filter({ hasText: "teslimat kanalına bağlanmadı" });
    await alert.waitFor({ timeout: 8000 });
    result("form: unconfigured delivery shows an error, not success", true);
    result("form: entered data kept after the error", (await page.getByLabel("Ad soyad").inputValue()) === "Deneme Kişisi");
    result("form: no success message", (await page.getByText("Talebiniz alındı.").count()) === 0);
  } else {
    const heading = page.getByRole("heading", { name: "Talebiniz alındı." });
    await heading.waitFor({ timeout: 8000 });
    const reference = await page.locator(".lead-success strong").textContent();
    result("form: success only after the server accepts, with request id", /^ORK-\d{8}-[A-Z0-9]{6}$/.test(reference), reference);
    result("form: double click sent a single request", posts === 1, `${posts} requests`);
  }
});

await check("api", async (page) => {
  const post = (body, headers = {}) =>
    page.request.post(url("/api/lead"), { data: body, headers: { "content-type": "application/json", ...headers } });
  const valid = {
    name: "Api Test",
    email: "api@ornek.com",
    company: "Api Org",
    service: "raporlama",
    tools: "",
    need: "Sunucu doğrulamasını deneyen yeterince uzun bir açıklama.",
    phone: "",
    budget: "",
    website: "",
    startedAt: Date.now() - 5000,
    submissionId: "11111111-2222-4333-8444-" + String(Date.now()).slice(-12).padStart(12, "0"),
  };
  const bad = await post({ ...valid, email: "yanlis", need: "kısa", submissionId: crypto.randomUUID() });
  const badBody = await bad.json();
  result("api: server rejects invalid fields with 422", bad.status() === 422 && badBody.errors.email && badBody.errors.need);
  const spam = await post({ ...valid, website: "http://spam.example", submissionId: crypto.randomUUID() });
  result("api: honeypot rejected", spam.status() === 400);
  const fast = await post({ ...valid, startedAt: Date.now(), submissionId: crypto.randomUUID() });
  result("api: instant submission rejected", fast.status() === 400);
  const big = await post({ ...valid, need: "x".repeat(20000), submissionId: crypto.randomUUID() });
  result("api: oversized body rejected", big.status() === 413);
  if (expectDelivery !== "none") {
    const first = await post(valid, { "x-forwarded-for": "10.9.9.9" });
    const again = await post(valid, { "x-forwarded-for": "10.9.9.9" });
    const a = await first.json();
    const b = await again.json();
    result("api: retry with the same key returns the same request id", a.requestId === b.requestId && b.duplicate === true);
  }
  const statuses = [];
  for (let i = 0; i < 7; i++) {
    const r = await post({ ...valid, email: "x", submissionId: crypto.randomUUID() }, { "x-forwarded-for": "10.7.7.7" });
    statuses.push(r.status());
  }
  result("api: rate limit answers 429", statuses.includes(429), statuses.join(","));
});

await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
if (failures) process.exitCode = 1;
