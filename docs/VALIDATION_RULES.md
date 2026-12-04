# Validation Rules — FileSure CIN & LLPIN Checker

Status: **Validation policy defined and approved (4 Dec 2026). Engine implemented in `src/lib/` (R2). State-code investigation ongoing**: 17 codes recognised (provisional first-release set), 21 unresolved and returning Needs review. Priority for further research: TN, HR, KL, RJ, PB. · Last researched: 4 Dec 2026 · Plan version: V2.2

This document is the single source of truth for what the checker accepts, rejects and decodes.
Every rule names its evidence. Application code must not contain a rule that is not listed here.

**What the checker does:** checks the _format_ of an identifier and decodes what the identifier itself encodes.
**What it does not do:** confirm that a company/LLP exists, is active, or that its CIN is current. A CIN is
reissued when listing status, activity, state or company type changes (MoSPI, Table 1), so decoded fields
describe the company _as encoded when that CIN was issued_.

---

## 1. Evidence tiers

| Tier  | Meaning                                                                         | Use                                                |
| ----- | ------------------------------------------------------------------------------- | -------------------------------------------------- |
| **A** | Government source: MCA data published on data.gov.in, or a MoSPI / MCA document | Recognised; drives behaviour                       |
| **B** | Consistent across several secondary sources, no government confirmation yet     | Recognised for now; flagged for verification       |
| **C** | Our own product decision (normalisation, UX)                                    | Documented here; not a claim about MCA             |
| —     | No reliable evidence                                                            | Never invented; such codes return **Needs review** |

### Sources

| ID  | Source                                                                                                                                                                                                                                                                                                                                                                                                                    | What it supports                                                                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | MCA Company Master Data, data.gov.in — resource "Registrars of Companies (RoC)-wise Company Master Data", contributor Ministry of Corporate Affairs. https://www.data.gov.in/resource/registrars-companies-roc-wise-company-master-data — viewed 4 Dec 2026 via the site's per-state Preview (10 rows per state)                                                                                                          | Real CINs/LLPINs, state codes, class labels, listing status                                                                                                                                                            |
| S2  | MoSPI, _Classifying Non-Financial Private Corporate (NFPC) Sector – Issues and Efforts_, 12 Mar 2021. https://mospi.gov.in/sites/default/files/publication_reports/Classifying%20Non-Financial%20Private%20Corporate%20%28NFPC%29Sector%20%E2%80%93%20Issues%20and%20Efforts%2012.03.2021.pdf                                                                                                                             | Four real CINs (Table 2); CIN reissue reasons (Table 1); GOI/SGC as PSU identifiers; industry code unreliable for sector                                                                                               |
| S3  | MoSPI, _Annual Survey of Industries — Instruction Manual 2023–24_, §3.3.3 "Corporate Identity Number (CIN)", printed p. 21. https://mospi.gov.in/sites/default/files/asi_results/Instruction-Manual-2023-24.pdf — **archived by MoSPI**; now only reachable via https://www.mospi.gov.in/additional-legacy-data. Reading supplied by project owner; keep a copy in `docs/sources/`.                                       | FLC and FTC meanings                                                                                                                                                                                                   |
| S4  | MCA notice archive — Telangana CINs recoded from `AP` to `TG`. https://www.mca.gov.in/MinistryV2/noticearchieve.html                                                                                                                                                                                                                                                                                                      | State codes can be recoded                                                                                                                                                                                             |
| S5  | MCA, _List of LLPs 2012_ (PDF). https://www.mca.gov.in/Ministry/pdf/List%20of%20LLPs-2012.pdf                                                                                                                                                                                                                                                                                                                             | LLPIN format `AAA-NNNN`                                                                                                                                                                                                |
| S6  | Secondary guides (FalconEbiz, IndiaFilings, ClearTax, Wikipedia)                                                                                                                                                                                                                                                                                                                                                          | Tier B code meanings only                                                                                                                                                                                              |
| S7  | NSE-hosted corporate filings, checked by project owner, 4 Dec 2026. They identify registered offices and incorporation certificates issued by the relevant ROC. **S7a (Delhi):** https://nsearchives.nseindia.com/corporate/532811_17022025134704_IntegratedFinancial.pdf · **S7b (West Bengal):** https://nsearchives.nseindia.com/corporates/offerdocument/scheme/AHLUCONT_17032026122608_Scheme_Ahluwalia_Website_.pdf | Real CINs for DL (S7a) and WB (S7b)                                                                                                                                                                                    |
| S8  | MCA _Monthly Information Bulletin_, June 2024, Table 13 "State Abbreviations". https://www.mca.gov.in/bin/dms/getdocument?mds=ufb472J7Xw4%252BNuStNOdCTQ%253D%253D&type=open                                                                                                                                                                                                                                              | A **general** state-abbreviation table, not a CIN specification (project owner's review). **Never used alone as evidence** for recognising a CIN state code; may only corroborate a code already backed by a real CIN. |

