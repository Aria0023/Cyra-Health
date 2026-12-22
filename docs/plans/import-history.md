# Bring your history: period days from another app's export

Owner request 2026-12-21: let a woman bring her period history from another app into Solia Health, Clue and Flo
first. The owner has no sample export files, so this plan records exactly what each format claim rests on, and the
app's words never go further than that. Branch `feat/import-history`.

## The short version

| Source | File she picks | What comes in | How sure |
| --- | --- | --- | --- |
| Clue, current export | the zip Clue sends (opened in the app with her password), or `measurements.json` from the unzipped download | Period days with flow (light, medium, heavy), spotting | **Agreed by four open-source readers. Not checked against a real file.** |
| Clue, older Android backup | `ClueBackup.cluedata` | Period days with flow, spotting | **Best effort.** One converter confirms the outer shape; the fields come from readers written without a sample. |
| Flo | the zip, or the `.json` file from the unzipped download | Period days (start to end of each period). No flow level. | **Agreed by three open-source readers. Not checked against a real file.** |
| Any app, or her own list | a `.csv` with a `date` column | Period days, optional flow | **Reliable.** Solia's own documented format. |
| Apple Health | (not built) | | Out of scope for now; see "Later". |

Nobody here has opened a real Clue or Flo export. Neither company publishes its file format. So the app says
"Clue and Flo exports (beta)", every import shows a preview first, and the CSV path is always offered.

**What the owner should do to check fidelity:** ask for her own export from Clue and from Flo (or ask a tester who
uses them), try each file on the preview site, and compare the preview's counts and a few calendar months with the
other app. Anything in "Left out" that should have come in, or a file that is not recognised, tells us what to fix.
Please do not send the files anywhere or commit them: the counts in the preview are enough to report a problem.

## What was researched, and where

Read on 2026-12-21 from public repositories (github.com / raw.githubusercontent.com). These are other people's
readers of the files, not the vendors' documentation. Some of them cite each other, so "four readers agree" is weaker
than four independent confirmations.

### Clue, current export (`measurements.json`)

How she gets it, according to these projects: Clue's settings have "Download my data"; Clue emails a link to a
**password-protected zip** and shows the password in the app. (Clue's help article is cited by two of the projects:
`support.helloclue.com/hc/en-us/articles/17320910724125`. It was not opened for this work, so the menu path is not
stated as fact in the app; the app says "Ask for a download of your data in Clue's settings".)

