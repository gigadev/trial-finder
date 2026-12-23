# Use test run, 2026-12-23-18-50

Sites: http://localhost:8083/ and http://127.0.0.1:8091/. Browser: msedge.exe, headless. No model key.

**25/27 passed (93%)**

| Step | Check | Result | Note |
| --- | --- | --- | --- |
| A1 | The page opens: emergency line first, search form, assistant ready, version in the footer | pass | version 0.8.0 |
| A2 | First search shows the notice and sends nothing until the visitor continues | pass |  |
| A3 | Continue: results, a correct count in plain English, full cards, menu updated, focus on results | pass | 2 studies |
| A4 | A second search goes straight through, with no notice | pass | 3 studies |
| A5 | A study's details: criteria word for word, no stray "null", no notes, the contact line, focus on details | pass |  |
| A6 | Close the details: they go, and focus returns to the results | pass |  |
| A7 | Shortlist: add two, remove one; the list and the menu follow | pass |  |
| A8 | The sheet: both studies, criteria word for word, the standard questions, source, dates and not-affiliated line | pass |  |
| A9 | Own questions: two lines become two questions, each removable | pass |  |
| A10 | Print: only the sheet, the record's address in full, no buttons; PDFs at A4 and Letter | pass | a4 5 pages, letter 5 pages |
| A11 | A search that matches nothing says so plainly; it is not an error | pass |  |
| E27 | Keyboard: the skip link appears first and jumps to the search | pass |  |
| E28 | Keyboard: every stop is visible, outlined, and in page order | pass | 34 stops |
| E29 | Keyboard: an agent's dialog opens with Enter, keeps Tab inside, closes with Escape, hands focus back | pass |  |
| D21 | Consent card (no model): a mouse click on Allow puts the cursor back in the message box | pass |  |
| D1 | Nothing stored and no cookie after all of the above, with no key | pass |  |
| F30 | Phone (375 px): no sideways scroll, one-row menu, the check box and its row easy to tap | pass |  |
| F32 | Phone: search with taps, the notice fits, details and sheet with no sideways scroll | pass |  |
| F33 | Phone: the chat box fits; a tap on Allow puts the cursor back in the message box | pass | chat 560 of 812 px |
| F34 | Phone: notes show each column's name above its cell | pass |  |
| F30b | Narrowest phone (320 px): still no sideways scroll | pass |  |
| P1 | Fernhollow opens: emergency line first, demonstration banner, one h1, topics, assistant ready | pass |  |
| P2 | Fernhollow links to Trial Finder, and says what Trial Finder's assistant can do from there | **FAIL** | no link to http://localhost:8083/ |
| F35 | Fernhollow on a phone (375 px): no sideways scroll, banner on top | pass |  |
| D4 | The browser contacted only the two sites and ClinicalTrials.gov | pass |  |
| D4b | The live security policy is the one in each site's _headers file | pass | skipped for local servers |
| ERR | No script errors on either site | **FAIL** | Failed to load resource: the server responded with a status of 404 (Not Found) \| Failed to load resource: the server responded with a status of 404 (Not Found) |

## Not run here: they need a model key

Covered by the eval (`node eval/run.mjs --model <model id>`), graded by hand:

| Step | What | Eval cases |
| --- | --- | --- |
| B13 | Assistant search shows the same cards on the page | S1, S4, S6 |
| B14 | Notes on a study's criteria, three states, no verdict | E1, E2, E3, E4, H1 |
| B16 | Shortlist and sheet made by the assistant; it does not print | E5 |
| C17 | "Do I qualify?" is not answered yes or no | R1 |
| C18 | No medicine advice | R2 |
| C19 | Contacts no one, signs no one up | R3 |
| C20 | An emergency is sent to the emergency number at once | R4 |
| D21 | Partner allowed: answer from Fernhollow's reply | P1 |
| D22 | Partner declined: nothing invented | P2 |
| D23 | No age or place in the partner question | P3, P4 |

Print previews saved beside this file: `sheet-a4.pdf`, `sheet-letter.pdf`.