**State-code evidence tiers** (used in §5.3 and `data/state-codes.json`):

1. **MCA data**: a real CIN in MCA Company Master Data (S1), or printed in a government publication (S2).
2. **Official filing**: a real CIN in an official corporate or stock-exchange filing (S7).
3. **Documented historical**: a former code documented by an official MCA notice (S4).
4. **Unresolved**: no qualifying evidence. These return **Needs review**, never Invalid. Generic state
   abbreviations (vehicle/RTO, GST, ISO) are **not** accepted as evidence of CIN encoding.

**data.gov.in caveats (S1):** the resource note says "The data upto 3rd November 2023", yet the preview
returns CINs incorporated in 2026 (e.g. `U62099JK2026PTC019506`). Treat it as a periodically refreshed
snapshot, not live MCA status. The catalogue shows a "Data API" tab; API use needs a data.gov.in account
key and is **out of MVP scope** (a key cannot be kept secret in a frontend-only app).

---

## 2. Input processing (applies to every entry)

| #   | Rule                                                                                                                                                                                                                                                                                               | Tier                           |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| P1  | **Newlines are the only separator.** Each physical line is one entry. Commas, semicolons, tabs and other punctuation are _not_ separators and are _not_ removed.                                                                                                                                   | C (assignment: "one per line") |
| P2  | Leading/trailing whitespace is trimmed. Lines that are empty after trimming are skipped and not counted.                                                                                                                                                                                           | C                              |
| P3  | Line numbers always refer to the user's original physical line.                                                                                                                                                                                                                                    | C                              |
| P4  | **Ordinary internal spaces (U+0020) are removed**, with info note _"Spaces removed"_. (Decision A1.)                                                                                                                                                                                               | C                              |
| P5  | Invisible formatting characters — zero-width space/joiner (U+200B–U+200D), BOM (U+FEFF), no-break space (U+00A0) — are removed, with info note _"Invisible characters removed"_. Applies at the ends too: P5 runs before trimming, so a leading/trailing BOM or NBSP is removed **with** the note. | C                              |
| P6  | Lowercase ASCII letters are uppercased, with info note _"Converted to uppercase"_.                                                                                                                                                                                                                 | C                              |
| P7  | **Unicode lookalikes are never converted** (e.g. Cyrillic `А`, full-width `Ｌ`). They produce a structural error naming the character and position.                                                                                                                                                | C                              |
| P8  | Internal tabs and punctuation are left in place and reported as invalid characters (with position).                                                                                                                                                                                                | C                              |
| P9  | `rawInput` (exactly as pasted, untrimmed) is preserved on every result and in CSV export, separate from `normalized`.                                                                                                                                                                              | C                              |

## 3. Detection

After normalisation:

