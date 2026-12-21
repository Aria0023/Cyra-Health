# Policy cross-reference: Solia Health drafts against Clue's published policies

Date: 2026-12-21. Compared against Clue's Privacy Policy (last updated 28 September 2026) and Terms of Service
(last updated 24 June 2026), as supplied by the owner. Clue is a German company writing for EU law and a
server-based product; Solia is a US, on-device product. Many differences are therefore expected and are not holes.

Nothing here is legal advice. Every Solia page is still a draft waiting for attorney review. No wording was
taken from Clue; the comparison is of topics only.

How to read the last column:

- **Fixed now**: a sentence was added on 2026-12-21. It is true of the current build, or is a standard clause.
- **Needs owner**: a fact or business decision only the owner has.
- **Needs lawyer**: a legal judgement.
- **(GAP Mx / Sx)**: the hole was already listed in `PRIVACY-GAP-ANALYSIS.md` under that ID.

## 1. Privacy Policy (`public/legal/privacy.html`)

| Topic | Clue covers it? | Solia covers it? | Gap | Action |
|---|---|---|---|---|
| Types of data handled | Yes: account, usage, health data, all held on its servers | Yes: §2 (stays on device), §3 table (what can leave) | None. Solia's is more specific | None |
| Purposes of use | Yes, 12 numbered purposes | Yes: §3 "why" column, §4 | None | None |
| Hosting provider | Yes (cloud host) | Yes: §3 "Every connection", §5 (Render) | Log contents and retention still a placeholder | Needs owner + lawyer (GAP M2) |
| Messaging, email and push providers | Yes | Yes: §5 (Resend, email marketing service) | Email marketing service not chosen | Needs owner: `[EMAIL MARKETING SERVICE]` |
| Analytics and error-monitoring providers | Yes, several | Yes: §6 says there are none; own anonymous counts in §3 | None | None |
| Advertising and attribution partners | Yes, several ad networks | Yes: §6 says there are none | None | None |
| Phone tracking permission (iOS) | Yes | Not needed: the app does no tracking, so it never asks | None | None |
| Health app and wearable integrations | Yes | Yes: §2 (Apple Health, Health Connect), §3 (Oura, Terra), §10 | None | None |
| Social sign-in | Yes | Yes: §3 "Your account", §5 | None | None |
| Payments | Yes (merchant of record, FSA/HSA partner) | Yes: §3 "Pro and tips", §5 (Apple, Google, RevenueCat) | None. No FSA/HSA offer exists | None |
| Partnerships and employer or clinic access | Yes | Yes: §3 "Organizations" | None | None |
| AI features | Yes, including that AI conversations are kept | Yes: §3 AI rows, §6 (no training) | Provider retention and "no training" still placeholders | Needs lawyer (GAP M2) |
| Customer support data | Yes, names its help-desk tools | Thin: §3 "Contacting us" | The company that hosts the support mailbox is not named | Needs owner: which email provider; then add it to §5 |
| Research use of data | Yes, de-identified data for research | Not applicable: no research programme | Policy is silent. A "we do not use your data for research" line would be a new promise | Needs owner: decide whether to promise it |
| Recommendations and personalisation | Yes | Yes: §2 (patterns worked out on the device) | None | None |
| Website analytics and cookies | Yes, with cookie tables | Yes: §3 "This website" (no cookies, no trackers) | None | None |
| "Do Not Track" response | No | Was missing | California requires one sentence | **Fixed now**, lawyer to confirm (GAP S1) |
| Newsletters | Yes | Yes: §3 "Our email list", §10 | None | None |
| Surveys | Yes | Not applicable: none exist | None | None |
| Community chat | Yes | Not applicable: none exists | Must be added before any community launches | None now |
| Legal bases and consents | Yes (EU bases) | Yes: opt-in per feature (§3, health-data §4) | Whether per-feature opt-in meets the state consent standard | Needs lawyer (GAP M3, M4) |
| Where data is processed, transfers abroad | Yes (EU, US transfers) | Was missing | Countries not stated | **Fixed now** with a placeholder; needs owner (Render region and each provider's) |
| EU and UK users | Yes | Terms §2 says US only | No EU/UK notice, representative or transfer terms | Needs lawyer (GAP M9); needs owner: launch countries |
| User rights and how to use them, with a time limit | Yes (one month) | Yes: §10 (10 business days, 45 days), §11, §12 | Nobody is yet assigned to answer requests | Needs owner (GAP M6) |
| Complaint to a regulator | Yes | Partly: attorney general only after an appeal | No general complaint line | **Fixed now** (§10) |
| What happens when she deletes the app | Yes: says the account stays | Partly: §8 said uninstalling clears the device | Did not say what stays on the server, or that Pro keeps billing | **Fixed now** (§8, Terms §15) |
| What happens when she deletes the account | Yes | Yes: §10 | None | None |
| Retention periods | Partly | Yes: §3 per row, §8 | Two provider retention placeholders | Needs lawyer (GAP M2) |
| Security measures | Yes | Yes: §9 | None | None |
| Security tips for the user | Yes | Was missing | No advice on passcode, app lock, passphrase, exports | **Fixed now** (§9) |
| Children and age | Yes: 16 in the EU, 13 in the US | Yes: §13, Terms §2 | Sign-up has no age confirmation (see section 6) | Needs owner + lawyer (GAP M5) |
| Policy changes and notice | Yes | Yes: §15 (told in the app first) | None | None |
| Who is responsible, contact, data protection officer | Yes | Placeholders: §1, §16 | Entity, address and emails not filled in. A US company needs no DPO unless it serves the EU | Needs owner (GAP M1); lawyer on DPO |
| Prevailing language | Yes | Was missing from this page | Standard clause | **Fixed now** (§15) |
| Severability | In its Terms | Covered: the policy is part of the Terms (Terms §1, §23) | None | None |

## 2. Terms of Use (`public/legal/terms.html`)

| Topic | Clue covers it? | Solia covers it? | Gap | Action |
|---|---|---|---|---|
| Scope and acceptance | Yes | Yes: §1 | None | None |
| Changes to the terms | Yes | Yes: §14, §20.10 | None | None |
| Medical disclaimer | Yes | Yes: §3 and the disclaimer page | None | None |
| What the service is, free and paid parts | Yes | Yes: §7.1 | None | None |
| Account creation and keeping it safe | Yes | Yes: §6 | None | None |
| Paid plan, auto-renewal, cancelling | Yes | Yes: §7.3 | Free-week wording against California renewal law | Needs lawyer (already noted in §7.1) |
| Refunds | Yes | Yes: §7.3 (stores decide) | None | None |
| 14-day right of withdrawal | Yes (EU consumers) | No | Only needed if sold to EU or UK consumers | Needs lawyer, only if launching outside the US |
| One-off purchases (a paid report) | Yes | Not applicable: only Pro and tips are sold (§7.2, §7.4) | Add if a one-time product is ever sold | None now |
| Payment processors | Yes | Yes: §7.2 | None | None |
| User duties and banned uses | Yes | Yes: §10 | None | None |
| Intellectual property and licence | Yes | Yes: §9, §11, §12, §13 | DMCA agent not named or registered | Needs owner: `[DMCA AGENT NAME]` |
| Liability limits | Yes | Yes: §16, §17 | Cap amount | Needs lawyer (README item) |
| Predictions are estimates, not contraception | Yes | Yes: §3; disclaimer page | None | Strengthened on the disclaimer page |
| Term and ending | Yes | Yes: §15 | Did not say that leaving neither deletes the account nor stops billing | **Fixed now** (§15) |
| Availability and changes to the service | Yes | Yes: §14 | No promise of notice before a shutdown so she can export | Needs owner: decide whether to promise notice |
| Assignment | Yes | Yes: §23 | None | None |
| Governing law and courts | Yes (Germany) | Yes: §21 (California) | County not filled in | Needs owner: `[COUNTY]` |
| Dispute resolution | Yes (no arbitration) | Yes: §20 (arbitration, 30-day opt-out) | Provider and terms | Needs lawyer (README item) |
| Severability | Yes | Yes: §23 | None | None |
| Prevailing language | Yes | Yes: §23 | None | None |

## 3. Consumer Health Data Policy (`public/legal/health-data.html`)

Clue has no separate page of this kind; the rows compare the topics its privacy policy covers for health data.

| Topic | Clue covers it? | Solia covers it? | Gap | Action |
|---|---|---|---|---|
| Categories of health data and why | Yes | Yes: §1 | None | None |
| Where it comes from | Yes | Yes: §2 | None | None |
| Who it is shared with | Yes | Yes: §3 | None | None |
| Collection by other companies across sites | Lists its ad partners | Was missing | Nevada requires a statement | **Fixed now** (end of §3), lawyer to confirm (GAP S3) |
| Consent and withdrawing it | Yes | Yes: §4 | Consent standard | Needs lawyer (GAP M4) |
| Rights, time limit, appeal | Yes | Yes: §5 | None | None |
| How to review and change data | Yes | Was missing | Nevada requires it | **Fixed now** (§5) (GAP S3) |
| How changes are announced | Yes | Was missing on this page | Nevada requires it | **Fixed now** (new §7; Contact is now §8) (GAP S3) |
| Security and access | Yes | Yes: §6 | None | None |

## 4. Medical and AI Disclaimer (`public/legal/medical-disclaimer.html`)

| Topic | Clue covers it? | Solia covers it? | Gap | Action |
|---|---|---|---|---|
| Not medical advice, not a diagnosis | Yes | Yes | None | None |
| Emergencies | Not clearly | Yes: 911 and 988 at the top | None | None |
| Predictions are estimates, not contraception | Yes | Yes | Did not say why they can be off | **Fixed now**: added that it holds however regular the cycle, and that missed entries change predictions |
| A plain "what the app does not do" list | No | Was spread over sections | No single list | **Fixed now** (new first section) |
| AI answers can be wrong | Yes | Yes | None | None |
| Imported history may be misread | Not applicable | Was missing | Import is new and in beta | **Fixed now** (new section) |
| Wearable readings can be wrong | Partly | Yes | None | None |

## 5. Topics Solia covers that Clue does not

- A plain list of what never leaves the device (Privacy §2) and of what Solia never does (§6).
- How legal demands for reproductive health information are handled (§7).
- California table of categories, sources and recipients (§11); other US state rights (§12); Global Privacy Control (§10).
- A breach section naming the FTC Health Breach Notification Rule (§14).
- A separate consumer health data policy for Washington, Nevada and Connecticut.
- Arbitration with an opt-out, Apple and Google store terms, copyright complaints, affiliate disclosure (Terms §8, §13, §20, §22).
- Free-week and tip terms (Terms §7.1, §7.4).
- A stand-alone Medical and AI Disclaimer.

## 6. Sign-up: age and consent

- **Consent**: the last sign-up step has a required box that is never pre-ticked. It reads "I agree to the Terms &
  Privacy Policy" only once the policy links are set (`VITE_TERMS_URL`, `VITE_PRIVACY_URL`); until then it reads
  "I agree to how Solia Health handles my data, as described above". So today nobody is agreeing to the Terms
  by name. That is correct while they are drafts, and must be switched on at launch (GAP M1).
- **Age**: there is no age confirmation. The optional "age band" question is not a gate. The Terms and Privacy
  Policy say 13+ (with a parent's permission under 18), but nothing in the app asks. (GAP M5)
- **Recommendation (not built)**: once the lawyer sets the minimum age, add one required line to the consent step,
  such as a box "I am 18 or older" (or the chosen age), and block sign-up without it. Keep the store age ratings
  the same as that number.

## 7. Needs owner (in one place)

1. Company legal name, state, type, mailing address (GAP M1).
2. Support, privacy and legal email addresses, and who answers them within the deadlines (GAP M6).
3. County for court venue.
4. DMCA agent name, and registration with the Copyright Office.
5. Effective date for every page.
6. Email marketing service.
7. **New**: countries where the server and each provider handle data (Render region first).
8. **New**: which company hosts the support mailbox, so it can be named in Privacy §5.
9. **New**: whether to promise "we do not use your data for research".
10. **New**: whether to promise advance notice before shutting the service down.
11. Launch countries: US only, or also EU/UK (changes a great deal; GAP M9).

## 8. Needs lawyer (in one place)

1. Minimum age and the age confirmation at sign-up (GAP M5).
2. Whether per-feature opt-ins meet the health-data consent standard; CMIA authorisation (GAP M3, M4).
3. Provider contracts and the retention and "no training" placeholders (GAP M2).
4. EU/UK exposure, right of withdrawal, data protection officer, transfer terms (GAP M9), only if launching there.
5. Confirm the new "Do Not Track" sentence and the three Nevada additions (GAP S1, S3).
6. Free-week wording against the California Automatic Renewal Law; arbitration provider; liability cap.
7. The rest of the open items in `PRIVACY-GAP-ANALYSIS.md` Part 5 (S2, S4 to S12, N1 to N6), which this
   comparison did not change.

## 9. What changed on 2026-12-21

- `privacy.html`: "Do Not Track" paragraph (end of "This website"); "Where information is handled" (end of §5, with
  a placeholder); "If you only remove the app" (§8); "What you can do" security tips (§9); complaint line (§10);
  English-version line (§15).
- `health-data.html`: third-party collection statement (end of §3); "Reviewing and changing your data" (§5); new
  §7 "Changes to this policy" (Contact is now §8).
- `terms.html`: §15 says leaving does not delete the account or cancel Pro, and points to the Privacy Policy.
- `medical-disclaimer.html`: "What Solia Health does not do" list; fuller birth-control paragraph; "History brought
  from another app".
