/* Bring your history (docs/plans/import-history.md): period days from another app's export, read on this device.
   Onboarding's "Coming from another app?" and You → Privacy & your data. Every file here is SYNTHETIC (made-up dates
   in the documented shapes); none is a real export. The file never leaves the page: no request is made at any point. */
import { test, expect } from "@playwright/test";
import { register } from "./lib/onboard.mjs";
import { gotoTab, gotoYou, gotoSegment } from "./lib/nav.mjs";
import { mockApi, newApiState } from "./lib/api.mjs";
import { makeZip } from "./lib/zipfix.mjs";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ago = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return iso(d); };
const json = (name, v) => ({ name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(v)) });
const text = (name, s, mimeType = "text/csv") => ({ name, mimeType, buffer: Buffer.from(s) });

/* The e2e build starts with 75 days of illustrative check-ins (VITE_DEMO_SEED, yesterday back to 75 days ago), so the
   synthetic history sits before them unless a test wants an overlap.
   Synthetic Clue export: three periods 28 days apart (4 days each, the last one started 124 days ago), one spotting
   day, and entries Solia does not bring in (pain, feelings, a note). */
const clueFile = () => {
  const out = [];
  for (const start of [180, 152, 124]) ["medium", "heavy", "very_heavy", "light"].forEach((option, k) => out.push({ type: "period", id: `p${start}${k}`, date: ago(start - k), value: { option } }));
  out.push({ type: "spotting", id: "s1", date: ago(140), value: { option: "red" } });
  out.push({ type: "pain", id: "x1", date: ago(180), value: [{ option: "period_cramps" }] });
  out.push({ type: "feelings", id: "x2", date: ago(179), value: [{ option: "sad" }] });
  out.push({ type: "notes", id: "x3", date: ago(179), value: { text: "PRIVATE NOTE TEXT" } });
  return json("measurements.json", out);
};
/* Synthetic Flo export: two periods, the second overlapping the Clue file's last one by two days. */
const floFile = () => json("flo-export.json", { operationalData: { cycles: [
  { period_start_date: `${ago(210)} 00:00:00.0`, period_end_date: `${ago(206)} 00:00:00.0`, period_intensity: "{\"0\": 2}" },
  { period_start_date: ago(126), period_end_date: ago(123) },
] } });

const requests = (page) => { const seen = []; page.on("request", (r) => { if (!r.url().startsWith("data:") && !r.url().startsWith("blob:")) seen.push(r.url()); }); return seen; };
const statLine = (page) => page.locator('#you-privacy [data-fact="days"]');