| Claim | Source | Confidence |
| --- | --- | --- |
| The file is a JSON array of `{ type, date, value }` (some carry `id`) | [fabfabretti/clue-to-drip `script.js`](https://github.com/fabfabretti/clue-to-drip/blob/main/script.js); [forcegk/clue2drip `clue2drip_convert.py`](https://github.com/forcegk/clue2drip/blob/main/clue2drip_convert.py); [Mensinator `ClueImport.kt`](https://github.com/EmmaTellblom/Mensinator/blob/main/app/src/main/java/com/mensinator/app/business/ClueImport.kt); [avandekleut/cycle-export-visualizer `index.html`](https://github.com/avandekleut/cycle-export-visualizer/blob/main/index.html) | High (four readers) |
| `date` is `YYYY-MM-DD` | cycle-export-visualizer (`toDay` splits on `-`), Mensinator (`LocalDate.parse`) | High |
| A period day is `type: "period"` with `value: { option }` | clue-to-drip, clue2drip, cycle-export-visualizer | High |
| ...or `value` is a list of `{ option }` | Mensinator reads `value` as an array | One reader. Solia accepts both shapes. |
| Options are `light`, `medium`, `heavy`, `very_heavy` | [clue-to-drip `conversionrules.md`](https://github.com/fabfabretti/clue-to-drip/blob/main/conversionrules.md) (its changelog: "Fixed missing conversion for period/very_heavy"); clue2drip has the first three | High for the first three; `very_heavy` from one reader plus a survey |
| Spotting is its own `type: "spotting"` | clue-to-drip, clue2drip | High (two readers) |
| Older exports kept spotting as a period option | [Nodea `import-clue.ts`](https://github.com/aliceout/Nodea/blob/main/packages/web/src/app/flow/Cycle/lib/import-clue.ts) comment | One reader. Solia accepts it. |
| Other types exist: `pain`, `feelings`, `energy`, `discharge`, `bbt`, `sex_life`, `tags`, `notes`, ... | all of the above | High that they exist; Solia does not read them |

Mapping into Solia: `light` → Light, `medium` → Medium, `heavy` → Heavy. `very_heavy` → **Heavy**, and the preview
says so. It is never mapped to Flooding: in Solia, Flooding means soaking a pad or tampon hourly and carries a
see-someone-now line, which a label from another app must not trigger. An option this reader does not know comes in
as a period day without a flow level, and is counted. `spotting` → Spotting (never a period day, as everywhere in
Solia).

### Clue, older Android backup (`ClueBackup.cluedata`)

| Claim | Source | Confidence |
| --- | --- | --- |
| A JSON object with a `data` array of per-day objects | [isosphere/Clue-Period-Tracker-Backup-Converter `clue-to-excel.py`](https://github.com/isosphere/Clue-Period-Tracker-Backup-Converter/blob/master/clue-to-excel.py) (asserts `'data' in json_structure`, then reads each day's keys) | Medium (one converter that clearly ran on a real file, but it never names the keys) |
| Each day has `day` (a date or date-time) and `period` as a plain string (`spotting`, `light`, `medium`, `heavy`) | [koulaxizis/oros `cycle/import.js`](https://github.com/koulaxizis/oros/blob/main/cycle/import.js); Nodea `import-clue.ts`; [bloom `clue_parser.dart`](https://github.com/kashifulhaque/bloom/blob/main/lib/features/import/clue_parser.dart) | **Low to medium.** Three readers agree with each other, but none shows a sample, and bloom's own notes call this "partly verified". |

So this one is best effort. A `period` value that is not one of the four words is **not** guessed to be a period day;
it is counted under "entries that aren't period days". The day is taken as written (`2019-03-04T00:00:00Z` is 4
March), never converted through a time zone.

### Flo

How she gets it, according to these projects: Flo has no export button; she asks Flo's support for a copy of her
data and gets a password-protected zip with a JSON file. (Flo's help article is cited by one project:
`help.flo.health/hc/en-us/articles/360054973811`. Not opened for this work.)

| Claim | Source | Confidence |
| --- | --- | --- |
| Periods are in `operationalData.cycles[]` | [Mensinator `FloImport.kt`](https://github.com/EmmaTellblom/Mensinator/blob/main/app/src/main/java/com/mensinator/app/business/FloImport.kt); [SaraVieira/flo-to-drip `src/formatjson.js`](https://github.com/SaraVieira/flo-to-drip/blob/main/src/formatjson.js); [BOBER3r/flo-export-mcp `src/flo/parse.ts`](https://github.com/BOBER3r/flo-export-mcp/blob/main/src/flo/parse.ts) | High (three readers) |
| Each has `period_start_date` and `period_end_date`; every day between is a period day | the same three | High |
| Dates are `YYYY-MM-DD` | Mensinator parses them as ISO local dates | Medium |
| ...or `YYYY-MM-DD 00:00:00.0` | flo-export-mcp's test fixture (synthetic) | One reader. Solia takes the first ten characters, so both work. |
| `period_intensity` is JSON text mapping the period-day index to 0–3 (spotting, light, medium, heavy) | flo-export-mcp only | **Low.** One source, and the meaning of each number is that author's reading. |
| Symptoms and moods are in `point_events_manual_v2[]` with `category` / `subcategory` | Mensinator (two pairs only), flo-export-mcp | Low for anything beyond their existence; the array has been seen in three different places in the file |

Mapping into Solia: every day from a period's start to its end is a period day **without a flow level**. Flow is not
read from Flo files, and the preview says so. A period with no end date is its start day only. One that ends before
it starts, or runs longer than 20 days, is left out and counted (a "period" that long is a logging slip, and
shortening it would be inventing her data).

### CSV (Solia's own format)

One row per period day. A `date` column (`YYYY-MM-DD`; `YYYY/MM/DD` and `YYYY.MM.DD` are read too) and an optional
`flow` column: `spotting`, `light`, `medium`, `heavy` (also `1`, `2`, `3`), or blank for a period day without a
level. `none`, `no` or `0` means not a period day. Commas, semicolons or tabs; a header row or none; other columns
are ignored. Day-first and month-first dates (`03/04/2026`) are **not** guessed: they are counted as unreadable, so
she sees it in the preview. The app hands her a template ("Get a CSV template").

## What comes in, and what never does

Comes in: the date, whether it is a period day, and a flow level where the mapping is plain.

Never comes in: cramps and every other symptom, moods, discharge, temperature, tests, sex, tags, weight, sleep,
notes or any other free text, and Flo's pregnancy flag. Cramps were considered (Clue's `pain` / `period_cramps` is
well attested), but Clue records it as present or absent and Solia stores a severity from 1 to 3, so bringing it in
would mean inventing a severity. Other kinds of entry are counted, and the preview names up to six of the kinds
(their type names only, such as "pain"; never a value, never a note).

## How it behaves

- **On the device only.** A file input and `FileReader`; the text goes to `src/lib/importHistory.js`, a pure module.
  No request is made. A unit test pins that neither the module nor its screen contains a network or storage call,
  and the e2e spec asserts no request during an import.
- **Preview first, always.** "42 periods, from Jul 2023 to Sep 2026", period and spotting days, which format it was
  read as, how many days will be added, how many she already has, and a "Left out" list. One button adds; Cancel
  changes nothing.
- **Her own entries win.** A date that already has any entry in her log is never touched, even if that entry has no
  period on it. This is checked again at the moment she taps Add.
- **Undo.** "Undo this import" removes exactly the days the last import added, for as long as the app stays open
  (it survives moving around the app, not a reload). A day she has edited since is kept.
- **Marked.** Each day brought in is `{ date, sym: {}, period, flow, src: "import" }`. The marker is what undo and
  the rules below key on. Editing such a day in the check-in form saves it as her own entry, without the marker.
- **Limits.** 20 MB; dates from 1990-01-01 to today; at most 6,000 days and 400,000 entries per file; one day per
  date (a period day beats spotting; otherwise the first wins).
- **Never crashes on a strange file.** Anything not recognised: "We couldn't read this file. Nothing was changed."
  with the CSV path. A zip this can't open: "Unzip it on your phone or computer, then choose the files inside."
- **Free in the free week, Pro after it (owner decision 2026-12-22; before that it was free for everyone).** Once
  the free week is over without Pro the You card shows the lock line and "See what Pro adds" instead of the picker
  (`lib/trial.js` `canImportHistory`; `lib/plan.js` `historyImport`), only where the free-week gate is on.
  Registration is never locked. What an earlier import added stays, and so do reading, exporting and deleting.

### Zip files (opened on the device since 2026-12-21, `src/lib/zipRead.js`)

Both vendors send a password-protected zip. The app now opens it itself, so she no longer has to unzip first:

- **How.** She picks the `.zip`. If it is locked the app asks for "the password the other app gave you", decrypts
  with the traditional PKWARE cipher ("ZipCrypto") written in `zipRead.js`, and inflates with the platform's
  `DecompressionStream("deflate-raw")`. No library was added. The bytes and the password stay in the page's memory
  for as long as the password step is open; neither is saved, logged or sent, and no request is made (pinned by
  `e2e/import-history.spec.mjs`).
- **Checked against a real file.** One real Clue download (the owner's, December 2026) was opened with this code:
  a ZipCrypto zip, deflate, sizes in data descriptors, 13 JSON files. That download held **no tracking file**, because
  nothing had been logged in that account. So the zip layout and the 13 non-tracking files are confirmed; the
  tracking file's format (`measurements.json`) is still unconfirmed, and the app still says "beta". No value from
  that download is in the code, the tests or this document; every fixture is synthetic.
- **What a Clue download holds, and what is read.** `appstore`, `consents`, `consumables`, `cycle_settings`, `devices`,
  `integrations`, `notifications`, `playstore`, `pregnancy`, `profile`, `push`, `user`, `userModeEvents` (all `.json`),
  plus the tracking file when something was logged. Read: period days (the tracking file, found by its content, not
  its name) and the **due date** in `pregnancy.json` (`[{ dueDate, endReason, createdAt, updatedAt }]`). Everything
  else is recognised only by its key names so the app can say "This is a Clue download"; no value in those files
  (email, name, year of birth, device and advertising identifiers, push token, consents, purchases) is read into the
  record, shown or kept. The preview says: "We read only period days and your due date; everything else in the
  download is ignored."
- **The due date.** Offered only on registration's pregnancy step while the due-date field is empty; only a
  pregnancy with no `endReason`; only inside the field's own bounds (`dueDateBounds`); never set until she taps
  "Use this due date" or ticks "Also set my due date to …". The You card is not shown in pregnancy, so nothing is
  offered there.
- **Several loose files.** The picker takes several files at once (the unzipped folder); they are read like the zip.
- **Limits and refusals.** 20 MB for what she picks; at most 200 entries; 20 MB per entry and 40 MB in all once
  inflated (enforced while inflating, not from the header); CRC-32 checked on every entry; entry names with `..`, a
  leading slash, a backslash, a drive letter or a control character refuse the whole zip; only `.json`, `.cluedata`,
  `.csv` and `.txt` entries are opened. A wrong password: "That password didn't open the file." AES-encrypted,
  zip64 or multi-disk zips, and web views without `DecompressionStream("deflate-raw")` (iOS before 16.4, Android
  WebView before 103): "We couldn't open this zip file here. Unzip it on your phone or computer, then choose the
  files inside." A truncated zip: "This zip file looks damaged or incomplete."
- **Not verified.** Flo's zip (no sample; if it uses AES she gets the "unzip it" line), and the password step on a
  real phone.

## Imported days in the rest of the app

They count as period days everywhere cycles are worked out: the calendar, cycle list, predictions, cycle lengths in
the reports, "Cycles varying by 7+ days". They are **never** counted as check-ins (`engine.js isImported`):

- no day reading (`dayScore` is null), so no colour on the calendar and no place in an average;
- not in "N of the last 30 days", the 30-day summary, Patterns' findings or rings, the weekly review, the clinician
  and detailed reports' "days logged" and symptom counts, or the AI summary's `daysLogged`;
- **What's affecting me:** imported days set where her cycles start, and are never a "logged day without the
  symptom". Without this, three imported cycles followed by three logged ones would read as "cramps on 40 of 60
  days in your last 3 cycles, against 0 of 12 before". A unit test builds exactly that case, with and without the
  marker. "Heavy flow lately" is not stated while either side holds imported days;
- not a "First week tracked" milestone, and not what makes her an "existing user" for a promotion.

"Days logged" on You → Privacy & your data does include them: it counts the days in her record, and backup and
delete cover them.

## Code

- `src/lib/importHistory.js` (new, pure): `parseImport`, `planImport`, `applyImport`, `undoImport`, `dayOf`,
  `IMPORT_LIMITS`, `CSV_TEMPLATE`. `src/lib/importHistory.test.mjs`: synthetic fixtures for each format, strange
  files, limits, merge, undo, and the rest-of-the-app rules.
- `src/components/ImportHistory.jsx` (new): pick → preview → done. Used twice: registration's cycle step
  ("Coming from another app? Bring your history", closed until opened, never required) and its own card on
  You → Privacy & your data (`#you-history`, under backup and restore; not shown in pregnancy). No new tab.
- `engine.js`: `isImported`, `insights().checkins`, `dayScore`. `affecting.js`, `insights.js`, `visitReport.js`,
  `clinicianSummary.js`, `detailedReport.js`, `aiSummary.js`: check-in counts skip imported days.
- `record.js`: `DayEntry.src` documented and validated. No new record key.
- `e2e/import-history.spec.mjs`, `e2e/import-history-axe.spec.mjs`.

## Later

- **Check against real files** (above). Until then the label stays "beta".
- **Apple Health export** (`export.zip` with a large `export.xml`): out of scope now. It needs zip reading and a
  streaming XML scan; menstrual flow records there are well documented by Apple, so it would be a reliable path
  for iPhone users of any app that writes to Health. Flo's periods reportedly are not written to Health.
- **Flo flow level** and **Clue cramps**: only after a real export confirms the fields and the owner decides how a
  present/absent symptom should map to Solia's 1–3.
- **drip and Mensinator** (open-source apps with documented formats) would be cheap, reliable additions.
- The website does not mention this feature yet (owner to decide).