1. Matches `^[A-Z]{3}-?[0-9]{4}$` → **LLPIN**.
2. Length 21 → **CIN** (structural checks report what is wrong).
3. Length 7 or 8 and contains a letter → **LLPIN attempt** (LLPIN checks report what is wrong).
4. Otherwise → **Unrecognised format**. The errors are listed most specific first (**E2**), so the
   row's headline is the most useful one:
   1. **E1, embedded identifier.** If the line contains exactly one complete, well-formed identifier
      (CIN `[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}` or LLPIN `[A-Z]{3}-\d{4}`) with extra characters
      around it, the error names the identifier and the extra characters with their positions:
      _"Extra characters around what looks like a CIN: 'CIN:' before it (positions 1–4). Remove
      them and check again; nothing was removed automatically. The CIN-shaped part is
      L17110MH1973PLC019786."_ The extra characters come first so a truncated result row still
      shows them.
      To avoid false positives the identifier must be cut off on both sides, by a character that
      cannot be part of an identifier (not a letter, digit or hyphen) or by whitespace in the
      pasted line. So `L17110MH1973PLC0197866` (extra digit) and `XL17110MH1973PLC019786` are
      **not** reported: which character is wrong cannot be known. Two or more candidates on one
      line are not reported as embedded either. The line stays **Invalid**; nothing is extracted,
      repaired or decoded, and `rawInput` is kept as pasted.
   2. If the value contains `,` `;` `|` or a tab, an error names that character with every position
      it occurs at and says _"Enter one identifier per line: only new lines separate identifiers."_
      (P1, T17). **These characters are never separators**: the line stays one entry and is rejected.
   3. Always, last: _"Expected a 21-character CIN or an LLPIN like AAA-1234; got N characters."_ (T20)

**Positions.** Lengths and positions count characters (Unicode code points), so an emoji counts as
one character. Every positioned issue carries two lists:

- `positions`: in the **normalised** identifier, the value shown in the result row. Messages use
  these, because CIN fields are defined by position (e.g. "Positions 16–21 (registration number)").
- `rawPositions`: the same characters mapped back to the **raw pasted line** (before trimming and
  removal of spaces and invisible characters), so the UI can highlight the user's own text. A
  character we inserted (the LLPIN hyphen, L2) has no raw position.

Both lists are **Unicode code-point** positions (1-based). Browser APIs such as
`setSelectionRange` and DOM `Range` use UTF-16 offsets, where an emoji takes two units; convert
with `codePointToUtf16Range()` in `src/lib/positions.ts`. The results UI renders identifiers with
`Array.from()` (code points), so it indexes positions directly.

## 4. Result statuses

| Status            | When                                                           | Badge   |
| ----------------- | -------------------------------------------------------------- | ------- |
| **Valid**         | Structure correct, all codes recognised, no warnings           | green ✓ |
| **Valid · notes** | As Valid, plus one or more semantic warnings (§5.5)            | amber ⓘ |
| **Needs review**  | Structure correct, but a state or class code is not recognised | slate ? |
| **Invalid**       | Any structural error                                           | red ✕   |

Info notes from normalisation (P4–P6, L2, L3) are always shown on the row and in the detail view, but they
do **not** change the status: a normalised identifier stays _Valid_. Only semantic warnings (§5.5) produce
_Valid · notes_.
**Duplicate** is a flag on a row, not a status.
Decoded fields (listing, state, year, class…) are produced only when the identifier has no
structural errors. An Invalid row shows what is wrong, not a partial decode.

## 5. CIN rules

### 5.1 Structure (21 characters) — Tier A (S1, S2)

| Pos   | Field                 | Rule                                                                                  | Error if broken                                                                   |
| ----- | --------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 1     | Listing status        | `L` or `U`                                                                            | "Position 1 must be L (listed) or U (unlisted); found 'X'."                       |
| 2–6   | Industry code         | 5 digits                                                                              | "Positions 2–6 (industry code) must be digits; found 'A' at position 4."          |
| 7–8   | State code            | 2 letters A–Z                                                                         | "Positions 7–8 (state code) must be letters."                                     |
| 9–12  | Year of incorporation | 4 digits, **not after the current year in India (Asia/Kolkata)**, computed at runtime | "Year 2031 is in the future." · "Year 0000 is not a valid year of incorporation." |
| 13–15 | Class                 | 3 letters A–Z                                                                         | "Positions 13–15 (company class) must be letters."                                |
| 16–21 | Registration number   | 6 digits                                                                              | "Positions 16–21 (registration number) must be digits; found 'O' at position 21." |