test("onboarding: 'Coming from another app?' is optional, previews before saving, and the history is there afterwards", async ({ page }) => {
  await page.goto(`${process.env.E2E_URL}/`);
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Continue for now" }).click();
  await page.locator(".stagecard", { hasText: "My Cycle" }).first().click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "No", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  // the cycle step: closed until she opens it, and never required
  const toggle = page.getByRole("button", { name: "Coming from another app? Bring your history" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#reg-history")).toBeHidden();
  expect((await toggle.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await toggle.click();
  const panel = page.locator("#reg-history");
  await expect(panel).toContainText("The file is read on this device and never uploaded.");
  await expect(panel).toContainText("Reads Clue and Flo exports (beta), zipped or not, or a simple CSV list of dates.");
  const seen = requests(page);
  await panel.getByLabel("Your export file").setInputFiles(clueFile());
  // the preview: nothing saved yet
  const found = panel.getByRole("region", { name: "What we found" });
  await expect(found.getByRole("heading", { name: "What we found" })).toBeFocused();
  await expect(found).toContainText("3 periods");
  await expect(found).toContainText("12 period days. 1 spotting day. Read as a Clue export (beta).");
  await expect(found).toContainText("13 days will be added to your log.");
  await expect(found).toContainText("3 other entries (such as feelings, notes, pain). Solia Health brings in period days only.");
  await expect(found).toContainText("3 very heavy days come in as Heavy.");
  await expect(found).toContainText("Nothing is saved until you add it.");
  await expect(page.locator("body")).not.toContainText("PRIVATE NOTE TEXT");
  await found.getByRole("button", { name: "Add 13 days to my log" }).click();
  await expect(panel.getByRole("status")).toHaveText("Added 13 days. Your calendar and predictions use them now.");
  await expect(panel.getByRole("button", { name: "Undo this import" })).toBeVisible();
  expect(seen, "reading and adding the file made no request").toEqual([]);
  // the step goes on as before
  await page.getByRole("button", { name: "24–31 days", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: /I agree to/ }).click();
  await page.getByRole("button", { name: "Enter Solia Health" }).click();
  await expect(page.locator(".navpill")).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(["Home", "Body", "Mind", "Patterns", "You"]); // no new tab
  // the calendar shows the imported period days, and a prediction built from them
  await gotoTab(page, "Body");
  await gotoSegment(page, "Calendar");
  const longDay = new Date(`${ago(123)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const cell = page.locator(`.calcell[aria-label^="${longDay}"]`);
  for (let i = 0; i < 6 && !(await cell.count()); i++) await page.getByRole("button", { name: "Previous month" }).click();
  await expect(cell).toHaveAttribute("aria-label", /period, heavy/);
  await expect(cell).toHaveClass(/c-period/);
  await cell.click();
  const card = page.getByRole("region", { name: "Selected day" });
  await expect(card).toContainText("Brought in from another app");
  await expect(card).not.toContainText("Sleep:");
  await expect(card.locator(".scorepill")).toHaveCount(0);
  // it survives a reload (saved on this device like any other day)
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.locator(".navpill")).toBeVisible();
  await gotoYou(page, "Privacy & your data");
  await expect(statLine(page)).toContainText("88 days logged");
  await expect(page.locator("#you-history")).toBeVisible();
});

test("You → Privacy & your data: preview, cancel, overlaps keep her own entries, undo for the session", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoYou(page, "Privacy & your data");
  const card = page.locator("#you-history");
  await expect(card.getByRole("heading", { name: "Bring your history" })).toBeVisible();
  await expect(statLine(page)).toContainText("75 days logged");
  const seen = requests(page);
  const posts = []; page.on("request", (r) => { if (r.method() !== "GET" || r.postData()) posts.push(r.url()); });
  const input = card.getByLabel("Your export file");
  expect((await input.boundingBox()).height).toBeGreaterThanOrEqual(44);

  // cancel: nothing changed
  await input.setInputFiles(clueFile());
  await expect(card).toContainText("13 days will be added to your log.");
  await card.getByRole("button", { name: "Cancel" }).click();
  await expect(card.getByLabel("Your export file")).toBeVisible();
  await expect(statLine(page)).toContainText("75 days logged");
  await expect(card.getByRole("button", { name: "Undo this import" })).toHaveCount(0);

  // add the Clue file
  await card.getByLabel("Your export file").setInputFiles(clueFile());
  await card.getByRole("button", { name: "Add 13 days to my log" }).click();
  await expect(card.getByRole("status")).toHaveText("Added 13 days. Your calendar and predictions use them now.");
  await expect(card.getByRole("status")).toBeFocused();
  await expect(statLine(page)).toContainText("88 days logged");

  // a Flo file that overlaps: the days already there stay; flow level is not read from Flo
  await card.getByLabel("Your export file").setInputFiles(floFile());
  const found = card.getByRole("region", { name: "What we found" });
  await expect(found).toContainText("2 periods");
  await expect(found).toContainText("9 period days. Read as a Flo export (beta).");
  await expect(found).toContainText("7 days will be added to your log.");
  await expect(found).toContainText("2 days already have an entry in your log. They stay exactly as they are.");
  await expect(found).toContainText("Flow level: it isn't read from Flo files yet.");
  await found.getByRole("button", { name: "Add 7 days to my log" }).click();
  await expect(statLine(page)).toContainText("95 days logged");

  // undo is for the last import, and still there after leaving the page and coming back
  await gotoTab(page, "Home");
  await gotoYou(page, "Privacy & your data");
  await expect(page.locator("#you-history")).toContainText("Your last import added 7 days.");
  await page.locator("#you-history").getByRole("button", { name: "Undo this import" }).click();
  await expect(page.locator("#you-history").getByRole("status")).toHaveText("Import undone. 7 days removed.");
  await expect(statLine(page)).toContainText("88 days logged");
  await expect(page.locator("#you-history").getByRole("button", { name: "Undo this import" })).toHaveCount(0);
  // moving between tabs re-reads the app's own icon file; nothing else, nothing with a body, nothing to another origin
  expect(seen.filter((u) => !/\/app\/icons\/favicon\.svg$/.test(u)), "no request carries anything anywhere").toEqual([]);
  expect(posts, "nothing was posted").toEqual([]);
});

test("a file that can't be read says so calmly and changes nothing; the CSV path works and has a template", async ({ page }) => {
  await register(page, { stage: "Perimenopause", pcos: "no" });
  await gotoYou(page, "Privacy & your data");
  const card = page.locator("#you-history");
  const input = () => card.getByLabel("Your export file");
  const cases = [
    [text("photo.json", "{ this is not json", "application/json"), "We couldn't read this file. Nothing was changed. You can also put your dates in a CSV file: see \"How to get your file\"."],
    [text("random.txt", "hello there\nnothing to see", "text/plain"), "We couldn't read this file. Nothing was changed."],
    [json("other.json", { some: "other app", entries: [1, 2, 3] }), "We couldn't read this file. Nothing was changed."],
    [{ name: "ClueDataDownload.zip", mimeType: "application/zip", buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0, 8, 0]) }, "This zip file looks damaged or incomplete. Download it again, then try once more. Nothing was changed."],
    [{ name: "aes.zip", mimeType: "application/zip", buffer: Buffer.from(makeZip([{ name: "measurements.json", text: "[]", method: 99, flags: 1 }])) }, "We couldn't open this zip file here. Unzip it on your phone or computer, then choose the files inside. Nothing was changed."],
    [json("user.json", { email: "someone@example.com", firstName: "Example", analyticsId: "x" }), "This is a Clue download, but it has no logged period days in it. Nothing was changed."],
    [json("measurements.json", [{ type: "pain", date: ago(3), value: [{ option: "headache" }] }]), "We read this file but found no period days in it. Nothing was changed."],
    [text("empty.csv", ""), "We couldn't read this file. Nothing was changed."],
  ];
  for (const [file, msg] of cases) {
    await input().setInputFiles(file);
    await expect(card.getByRole("alert"), file.name).toContainText(msg);
    await expect(card.getByRole("region", { name: "What we found" })).toHaveCount(0);
  }
  await expect(statLine(page)).toContainText("75 days logged");

  // the CSV template downloads, and reads back
  await card.getByRole("button", { name: "How to get your file" }).click();
  await expect(card).toContainText("A CSV file with one row per period day: a date column (YYYY-MM-DD) and, if you like, a flow column (spotting, light, medium or heavy).");
  const [dl] = await Promise.all([page.waitForEvent("download"), card.getByRole("button", { name: "Get a CSV template" }).click()]);
  expect(dl.suggestedFilename()).toBe("solia-period-history-template.csv");
  // days she already has a check-in for are never touched: a list that only repeats them adds nothing
  await input().setInputFiles(text("recent.csv", `date\n${ago(5)}\n${ago(4)}\n`));
  await expect(card).toContainText("Nothing new to add: every day in this file already has an entry in your log.");
  await expect(card.getByRole("button", { name: /^Add / })).toHaveCount(0);
  await card.getByRole("button", { name: "Back" }).click();
  // her own list: a future date and an unreadable date are left out and named
  const tomorrow = (() => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 1); return iso(d); })();
  await input().setInputFiles(text("mine.csv", `date,flow\n${ago(95)},heavy\n${ago(94)},medium\n${ago(93)},\n${tomorrow},light\n12/31/2025,light\n`));
  const found = card.getByRole("region", { name: "What we found" });
  await expect(card.getByRole("alert")).toHaveCount(0);
  await expect(found).toContainText("1 period");
  await expect(found).toContainText("3 period days. Read as a CSV list.");
  await expect(found).toContainText("1 day in the future.");
  await expect(found).toContainText("1 entry with a date we couldn't read.");
  await found.getByRole("button", { name: "Add 3 days to my log" }).click();
  await expect(statLine(page)).toContainText("78 days logged");
});

test("in pregnancy the card is not shown (its log is a different one)", async ({ page }) => {
  await register(page, { stage: "Pregnant" });
  await gotoYou(page, "Privacy & your data");
  await expect(page.locator("#you-privacy")).toBeVisible();
  await expect(page.locator("#you-history")).toHaveCount(0);
});

test("imported history alone (no check-ins yet): predictions and cycles use it, every tab opens, nothing counts it as a check-in", async ({ page }) => {
  // the API bundle starts with an empty log (no illustrative check-ins); its server is the e2e mock
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await mockApi(page, newApiState());
  await register(page, { url: process.env.E2E_API_URL, stage: "My Cycle", pcos: "no", signin: "email", cycleLen: "Not sure" });
  await gotoYou(page, "Privacy & your data");
  await expect(statLine(page)).toContainText("0 days logged");
  // synthetic CSV: eight 28-day cycles of four period days; the last period started 10 days ago
  const rows = ["date,flow"];
  for (let c = 7; c >= 0; c--) ["medium", "heavy", "medium", "light"].forEach((f, k) => rows.push(`${ago(10 + 28 * c - k)},${f}`));
  const card = page.locator("#you-history");
  await card.getByLabel("Your export file").setInputFiles(text("history.csv", rows.join("\n")));
  await expect(card).toContainText("8 periods");
  await card.getByRole("button", { name: "Add 32 days to my log" }).click();
  await expect(statLine(page)).toContainText("32 days logged");
  // Home: a prediction from the imported cycles (she said "Not sure" at sign-up, so it can only come from them)
  await gotoTab(page, "Home");
  await expect(page.locator(".viewpanel main")).toContainText(/Period likely|Day 11/);
  // Body: the cycle list has the eight cycles; the calendar marks the days and shows no reading for them
  await gotoTab(page, "Body");
  await gotoSegment(page, "Cycles");
  await expect(page.locator(".viewpanel main")).toContainText("28 days");
  await gotoSegment(page, "Calendar");
  const longDay = new Date(`${ago(10)}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const cell = page.locator(`.calcell[aria-label^="${longDay}"]`);
  if (!(await cell.count())) await page.getByRole("button", { name: "Previous month" }).click();
  await expect(cell).toHaveAttribute("aria-label", /period, medium/);
  await expect(cell).not.toHaveAttribute("aria-label", /day$/i); // no "A really good day" reading on a day she never checked in
  // Mind and Patterns open; Patterns has no check-ins to read, and says so rather than inventing a pattern
  await gotoTab(page, "Mind");
  await gotoTab(page, "Patterns");
  await expect(page.locator(".viewpanel main")).not.toContainText(/of 32 logged days|32 check-ins/);
  await gotoSegment(page, "Report");
  await expect(page.locator(".viewpanel main h1")).toBeVisible();
  expect(errors, "no page error anywhere").toEqual([]);
});

/* ---------- Clue's own download: a password-protected zip, opened on the device (2026-12-21, src/lib/zipRead.js) ---------- */
const ZIP_PW = "s3cr&t^Pass$word";
/* The layout of a real Clue download (file and key names only); every value is invented. */
const clueMeta = (dueDate) => ({
  "consents.json": { Consents: [], ConsentsUpdateHistory: [] },
  "cycle_settings.json": {},
  "devices.json": [{ adjustId: "x", platform: "ios", appBuildName: "1" }],
  "pregnancy.json": [{ dueDate, endReason: null, createdAt: "2026-12-01", updatedAt: "2026-12-01" }],
  "profile.json": { profileData: { birth_year: 1990 } },
  "user.json": { email: "someone@example.com", firstName: "Example", analyticsId: "x" },
  "userModeEvents.json": [{ mode: "pregnancy", createdAt: "2026-12-01" }],
});
const clueZip = (files, password = ZIP_PW) => ({ name: "ClueDataDownload.zip", mimeType: "application/zip", buffer: Buffer.from(makeZip(Object.entries(files).map(([name, v]) => ({ name, text: JSON.stringify(v), password, descriptor: true })))) });
const ahead = (n) => ago(-n);

test("a locked Clue zip: asks for the password, refuses a wrong one, then shows what it found; no request is made", async ({ page }) => {
  const requests = [];
  await register(page, { stage: "Perimenopause", pcos: "no" });
  await gotoYou(page, "Privacy & your data");
  page.on("request", (r) => { if (!r.url().startsWith("data:") && !r.url().startsWith("blob:")) requests.push(r.url()); });
  const card = page.locator("#you-history");
  const tracking = JSON.parse(clueFile().buffer.toString());
  await card.getByLabel("Your export file").setInputFiles(clueZip({ ...clueMeta(ahead(90)), "measurements.json": tracking }));
  const lock = card.getByRole("region", { name: "This zip file is locked" });
  await expect(lock).toBeVisible();
  const pw = lock.getByLabel("Password for the zip file");
  await expect(pw).toHaveAttribute("type", "password");
  await expect(pw).toHaveAttribute("autocomplete", "off");
  await lock.getByRole("button", { name: "Open the file" }).click();
  await expect(lock.getByRole("alert")).toHaveText("Type the password to open the file.");
  await pw.fill("not-the-password");
  await lock.getByRole("button", { name: "Open the file" }).click();
  await expect(lock.getByRole("alert")).toHaveText("That password didn't open the file. Check it and try again. Nothing was changed.");
  await expect(pw).toHaveAttribute("aria-invalid", "true");
  await pw.fill(ZIP_PW);
  await pw.press("Enter");
  const found = card.getByRole("region", { name: "What we found" });
  await expect(found).toContainText("3 periods");
  await expect(found).toContainText("Read as a Clue export (beta).");
  await expect(found).toContainText("We read only period days and your due date; everything else in the download is ignored.");
  await expect(found).not.toContainText(/someone@example\.com|Example|1990|due date to/); // nothing else is shown; no due date outside pregnancy
  await found.getByRole("button", { name: /^Add 13 days to my log$/ }).click();
  await expect(card.getByRole("status")).toContainText("Added 13 days.");
  // the password is gone from the page, and nothing was sent
  await expect(card.locator("input[type=password]")).toHaveCount(0);
  expect(requests, "requests made while importing").toEqual([]);
  // Cancel at the password step changes nothing and forgets the file
  await card.getByLabel("Your export file").setInputFiles(clueZip({ ...clueMeta(ahead(90)), "measurements.json": tracking }));
  await card.getByRole("region", { name: "This zip file is locked" }).getByRole("button", { name: "Cancel" }).click();
  await expect(card.getByLabel("Your export file")).toBeVisible();
  await expect(card.locator("input[type=password]")).toHaveCount(0);
});

test("a Clue zip with nothing tracked says so; several loose files picked together work like the zip", async ({ page }) => {
  await register(page, { stage: "My Cycle", pcos: "no" });
  await gotoYou(page, "Privacy & your data");
  const card = page.locator("#you-history");
  await card.getByLabel("Your export file").setInputFiles(clueZip(clueMeta(ahead(90)), ""));
  await expect(card.getByRole("alert")).toHaveText("This is a Clue download, but it has no logged period days in it. Nothing was changed.");
  const loose = Object.entries({ ...clueMeta(ahead(90)), "measurements.json": JSON.parse(clueFile().buffer.toString()) }).map(([name, v]) => json(name, v));
  await card.getByLabel("Your export file").setInputFiles(loose);
  await expect(card.getByRole("region", { name: "What we found" })).toContainText("3 periods");
});

test("registering as pregnant: the due date in a Clue download is offered, and only set when she says so", async ({ page }) => {
  await page.goto(`${process.env.E2E_URL}/`);
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Continue for now" }).click();
  await page.locator(".stagecard", { hasText: "Pregnant" }).first().click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const due = page.getByLabel("When is your baby due? (optional)");
  await expect(due).toHaveValue("");
  await page.getByRole("button", { name: "Coming from another app? Bring your history" }).click();
  const panel = page.locator("#reg-history");
  await panel.getByLabel("Your export file").setInputFiles(clueZip(clueMeta(ahead(90))));
  await panel.getByLabel("Password for the zip file").fill(ZIP_PW);
  await panel.getByRole("button", { name: "Open the file" }).click();
  const found = panel.getByRole("region", { name: "What we found" });
  await expect(found).toContainText("This is a Clue download, but it has no logged period days in it.");
  await expect(found).toContainText("It does hold a due date:");
  await expect(found).toContainText("If your midwife or doctor gives you a different date, use theirs.");
  await expect(due).toHaveValue(""); // nothing is set until she says so
  await found.getByRole("button", { name: "Use this due date" }).click();
  await expect(due).toHaveValue(ahead(90));
  await expect(panel.getByRole("status")).toContainText("Your due date is set.");
  // an ended pregnancy is never offered
  await due.fill("");
  await panel.getByLabel("Your export file").setInputFiles(clueZip({ ...clueMeta(ahead(90)), "pregnancy.json": [{ dueDate: ahead(90), endReason: "ended" }] }, ""));
  await expect(panel.getByRole("alert")).toHaveText("This is a Clue download, but it has no logged period days in it. Nothing was changed.");
});