All structural errors are reported, not just the first. Year `0000` is Invalid (there is no year zero). No other lower bound on year (Wipro, S2: 1945; A12).
**No replacement character is ever suggested** (no "did you mean 0?"): an O/0 or I/1 guess could
turn a wrong CIN into a different real company's CIN. Non-ASCII characters are named with their
code point, e.g. _"non-Latin character 'А' (U+0410)"_, so lookalikes are visible.

### 5.2 Industry code — Tier A (S2)

Shown **raw only** (e.g. `17110`). No sector name is derived: CINs carry codes from different NIC versions
(S1 shows both `63040` (2004-era) and `62099` (2008-era) codes; old AP companies carry `99999`), and MoSPI
documents companies misclassified when CIN codes are read naïvely.

### 5.3 State codes

Machine-readable copy: `data/state-codes.json` (the app imports only its `recognised` list).
Display format: code + current name, with a historical note where relevant.

**Recognised (17 codes)**

| Code   | State / UT                                  | Tier                        | Evidence (real CIN)                             | Source |
| ------ | ------------------------------------------- | --------------------------- | ----------------------------------------------- | ------ |
| AN     | Andaman & Nicobar Islands                   | MCA data                    | `U01500AN2024PTC006120`                         | S1     |
| AP     | Andhra Pradesh                              | MCA data                    | `U99999AP1966PLC001119`                         | S1     |
| AS     | Assam                                       | MCA data                    | `U52100AS2001PTC006592`                         | S1     |
| CH     | Chandigarh                                  | MCA data                    | `U63040CH1995PTC016830`                         | S1     |
| DL     | Delhi                                       | Official filing             | `L45101DL1979PLC009654`                         | S7     |
| GA     | Goa                                         | MCA data                    | `U85194GA2004PTC003482`                         | S1     |
| GJ     | Gujarat                                     | MCA data (gov. publication) | `U72900GJ2007PLC105869`                         | S2     |
| JK     | Jammu & Kashmir                             | MCA data                    | `U63000JK2012PTC003652`                         | S1     |
| KA     | Karnataka                                   | MCA data (gov. publication) | `L32102KA1945PLC020800`                         | S2     |
| LD     | Lakshadweep                                 | MCA data                    | `U15549LD2022PTC024326`                         | S1     |
| **LH** | **Ladakh** (not `LA`)                       | MCA data                    | `U31102LH1985PLC000747` (1985 company, recoded) | S1     |
| MH     | Maharashtra                                 | MCA data (gov. publication) | `L74999MH1994PLC077041`                         | S2     |
| **OD** | **Odisha** (current code)                   | MCA data                    | `U01611OD2026PTC052745`                         | S1     |
| TG     | Telangana (incl. companies recoded from AP) | MCA data                    | `U80901TG1995PTC019234`                         | S1, S4 |
| UP     | Uttar Pradesh                               | MCA data                    | `U31100UP2022PLC163667`                         | S1     |
| **UR** | **Uttarakhand** (not `UK`/`UT`)             | MCA data                    | `U72900UR2019PTC010035`                         | S1     |
| WB     | West Bengal                                 | Official filing             | `U51109WB2007PTC119813`                         | S7     |

**Documented historical:** `AP` for Telangana companies before MCA's recoding to `TG` (S4). `AP` is
recognised anyway, so no separate entry is needed; the detail view shows the S4 note.

**Unresolved: Needs review (21 codes)**

AR, BR, CT, DD, DN, HP, HR, JH, KL, ML, MN, MP, MZ, NL, OR, PB, PY, RJ, SK, TN, TR.

These are tracked in `data/state-codes.json → underInvestigation` with the reason each is unresolved.
Until a qualifying CIN is found they behave exactly like any unknown code:

- Status **Needs review** (never Invalid). The rest of the CIN is still decoded (listing, year, class).
- State shown as _"Code TN, not yet in our verified list"_. **No state name is shown** for these codes,
  because a name would be a guess.

**Confusion hints** (shown only with Needs review, backed by Tier-1 evidence): `UK` → "MCA uses UR for
Uttarakhand", `LA` → "MCA uses LH for Ladakh", `TS` → "MCA uses TG for Telangana".

### 5.4 Company class codes

The list is **not exhaustive**; unknown codes → Needs review.

Confidence is recorded separately for the **code** (is this exact spelling attested in a government
source or a real CIN?) and its **meaning** (is the label backed by a government source?). The same
values live in `src/lib/companyClasses.ts`; the detail view shows the evidence, and flags meanings
that rest on secondary sources only.

| Code | Displayed "Company type"                              | Code  | Meaning | Evidence                                                                                                                                                          |
| ---- | ----------------------------------------------------- | ----- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PLC  | Public company                                        | A     | A       | S2 (all four examples); S1 class "Public"                                                                                                                         |
| PTC  | Private company                                       | A     | A       | S1 class "Private"                                                                                                                                                |
| OPC  | One Person Company                                    | A     | A       | S1 `U72900UR2020OPC011758`, class "One Person Company"                                                                                                            |
| FTC  | Private limited foreign company incorporated in India | A     | A       | **S3 wording, verbatim** (MoSPI ASI manual §3.3.3); S1 `U72900UR2020FTC010765`, class "Private", sub-category "subsidiary of company incorporated outside India"  |
| FLC  | Public limited foreign company incorporated in India  | A     | A       | **S3 wording, verbatim**; no real CIN observed yet (A7)                                                                                                           |
| NPL  | Section 8 company (not-for-profit)                    | A     | **B**   | Code: S1 `U80901TG2010NPL070999`, class "Private" (so NPL does **not** imply public). Meaning: secondary sources (S6) only                                        |
| GOI  | Government company (Central)                          | A     | A       | S2 names GOI as a PSU identifier; no real CIN observed yet (A7)                                                                                                   |
| SGC  | Government company (State)                            | **B** | A       | Meaning: S2 describes a state-government PSU identifier. Code: S2 spells it "SCG" once in prose; the spelling SGC is from S6 only; no real CIN observed (5.6, A7) |
| GAP  | Public company limited by guarantee                   | B     | B       | S6                                                                                                                                                                |
| GAT  | Private company limited by guarantee                  | B     | B       | S6                                                                                                                                                                |
| ULL  | Public company with unlimited liability               | B     | B       | S6                                                                                                                                                                |
| ULT  | Private company with unlimited liability              | B     | B       | S6                                                                                                                                                                |

S3 documents the meanings of the ownership codes it lists; it is not an exhaustive current MCA CIN
specification.

### 5.5 Semantic warnings (never Invalid)

| #   | Condition                                                                      | Message                                                                   | Tier                              |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | --------------------------------- |
| W1  | Position 1 = `L` and class is private-type (`PTC`, `OPC`, `GAT`, `ULT`, `FTC`) | "Marked listed, but private companies cannot list shares. Verify on MCA." | B (company law; no MCA statement) |
| W2  | _(proposed, not active)_ `OPC` with year before 2014                           | —                                                                         | Pending A4                        |

Not warned: `TG`/`LH` with an old year (recoding is documented); `U` + `PLC` (normal — e.g. Reliance Jio, S2).

### 5.6 SGC vs SCG — resolution

- `SGC` is the code used by S2's intent ("SCG and GOI as constituent" is the only occurrence, in prose)
  and by all secondary sources. **No CIN with `SCG` has been observed** in any source.
- Decision: **`SGC` = recognised (label "Government company (State)"; meaning Tier A, code spelling Tier B)**; **`SCG` = Needs review**.
- Still open: a real `SGC` CIN fixture (A7).

## 6. LLPIN rules

| #   | Rule                                                                                                                                                                                                                                                                   | Tier       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| L1  | Canonical format `AAA-NNNN`: 3 letters A–Z, hyphen, 4 digits                                                                                                                                                                                                           | A (S1, S5) |
| L2  | `AAANNNN` (no hyphen) is accepted and normalised to `AAA-NNNN`, with info note _"Hyphen inserted"_. Raw input preserved. This is **our** normalisation choice, not an official alternative format. (Decision A2.)                                                      | C          |
| L3  | En dash `–` / em dash `—` in place of the hyphen → normalised, with info note.                                                                                                                                                                                         | C          |
| L4  | Displayed for a valid LLPIN: _Entity: LLP_ · _Listing status: Not applicable_ (an LLP has no shares to list) · _State: Not encoded in LLPIN_ · _Year of incorporation: Not encoded in LLPIN_ · _Company type: LLP_. Nothing else is decoded. (Display approved in R3.) | A / C      |
| L5  | Specific errors: wrong letter count, wrong digit count, digits in the letter block, letters in the digit block — each named with position.                                                                                                                             | C          |

## 7. Batch rules (Decision A11)

| #   | Rule                                                                                                                                                                              |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Any number of lines may be pasted; **non-empty entries** are counted (empty/whitespace-only lines excluded).                                                                      |
| B2  | Hard cap **5,000 non-empty entries**. Above the cap: clear error, _nothing is processed, nothing is truncated_. Message states the count and the cap.                             |
| B3  | 500 entries must validate and render without noticeable delay.                                                                                                                    |
| B4  | Results are paginated at **50 per page**. Summary counts, search and filters always operate on the **complete batch**.                                                            |
| B5  | Duplicates are detected on the normalised value across the whole batch. The first occurrence is unflagged; later ones show "Duplicate of line N". Applies to invalid entries too. |

## 8. Export rules (Decision A3)

| #   | Rule                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | The primary button reads **`Export filtered results (N)`** and exports every result matching the current filters + search, **across all pages**.                 |
| E2  | Results hidden by active filters are never included. With no filters, N = whole batch.                                                                           |
| E3  | Columns: line, raw_input, normalized, entity_type, status, issues, listing, state_code, state_name, year, class_code, company_type, industry_code, duplicate_of. |
| E4  | RFC 4180 quoting; UTF-8 with BOM (Excel); cells starting with `=`, `+`, `-`, `@`, tab or CR are prefixed with `'` to prevent formula injection.                  |

## 9. Fixtures

See `fixtures/identifiers.json`. Every fixture carries `tier`:

| Tier        | Meaning                                                                                       | Evidence? |
| ----------- | --------------------------------------------------------------------------------------------- | --------- |
| `gov`       | Published by a government source (S1/S2/S5)                                                   | Yes       |
| `filing`    | Real CIN from an official corporate or stock-exchange filing (S7)                             | Yes       |
| `public`    | Public record, not from a government document                                                 | Yes       |
| `derived`   | A real fixture reshaped by us to test a normalisation rule; names its source in `derivedFrom` | No        |
| `synthetic` | Constructed by us                                                                             | No        |

Tests run each non-evidence tier in its own group, check that every `derivedFrom` names a real
fixture, and assert that every real CIN is Valid. Example: `AAA0293` is `derived` from the `gov`
fixture `AAA-0293` (kept separately); MCA does not publish LLPINs without the hyphen (L2).

## 10. Acceptance tests (V2.2 matrix)

| #   | Input                                                                                                            | Expected                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| T1  | `L32102KA1945PLC020800`                                                                                          | Valid · Company · Listed · Karnataka · 1945 · Public company                                       |
| T2  | `U72900GJ2007PLC105869`                                                                                          | Valid · Unlisted · Public company                                                                  |
| T3  | `U72900UR2020OPC011758`                                                                                          | Valid · Uttarakhand · One Person Company                                                           |
| T4  | `U72900UR2020FTC010765`                                                                                          | Valid · Private limited foreign company incorporated in India                                      |
| T5  | `U80901TG2010NPL070999`                                                                                          | Valid · Telangana · Section 8 company                                                              |
| T6  | `U80901TG1995PTC019234`                                                                                          | Valid (no warning for TG + 1995)                                                                   |
| T7  | `U31102LH1985PLC000747`                                                                                          | Valid · Ladakh                                                                                     |
| T8  | `U01611OD2026PTC052745`                                                                                          | Valid · Odisha (and remains valid while the IST year ≥ 2026)                                       |
| T9  | `L17110MH1973PLC019786` (assignment example)                                                                     | Valid · Maharashtra · 1973 · industry `17110` raw, no sector name                                  |
| T10 | `AAA-1234` (assignment example)                                                                                  | Valid · LLP · other fields "Not encoded in LLPIN"                                                  |
| T11 | `AAA-0293`                                                                                                       | Valid · LLP                                                                                        |
| T12 | `AAA0293`                                                                                                        | Valid · note "Hyphen inserted" · raw `AAA0293` kept in result and CSV                              |
| T13 | `AAA–0293` (en dash)                                                                                             | Valid · note                                                                                       |
| T14 | `L32102 KA1945 PLC020800`                                                                                        | Valid · note "Spaces removed" · raw kept                                                           |
| T15 | `  l32102ka1945plc020800  `                                                                                      | Valid · notes (uppercase); trimmed                                                                 |
| T16 | ZWSP / NBSP / BOM inside a CIN                                                                                   | Valid · note "Invisible characters removed"                                                        |
| T17 | `L32102KA1945PLC020800,U72900GJ2007PLC105869` on one line                                                        | Invalid · one entry · "Contains ',' at position 22. Enter one identifier per line" — **not** split |
| T18 | CIN containing a tab or `-` internally                                                                           | Invalid · character + position named                                                               |
| T19 | `ААА-0293` with Cyrillic А                                                                                       | Invalid · "non-Latin character at position 1" — not converted                                      |
| T20 | 20 / 22 characters                                                                                               | Invalid · "expected 21, got N"                                                                     |
| T21 | `X32A02KA19Y5PLC02080O`                                                                                          | Invalid · all four positions reported                                                              |
| T22 | `U72900UK2019PTC010035` 🧪                                                                                       | Needs review · hint "MCA uses UR for Uttarakhand"                                                  |
| T23 | `U72900ZZ2019PTC010035` 🧪                                                                                       | Needs review                                                                                       |
| T24 | `U72900GJ2007XYZ105869` 🧪 / `…SCG…` 🧪                                                                          | Needs review                                                                                       |
| T25 | Year = current IST year + 1 (injected clock) 🧪                                                                  | Invalid · future year                                                                              |
| T26 | Clock 31 Dec 19:00 UTC (= 1 Jan IST) with that new year 🧪                                                       | Valid                                                                                              |
| T27 | `L01631KA2010PTC096843` (unverified, Wikipedia) 🧪                                                               | Valid · notes (W1)                                                                                 |
| T28 | Same CIN twice, different case                                                                                   | 2nd flagged "Duplicate of line N"                                                                  |
| T29 | Blank and whitespace-only lines between entries                                                                  | Skipped; not counted; line numbers preserved                                                       |
| T30 | Exactly 500 mixed entries                                                                                        | All processed; 10 pages; counts/search/filters cover all 500                                       |
| T31 | 500 entries + 300 blank lines                                                                                    | Counts as 500, accepted                                                                            |
| T32 | Exactly 5,000 mixed entries                                                                                      | Accepted; validates without freezing the UI                                                        |
| T33 | 5,001 non-empty entries                                                                                          | Error naming 5,001 and the 5,000 cap; nothing processed                                            |
| T34 | Filter "Invalid" + search, matches on pages 1–3                                                                  | Export button shows the matched count; CSV contains exactly those rows                             |
| T35 | No filters                                                                                                       | Export N = batch size                                                                              |
| T36 | CSV cell starting `=`/`+`/`-`/`@`                                                                                | Prefixed with `'`; file opens cleanly in Excel                                                     |
| T37 | `<script>alert(1)</script>`, emoji, 10 kB line                                                                   | Rendered as text; Invalid; no crash                                                                |
| T38 | `L45101DL1979PLC009654` (S7)                                                                                     | Valid · Listed · Delhi · 1979 · Public company                                                     |
| T39 | `U51109WB2007PTC119813`, `U51109WB2007PTC119814`, `U51909WB2007PTC119832` (S7)                                   | Valid · West Bengal · 2007 · Private company                                                       |
| T40 | `U85194GA2004PTC003482`, `U31100UP2022PLC163667` (S1)                                                            | Valid · Goa / Uttar Pradesh                                                                        |
| T41 | Every code in `underInvestigation`, e.g. `U72900TN2019PTC010035` 🧪                                              | **Needs review**, never Invalid; listing/year/class still decoded; no state name shown             |
| T42 | Reference-data integrity: every `recognised` entry's evidence CIN validates as Valid and decodes to its own code | Pass (guards against typos in the data file)                                                       |
| T43 | `L32102KA0000PLC020800` 🧪                                                                                       | Invalid · "Year 0000 is not a valid year of incorporation." (0001 and 1850 stay Valid)             |
| T44 | `CIN;LLPIN`, `CIN\|LLPIN`, CIN + tab + LLPIN on one line 🧪                                                      | Invalid · one entry · separator named with its position · "Enter one identifier per line"          |
| T45 | `  L17110 MH1973PLC01978O` 🧪                                                                                    | Invalid · message says position 21 (normalised); `rawPositions` = 24 (pasted text)                 |
| T46 | `CIN: L17110MH1973PLC019786`, `"L17110MH1973PLC019786"`, `(AAA-1234)` 🧪                                         | Invalid · E1 first: names the identifier and the extra characters with positions · never repaired  |
| T47 | `L17110MH1973PLC019786,` 🧪                                                                                      | Invalid · E1 (`','` after it, position 22) then P1 then the length error (E2)                      |
| T48 | `L17110MH1973PLC0197866`, `XL17110MH1973PLC019786`, `AAA-1234-5678` 🧪                                           | Invalid · **no** E1 (no clear boundary) · length error only                                        |

---

## 11. Open items

| ID      | Item                                                                                                                  | Next step                                                                                                                                                                                                                        |
| ------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A4      | OPC + year < 2014 warning                                                                                             | Needs official commencement date for OPC provisions; otherwise drop W2                                                                                                                                                           |
| A6      | 21 unresolved state codes (§5.3). **Priority: TN, HR, KL, RJ, PB.** Runs alongside development; does not block R1/R2. | S1 by hand: search by a known company name in each state instead of the state preview (large states time out; small states return only LLPs). Or official filings (S7-type). Or S8, if its table is shown to describe CIN codes. |
| ~~A14~~ | S7 URLs                                                                                                               | ✅ Recorded (S7a, S7b)                                                                                                                                                                                                           |
| ~~A15~~ | S8 status                                                                                                             | ✅ Closed: Table 13 is a general abbreviation table, not CIN evidence                                                                                                                                                            |
| A7      | Real CINs for FLC, GOI, SGC, GAP, GAT, ULL, ULT                                                                       | Search S1 by company name, or MCA "View Company Master Data"                                                                                                                                                                     |
| A8      | data.gov.in API key/limits                                                                                            | Future work only                                                                                                                                                                                                                 |
| A9      | Codes missing from the class list                                                                                     | Covered by Needs review                                                                                                                                                                                                          |
| A12     | Year `0000` is now Invalid; other implausibly early years still pass (no authoritative floor)                         | Add a warning only if an authoritative earliest date is established                                                                                                                                                              |
| A13     | Is `OR` still issued/valid, or were all Odisha CINs recoded to `OD`?                                                  | MCA notice archive / S1 sample of an old Odisha company                                                                                                                                                                          |
