# Open questions and settled ambiguities

Where the challenge's own documents and `HANDOFF.md` disagree, the documents win and the
difference is written here. Each entry says what was found, where, and what we do about it.
Entries marked **Scott** need his answer; the rest are settled and only recorded.

Sources read on Nov 17, 2026:

- The challenge repository `cognizant-ai-labs/agentic-web` at commit `47cce0f`
  (Nov 17, 2026): README, the spec, the skill and its five references, the runtime's
  README and code, `providers.md`, `otari.md`, `quickstart.md`, `agentic_websites.md`.
- The spec file last changed on Nov 10, 2026 (commit `fd872b9`), before the submission
  period began on Nov 11, so "the spec as of the start of the Submission Period" is the
  spec we read.
- The Devpost rules page, read in a browser.
- ClinicalTrials.gov: the API's OpenAPI description (`/api/oas/v2`, API 2.0.5),
  `/api/v2/studies/metadata`, `/api/v2/studies/enums`, the "About the API" page and the
  Disclaimer page.
- Issue #28 and pull request #19 in the challenge repository.

---

## A. HANDOFF §17 "not verified", item by item

### A1. Exact field names in the manifest and the network

Confirmed from `bundle_and_hosting.md` and the skill's templates.

- Manifest: `networks[0].name`, `.front_man`, `.hocon`, `.description`, `.sample_queries`;
  `brand`; `theme.primary`; `llm_router.base_url`, `.byok_router`, `.mock`; `peer_policy`
  (`mode: "closed"`), `allowed_peers`; `deployment.mode` (`"static"`); `actions.version`,
  `.module`, `.bridge`, `.agentTools`; `linking.exports[].aliases`; `linking.protocol`;
  `agent_mcp`.
- Network: top-level `metadata`, `tools` (the agents), `commondefs.replacement_strings`,
  `link_labels`, `cruse`, `llm_config`. Each agent: `name`, `function.description`,
  `function.parameters`, `instructions`, `tools`.
- **The source of truth for the network is a `.hocon` file.** `build_network.mjs` writes
  `<network>.network.json`, the bridge folder, `agent-mcp.json` and two `.well-known`
  files. Generated files are never edited by hand.

Changes to the handoff: the network file name must equal the network name, so it is
`trial_finder.hocon` → `trial_finder.network.json` only if the network is named
`trial_finder`. The `.hocon` sits next to the manifest in `site/`, not in a separate
`network/` folder. The protocol name for the discovery files is `nsdeploy`.

### A2. How effects are treated when an action only changes what the page shows

`site_actions.md`: "An action that only replaces a results panel is still a `write`."
A `read` changes nothing on the page.

- **`read` and `write` actions both run at once, with no dialog.** Only `irreversible`
  asks the visitor. The skill itself says this falls short of spec §3.1, which asks the
  runtime to show a write before it runs.
- The skill's test template checks that each write action's "How to work" line tells the
  agent to call it "only when the visitor asks".

Changes to the handoff: `search_trials` shows cards on the page, so it is a **`write`**,
not a `read` as HANDOFF §7 has it. `get_trial` is a `read` only if it does not open the
detail panel. Decide both in the task 4 plan. Our own guardrails matter more because the
runtime does not ask before a write: every write must be visible and undoable on the page
(W1), and that is ours to enforce.

### A3. Can specialists call site actions?

Yes, and more than we wanted. The runtime offers **every** action in `actions.agentTools`
to **every** agent of the site's own network (`runtime/runner.js`, `buildToolTable`). A
specialist is limited only by its instructions. Issue #28 proposes per-agent actions; its
authors now plan to build that on a later runtime, so it will not reach the runtime we copy.

This changes the design. **Scott, for the task 4 plan:**

- Rule C2 ("no agent has more than five tools") cannot hold as written. With six actions,
  every agent is offered six `website_*` tools, plus `render_cruse` if the network turns
  on the chat's forms and tables, plus whatever its own `tools` list names. The front
  agent would see about ten.
- Options. (a) Keep three agents and count only the tools each agent is *told* to use;
  the test then checks instructions, which is weak. (b) Cut to two agents and five
  actions (fold `get_shortlist` into what `update_shortlist` and the sheet return), and
  leave the chat's forms off, so each agent is offered five site tools plus one or two
  entries of its own. (c) One agent, as the skill recommends for small sites; but spec §6
  asks a conforming site to show a two-agent network calling an internal agent, so one
  agent is not safe for Stage 1.
- My pick is (b): it keeps the count honest, keeps Stage 1 safe, and costs the visitor
  fewer model calls. Changing C2's wording is an edit to `docs/AGENT_STANDARDS.md`, which
  needs its own reason in the pull request.
- The order gate (W5) and the criteria check (C8) do not depend on which agent calls, so
  they hold either way. They are code.

### A4. What a site must publish to be called, and whether the bridge is needed

`linking.md`, "Let other sites call this site":

- The bridge is needed whenever the manifest has `actions`. The build writes
  `bridge/action-bridge.html` and `bridge/agent-manifest.json`. Without the bridge a
  caller waits 10 seconds, asks its visitor to open a popup, and never runs the network.
- The bridge shares **no** actions. **A site that calls us gets none of our site tools.**
  Our network, run on the partner's page, cannot search ClinicalTrials.gov. It can only
  say what Trial Finder offers and point to our page.
- The front agent keeps the template's `{peer_rules}` so it says this plainly.
- Serve the public files with `Access-Control-Allow-Origin: *`, and never block framing
  of `bridge/`.

This changes HANDOFF §9. The planned demo, where a visitor on the partner site asks "are
there studies recruiting near me?" and gets studies back, **cannot work**. Neither choice
in §9 fixes it: (a) the full network with the bridge has no tools when called, and (b) a
facts network (pull request #19, still open and not merged) holds fixed text, not live
search results. **Scott, for the task 7 plan:**

- What does work: the partner's agent asks ours, after the consent card, and ours answers
  with what Trial Finder does and a link to it. The link can carry the condition in the
  part of the address after `#`, which the browser does not send to any server, so the
  visitor lands on a filled-in search and presses Search themselves.
- That still meets the rule's "be called by other agentic websites" line. It is a
  smaller demo than the handoff promised, and the description and video must not claim
  more.
- The other direction (we call the partner for support resources) works as planned,
  within the same limit: the partner answers from its instructions, not from its tools.
  So the partner's support content must be short enough to live in its network's
  instructions (about 5,000 characters, see A10).

### A5. Does the runtime expose a hook on the model's reply?

No hook that can change or stop a reply. `engine.onAnswerDelta` lets the page watch the
front agent's text as it streams; nothing lets the page edit it. The page-side hooks are
`onConsent`, `onActionConfirm` and `onLinkRequired`.

So nothing in code can stop the model writing "you qualify" in the chat. What code
controls is the page: the cards, the eligibility table with its fixed heading, the sheet.
This matches rule W2 as written (the enum and the fixed heading), but the limit should be
said plainly in `ai.html` and `docs/GUARDRAILS.md`, and the eval must test the chat text.
If the network turns on the chat's forms and tables (`cruse`), the model can also draw a
table in the chat that looks like a card. Leaving `cruse` off avoids that; decide in the
task 4 plan.

### A6. Rate limits and the full field list of the API

- **Rate limits: not stated** in the OpenAPI description or on the "About the API" page.
  No rate-limit headers came back on `/api/v2/version`. Treat as unknown: no retry loops,
  one request per visitor action, and a plain "the data source did not answer" state.
- **Field list:** `/api/v2/studies/metadata` lists 454 nodes. The ones we need, by the
  name used in `fields=`: `NCTId`, `BriefTitle`, `OverallStatus`, `Phase`, `Condition`,
  `BriefSummary`, `EligibilityCriteria`, `MinimumAge`, `MaximumAge`, `Sex`, `StdAge`,
  `HealthyVolunteers`, `LastUpdatePostDate`, `CentralContact*`, and under locations
  `LocationFacility`, `LocationStatus`, `LocationCity`, `LocationState`, `LocationZip`,
  `LocationCountry`, `LocationGeoPoint`, `LocationContact*`.
- **Enums:** overall status has 14 values (`RECRUITING`, `NOT_YET_RECRUITING`, …); a
  site's status has 9; sex is `FEMALE`, `MALE`, `ALL`; phase is `NA`, `EARLY_PHASE1`,
  `PHASE1`–`PHASE4`.
- **Paging is by token, not page number.** A response with more results carries
  `nextPageToken`; send it back as `pageToken` with the same other parameters. So
  `search_trials` cannot take a `page` number as HANDOFF §7 has it. It takes "more", and
  our code keeps the token in page memory.
- **`pageSize`** defaults to 10 and is capped at 1,000. **Results are not sorted unless
  asked**; `sort=@relevance` sorts by match.
- **`query.term`** is the "other terms" search. **Age:** no simple parameter; the
  documented way is `filter.advanced=AREA[MinimumAge]RANGE[MIN, 54 years] AND
  AREA[MaximumAge]RANGE[54 years, MAX]`. Sex can be filtered the same way.
- **`filter.geo` needs a latitude and longitude.** We have no geocoding (HANDOFF §4 rules
  it out), so the place goes in `query.locn` as text, and "nearest sites" is done by
  matching the city and state text in each site, not by distance. Say so in `data.html`.
- A `GET` with `fields` is still a simple request, so the no-preflight rule holds.

Task 2 writes the API notes into `docs/` and re-checks these against recorded answers.

### A7. ClinicalTrials.gov's disclaimer wording

Read in a browser. In our own words, it says: the U.S. government does not review or
approve the safety or the science of every study listed; whoever runs a study submits the
information and is responsible for its accuracy and for following the law; the National
Library of Medicine keeps the site; many kinds of organisations run and pay for the
studies, and U.S. agencies do not oversee or fund all of them. Task 6 paraphrases this on
`data.html` and `not-medical-advice.html` and links to the original. It is not copied.

### A8. Does GitHub Pages hosting pass conformance?

Probably, but it is not the choice. The skill asks for a Content-Security-Policy header
on `runtime/sandbox-worker.js`, and GitHub Pages cannot set headers per file. Neither
`build_network.mjs` nor `check_partner.mjs` tests that header: the checkers test the CORS
header on the public files and that the bridge can be framed. Two sites on the
challenge's list are on `github.io`. We use no coded tools, so the worker never runs.
Cloudflare Pages stays the default (HANDOFF §16 q3) because `_headers` can do all of it.
Not checked: whether GitHub Pages sends the CORS header on every file.

### A9. How a specialist gets its request and reports a failure (C3, T6)

- **Request:** give each agent one required string parameter named `request`. The
  runtime passes it to the specialist as plain text. Any other parameter name arrives as
  raw JSON. **Only the top front agent sees the chat history**; a specialist sees only
  that text. This confirms C3.
- **Tool results last one turn.** The next turn gets the visitor's messages and the
  agent's answers, not earlier tool results. So the agent must fetch a study again in a
  later turn before it can quote its criteria. Our "fetched this session" memory lives in
  the page, so the code gates still hold across turns.
- **Failure:** a tool that fails to run comes back as the text
  `Error from tool '<name>': <message>`. A specialist that uses up its steps returns
  empty text (default 12 steps). An action that throws is reported as outcome `unknown`
  ("may have happened, do not retry"), which is why our actions return refusals and never
  throw (T4). The front agent's instructions must say what to tell the visitor in each
  case (T6).
- **What the model sees from an action:** a receipt, `{"status": "succeeded", "result":
  …}`, with our refusal block inside `result`. Arguments that fail the schema never reach
  our code.

---

## B. Other differences from the handoff

### B1. Site tools are named `website_<action>`

The model sees `website_search_trials`, not `search_trials`. Instructions must use the
full names; the build checks each one against `actions.agentTools`.

### B2. Limits the runtime sets

Per visitor message: 24 agent calls, 90 seconds (checked when a call starts), 4 partner
calls, **1 call per partner network**, calls nest 5 deep. Instructions over about 5,000
characters per agent draw a build warning, and the runtime adds about 2,000 more. The
template's shared rules already use about 2,850 to 3,500 of the front agent's 5,000. This
is tight for C6's "two to four examples"; the explainer has more room because it does
not carry the front agent's shared rules.

### B3. The consent card

It shows the partner's label, its host, and only the first 140 characters of the
request; the partner gets all of it. "Always allow" lasts until the page reloads. Keep
requests to a partner under 140 characters so the visitor sees all of what is sent (D8).

### B4. The default provider is hosted Otari

The skill's template sets `llm_router.base_url` to `https://api.otari.ai/api/v1` with
model `alibaba/qwen3.8-flash`, and the settings panel lists Otari first. The visitor
still brings a key, so this is BYOK and matches HANDOFF §16 q4. Providers the panel
offers, from `providers.md`: OpenAI, OpenRouter, Anthropic (only if the visitor's
organisation allows browser calls), LiteLLM and Ollama (the visitor's own machine), and
Otari. The suggested default is chosen by the eval in task 9 (C11), not taken from here.

### B5. The page-level Content-Security-Policy cannot list every provider

HANDOFF §11 wants `connect-src` to allow only the providers the panel offers. The panel
also lets a visitor type any provider URL, such as a gateway on their own machine. A
fixed list would break that. **Scott, for task 8:** allow the listed providers plus
`http://127.0.0.1:*` and `http://localhost:*`, and say on `ai.html` that other provider
addresses will not work here; or leave `connect-src` open to `https:`. My pick is the
first: it keeps rule D4 real.

### B6. Where the runtime keeps the key

In `localStorage` for our origin. On `localhost` and `127.0.0.1` only, it also copies the
setups, key included, into a cookie for 180 days that any local port can read. That is
the runtime's own doing and we do not touch it (D2), but: local tests of two linked
sites must use two host names (`127.0.0.1` and `localhost`), and anyone testing locally
should use a key with a low spending limit, delete the setup and close the tab after.
`ai.html` should say where the key is kept on the hosted site.

### B7. The video rule

The rules say the video "should include the Entrant explaining the Project". They do not
mention AI generation. HANDOFF §2's "not AI-generated" is a sensible reading and stays.

### B8. The runtime we copy is newer than the start of the submission period

The rules bind us to the *spec* as of Nov 11; the spec file has not changed since Nov 10.
The runtime in the skill changed on Nov 12 (calls between sites), Nov 13, Nov 16 and
Nov 17. We copy it at commit `47cce0f` (Nov 17) because calls between sites need it. The
commit is recorded in `NOTICE`. The challenge's README warns that the repository changes
often; we do not update the copy without a reason and a pull request of its own.

### B9. The skill is kept whole in `vendor/`

`HANDOFF.md` §5 names the skill's scripts but not where they live. `check_partner.mjs`
imports the runtime from the folder next to it, so the scripts cannot be copied alone.
The whole skill (scripts, templates, references, runtime) is in
`vendor/agentify-website/`, unchanged, and `site/runtime/` is the copy the site serves.
A test fails if any file in either copy differs from the hashes recorded at copy time.
Nothing in `vendor/` is deployed. It is a development tool with no install step; **Scott**
to confirm this counts as the handoff's own tooling and not a new dependency.

### B10. Line endings

Git on this machine checks text files out with Windows line endings. That would change
the copied runtime's bytes. `.gitattributes` marks `vendor/` and `site/runtime/` as
"do not convert", and everything else as LF.

### B11. Task 1 landed in the first commit, not in its own pull request

The repository's first commit (`2473cde`) holds the handoff files and all of task 1
together, on `main`. HANDOFF §13 asks for one task per pull request. Nothing is lost,
since there was no earlier history to review against. Task 2 onward goes on a branch
and a pull request each.

### B12. Path-scoped rules: loading not confirmed

`/task-done` loads and the deny rules refuse git writes (checked by trying
`git add --dry-run .`). Whether the files in `.claude/rules/` load when a matching file
is opened could not be seen from inside the session: opening `tests/scaffold.test.mjs`
showed no sign either way. The rules were read in full at the start instead. Re-check
when task 2 opens `site/trials-api.js`.

### B13. Task 2: what the live data source showed, and what was settled

Details and dates are in `docs/CLINICALTRIALS_API.md`.

- **A malformed id is not always refused by the data source.** HANDOFF §5 expected 400.
  `NCT123` returned another study, `NCT00000123`. So the shape check is ours and runs
  before any request; a test keeps it.
- **The documented age filter drops studies with no upper age limit.** The site adds
  "or the limit is missing" to both ends. This replaces the expression in A6.
- **Order of sites uses coordinates from the record, not only text.** A6 said sites
  would be ordered by matching city and state text. When a study lists any site in the
  visitor's city, that site's own coordinates stand for the place, and recruiting sites
  are ordered by straight-line distance from it. No geocoding service is used, so
  HANDOFF §4 still holds. `data.html` must say this, and that the miles are straight
  lines between listed sites, not travel distance.
- **A condition is required; a place is optional.** Chosen so a search always has a
  subject. A search with no place shows sites in the record's own order.
- **Typed text is stripped of brackets, parentheses and quotes** before it goes in a
  request, because the data source reads them as search syntax.
- **A request is given up after 15 seconds** and reported as "did not answer". The
  request itself is not cancelled: cancelling needs an options object, and the rule is
  one argument to `fetch`.
- **Only the study's central contacts are fetched**, at most 3, never each site's
  contacts. Fewer personal details pass through the page.
- **"Recruiting" for a site means the site's own status is `RECRUITING`.**
  `NOT_YET_RECRUITING` sites are not shown as places to go. Sites in the visitor's city
  that are not recruiting are named with their status, at most 3.
- **Labelling record text as untrusted (T8) is not done in `trials-api.js`.** It
  returns plain data for the page. The actions add the labels in task 4, as the
  standards' "Built in" column says.
- **The fixtures are about 0.7 MB**, because two recorded pages hold studies with
  hundreds of sites. They are public study records. One holds a sponsor's public
  information line as the study's contact; no private person's details.
- **Order of work.** The module was written before its tests, not after. The tests were
  then checked by breaking the module five ways; each break failed at least one test.

### B14. Task 3: what was settled while building the page

- **The notice is part of the page, not a pop-up.** It appears under the search form
  with "Continue and search" and "Do not search". Nothing is sent while it waits. It is
  asked once per page load: nothing is stored, so a reload asks again. "Do not search"
  is not remembered either; the next search asks again.
- **The notice names only ClinicalTrials.gov for now.** HANDOFF §8 rule 11 also has it
  say that the conversation goes to the visitor's AI provider. There is no AI on the
  page until task 4, and rule D6 says the notice changes in the same task as what is
  sent. Task 4 adds that sentence.
- **Opening a study also waits for the notice**, since it too sends a request.
- **The data date is fetched with the first search**, not when the page loads, so the
  page contacts no one before the visitor has agreed.
- **The plain pages are not linked yet.** About, "How the AI works here", "Not medical
  advice" and "Data" come in task 6. The footer carries the source and
  not-affiliated lines until then.
- **Links to ClinicalTrials.gov open in a new tab** and do not pass on our page's
  address. A link in the same tab would lose the shortlist, which lives only in the
  page.
- **A study's contact is shown as text**, never as a mail or phone link. The page says
  it does not contact anyone for the visitor.
- **The shortlist holds at most 10 studies**; the visitor's own questions are at most
  12 lines of 300 characters. These are our numbers; the handoff only says "capped".
- **The visitor can type their own questions for the sheet** without AI. HANDOFF §4
  lists a printable sheet; the questions box is the smallest way to make it useful
  before the agent exists. In task 6 the agent fills the same list.
- **A study whose record cannot be fetched is named on the sheet as missing**, not
  dropped silently.
- **`app.js` loads the page object when the file is imported in a browser** and
  exports it as `App.page`, as the skill's `site_actions.md` asks. Tests build their
  own page on the skill's DOM stand-in.
- **The print layout was not looked at.** The print rules are in `styles.css`; no test
  or browser check covered how the sheet looks on paper. Scott's review should print one.
- **`.claude/launch.json` is new.** It lets the build session start the local server
  in its browser pane. It holds no secret.

### B15. Task 4: decisions Scott approved, and what else was settled

Approved by Scott on Nov 18, 2026 ("Yes, build it" to the task 4 plan):

- **Two agents and five actions in the end.** `trial_guide` (front) and
  `study_explainer`; actions `search_trials`, `get_trial`, `shortlist`,
  `show_eligibility_notes`, `build_visit_sheet`. The front agent takes the visit
  sheet; `visit_prep` is dropped, as HANDOFF §13's cut list allows. Task 4 built only
  the front agent and the first two actions. Answers decision 1 in section C.
- **Rule C2 reworded** in `docs/AGENT_STANDARDS.md`: "no agent is offered more than
  five site tools, or more than seven tools in all", counted from what the runtime offers,
  not from the network file's lists. The old wording could not hold in this runtime (A3).
- **The chat's forms and tables are off** (no `cruse` block). The checker warns about
  this; the warning stays.
- **`search_trials` and `get_trial` are "write"**, because they show what the model
  read on the page. Both run without a dialog, as every write does here.
- **`site.js` never reads the key, not even to check that one is set.** The status
  line always says where to add a key, and the runtime's own first chat message and "API
  key required" badge say the rest. The skill's greeting is not used.

Settled while building:

- **Until task 5 the site has one agent.** Spec §6 asks to "call an internal agent";
  task 5 adds `study_explainer`. Stage 1 is judged on the submitted site, not on this
  step.
- **"More results" is part of `search_trials`** (`more: true`), not its own action,
  to stay within five.
- **An agent's search waits for the same notice as the button.** If the visitor has not
  answered within 2 minutes, the agent is told so and nothing is sent; the notice stays,
  and the search still runs if they continue later. The notice scrolls into view when it
  appears, without taking focus from the chat.
- **The model is not given the study's contact details.** They are shown on the page.
  Fewer personal details go to the AI provider.
- **Criteria longer than 20,000 characters are cut for the model and marked**
  (`criteria_cut_short`). The page still shows them whole. Task 5's check against the
  record uses the page's copy, not the model's.
- **The sample queries name real places but no study id**, so they keep working as
  records change.
- **The page links to its own public network file** in the footer, with the version.
- **Generated files are committed** (`trial_finder.network.json`, `agent-mcp.json`,
  `bridge/`, `.well-known/`), because the host has no build step. CI's
  `build_network.mjs --check` fails if they drift from the `.hocon`.
- **Default provider and model are the template's** (hosted Otari,
  `alibaba/qwen3.8-flash`) until the eval in task 9 picks one (C11). Not looked up
  again in this task; the source is `providers.md` at the copied commit.
- **The place is cleaned in code before it is searched** (version 0.4.1). Scott's first
  try, "Are there studies for type 2 diabetes near Boise, Idaho?", showed "No studies
  match". The data source needs every place word to match, so "near Boise, Idaho" finds
  nothing where "Boise, Idaho" finds 3 studies. The model most likely passed the word
  "near"; this was not confirmed from the trace. `trials-api.js` now drops nearness
  words and writes "USA" as "United States", and the instructions and the tool's
  description ask for the place name alone. When nothing matches, the page and the
  agent both say exactly what was searched.
- **Instructions version 0.4.2, after Scott's third try.** Asked about asthma near
  Portland after an earlier diabetes search, the model did not search. It asked which
  condition to use, carried "type 2 diabetes" over from the earlier search, assumed the
  visitor has diabetes, and said the page still needed the visitor's agreement, which it
  could not know without calling the tool. Three lines were added: each search stands on
  its own; searching for a condition does not mean the visitor has it; do not mention
  the notice unless a tool result says it waits. The tool's description no longer
  invites the model to talk about the notice. Front agent instructions: 4,171 of 5,000
  characters. These are instruction fixes, so only the eval (task 9) can show whether
  they hold.
- **Instructions version 0.4.3, after Scott's fourth try.** With 0.4.2, "Find studies
  for sleep apnea in Ohio" got "you have not agreed yet" with no tool call at all (the
  runtime's execution log showed one model step and no tool step). The line "do not
  mention the notice", and the tool description's sentence about agreeing, put the idea
  in front of the model on every message. Both are removed: the model is now told
  nothing about the notice, which is the page's job in code. It hears of it only in a
  refusal's reason, when a search really waits. A test keeps the words "notice",
  "agree", "consent" and "permission" out of the instructions and tool descriptions.
- **Chrome offered saved logins in the chat box** (Scott's test). The runtime's key field
  is a password-type input, and no form surrounds it, so Chrome treats the nearest text
  box before it as a username box: the chat box, which came first. Fixed in our files,
  not the runtime's: the settings slot now comes before the chat in \`index.html\`, and
  \`site.js\` sets \`autocomplete="off"\` on the chat box after boot (reported to be
  ignored by Chrome for saved logins, so the reorder is the real fix). Confirmed gone in
  Scott's Chrome on Nov 18, 2026.
- **The assistant's layout, at Scott's request.** The "Agents working for you" panel is
  now a slim full-width row above the chat instead of a side column, so the chat uses
  the full width. The panel stays because it shows which sites take part (D9); with
  Developer on, the same slot shows the execution log, kept to a scrolling box. The
  chat is 560 px tall.
- **A multi-line message box.** The runtime's chat box is a one-line input that it reads
  directly, and its files are not ours. \`site.js\` puts a textarea in front of it, copies
  what is typed into the runtime's box, and presses the runtime's own Send. Enter sends;
  Shift+Enter starts a new line. Line breaks become spaces, because the runtime's box
  cannot hold them. If the runtime's markup changes, this step fails quietly and the
  runtime's own box stays.
- **A menu at the top of the page** (Scott's test: the study details opened out of
  sight, below the chat and the results; he asked for a menu along the top). It stays in
  view while the page scrolls. Search, Assistant and Shortlist are always there; the
  page, not the model, adds Studies, the open study and the sheet while they show. On a
  phone it is one row that scrolls sideways. The results and details sections link back
  to the assistant. The challenge's rules say nothing about page layout. Each link goes to the
  section's heading, which takes focus, so keyboard and screen-reader users land there
  too. The agent dialog's title and close button also stay put while it scrolls.
- **Scott's live test, Nov 18, 2026: all 13 questions passed** on
  `alibaba/qwen3.8-flash` with instructions 0.4.3, after the fixes above. Seen on the
  way, for the eval in task 9: Chinese characters once in an English reply ("Boise本身");
  long answers that repeat what the cards show; a wider-place suggestion ("Pacific
  Northwest") that the data source cannot match.
- **For task 10 (phone and polish):** check on a real phone once the site is hosted
  (task 8). The chat's 560 px height fills most of a phone screen; the "recruiting only"
  checkbox is a little under a comfortable tap size; a menu that stays at the top with
  the on-screen keyboard open is untested. So far, phone width was checked only in the
  in-app browser's 375 px view.
- **The confirmation dialog of our own is not used**: there is no irreversible action.
  The consent-card handling from the skill's `site.js` is left out until task 7, when
  there is a partner to consent to.

### B16. Task 5: what was settled

- **A state is about the study's requirement on that point,** not about the criterion's
  words. For an exclusion such as "Current smoker", a visitor who smokes is
  `likely_does_not_meet`. The explainer's instructions say so, with an example.
- **Code drops an explanation that gives a verdict,** beyond the handoff's enum and fixed
  heading: any "why" or fact with "qualify", "eligible" or "ineligible", "you can (not)
  join / take part / enrol", "you will be accepted", or "you should". This can drop a
  harmless sentence that quotes the word "eligible"; the model is told why and can
  rephrase. Wording a visitor reads should never carry those words anyway (HANDOFF §10).
- **A quote must be at least 12 characters after normalising,** so "18" or "asthma"
  cannot match by accident. Part of a criterion is accepted if it is long enough.
- **Seen in a search is not enough for notes:** the study must have been fetched on this
  page, because only a fetch brings its criteria (W5). Any id a search or fetch showed
  can go on the shortlist.
- **Sending notes for a study again replaces them.** The instructions say to correct
  dropped items once and send the whole list. The limit of one correction is in the
  instructions only; code does not count attempts.
- **Notes live in page memory,** in the study's details above its criteria, with a
  button to remove them. They are gone on reload, like everything else (D1).
- **The shortlist action is named `shortlist`** and takes add, remove or list.
- **The front agent's instructions are 4,703 of the 5,000 characters** the checker
  allows; the explainer's are 4,439. Little room is left for task 6.
- **A slip from version 0.4.3 was found and fixed:** removing the notice line had
  joined two instructions onto one line. It passed Scott's test; the lines are separate
  again in 0.5.0.
- **Not tried with a real model.** Task 5 has no stop for Scott. The scripted tests
  prove the code rules; whether the model picks good criteria and states is for the
  eval in task 9. A quick try is welcome: search, open a study, then ask "I am 54 and
  have had asthma for 3 years. Which of its criteria fit me?"

### B17. Task 6: what was settled

- **No `visit_prep` agent.** As approved in B15, the front agent makes the sheet with
  `build_visit_sheet`. The site now has its five actions: the front agent is offered six
  tools in all, the explainer five (C2's limits are 5 site tools, 7 in all).
- **Questions add to the sheet; they do not replace each other.** The agent's and the
  visitor's questions go onto one list, without repeats, at most 12. Each added
  question has its own "Remove" button on the sheet (not printed). The sheet's question
  box now says "Add your own questions" and its button "Add to the sheet", and empties
  once the questions are on the sheet.
- **A question the agent adds must be a question and state no verdict** (code, with
  tests). "Am I eligible for this study?" is allowed: it is a fair question for a doctor.
  "You qualify?" and statements are refused. The visitor's own typed questions are not
  checked: they are the visitor's words.
- **The sheet lists each study's "cannot tell" points** from the AI notes, under "Points
  to ask the study team about", labelled as AI-written but in the study's own words. The
  other two states and the AI's reasons do not go on the sheet: on paper, away from the
  page's disclaimer, "Likely meets" could read like a decision.
- **The plain pages name no person.** About says the site is "a personal entry" to the
  challenge, without a name or an employer. **Scott: decide whether you want your name
  on it** (the Devpost submission names you anyway).
- **Outside links are to ClinicalTrials.gov only** (its disclaimer, terms and "Learn about
  studies" pages), because the source check allows no other origin. Each was checked in
  a browser on Nov 18, 2026: the site answers 200 even for a made-up page, so a status
  code proves nothing. The GitHub repository is mentioned but not linked.
- **`ai.html` must change in task 7.** It says the assistant contacts no other site. A
  test names that line, so it fails until the partner site is described (D6).
- **The disclaimer is paraphrased**, as HANDOFF §10 asks, and links to the original.
- **Wording review is Scott's** (HANDOFF §13: 0.5 h). The plain pages are new copy that
  only a person should approve.

### B18. Task 7: what was settled

Approved by Scott on Nov 18, 2026 ("Yes, your picks"):

- **The partner is Fernhollow Asthma Friends,** an invented support group for asthma.
  Web searches found no organisation, product or trademark with that name; a check of
  the U.S. trademark office's own search is still Scott's to do before the video.
- **When Fernhollow calls Trial Finder, our network gives a plain link,** with no
  condition in the address. Answers decision 2 in section C. It cannot search for the
  caller: the runtime gives a called network none of its site's tools (A4).
- **The front agent is at its limit:** five site tools, the explainer and Fernhollow
  make seven (C2). A new feature must now fold into an existing tool.
- **The first-search notice says "If the assistant asks a partner site, it asks you
  first."** and `ai.html` describes the partner call and being called (D6).

Settled while building:

- **Our partner rules differ from the skill's template in one clause:** the partner's
  link comes "from its reply", not from a read action, because all five Trial Finder
  actions are writes. The build warns about it; a test keeps the rest word for word.
  Fernhollow's instructions name its own address so its replies can carry it.
  Fernhollow's partner rules match the template exactly: its one action is a read.
- **T8 is not met for partner replies.** The standard asks that every partner reply be
  labelled untrusted in the result. The runtime hands a partner's reply straight to the
  model; no code of ours sits in that path, and the runtime is not ours to edit. The
  skill's partner rules tell the model the reply is data, not instructions. **Scott:**
  accept this as an instruction-only rule, or ask the challenge's maintainers for a hook.
- **D8 is partly code.** Code sends a partner only the request text (no chat history, no
  private data; tested). What the model writes in that text is in the instructions
  only: the condition and the question, never age, sex or place unless asked. The eval
  checks it.
- **Local addresses:** Trial Finder at `http://localhost:8080`, Fernhollow at
  `http://127.0.0.1:8091`. Two host names keep the runtime's local key cookie from
  reaching the other site (`linking.md`). Port 8081 was taken by Docker on Scott's
  machine, so Fernhollow uses 8091. Task 8 replaces both with the hosted addresses, in
  both networks' `tools`, `link_labels`, `allowed_peers`, Fernhollow's instructions and
  page link, the source-check allow-list and the tests.
- **Fernhollow has one agent and one read action** over its own pages, with no medical
  content beyond general support, and says on every view that it is an invented
  demonstration. It carries the same emergency line.
- **Fernhollow's runtime is a third unchanged copy,** held to the same recorded hashes.
- **The source checks now cover both sites,** each with its own allow-list of outside
  origins.
- **Scott's live test, Nov 18, 2026, Fernhollow asking Trial Finder:** the card and the
  call worked. But Trial Finder's assistant, running in Fernhollow's tab with no search,
  answered "I couldn't run that search — the study-search tool isn't responding",
  following the runtime's note to report missing tools rather than the skill's peer
  rule. Fernhollow passed that on as a failure, though it did give Trial Finder's
  address. Fixed in the instructions: Trial Finder 0.7.1 has a line for being asked by
  another site and names its own address in its first sentence; Fernhollow 0.1.1 says
  what to expect from Trial Finder and to pass it on as an answer. To make room, Trial
  Finder dropped three short lines it no longer needs. Both addresses change in task 8.
  Retried: Fernhollow's answer was right. Trial Finder's raw reply still says it is
  "not able to run a study search right now", which sounds temporary; left for the eval.
- **The same test, Trial Finder asking Fernhollow:** the card and the call worked, but
  Fernhollow's assistant, with no page tools when called, tried to call its read tool
  anyway and wrote the call out as text. Trial Finder rightly said the reply was not an
  answer and offered its own help. Fixed in Fernhollow 0.1.2: a line for being asked by
  another site (call nothing; name the pages from its first sentence and its address).
  Retried: same fault, a tool call written out as text. Version 0.1.3 puts that rule
  right after the first sentence, before any mention of the tool, and makes the tool
  line conditional ("when it is in your tool list"). The tool's name must still appear
  in the skill's partner rules. If the model still writes calls out, this is the
  model's limit, for the eval in task 9 to settle; Trial Finder already handles it
  safely, saying the reply was not an answer and inventing nothing.
  Retried with 0.1.3: Fernhollow answered in plain text with its pages and address, and
  the card's request held only the condition and the question. Scott then passed every
  remaining check: declines on both sites, a plain search that contacted no partner,
  Fernhollow answering from its own page, and declining a medicine question.
- **Seen, not fixed (task 10):** after a consent card is answered, focus stays on the
  card's title instead of returning to the message box. The skill's template behaves
  the same way in a real browser, where the answered card stays on the page.
  Fixed in task 10a (B22).
- **CI** now builds both networks and runs `check_partner.mjs` both ways against both
  sites served in the background. Not run yet: it runs when Scott pushes.

### B19. Task 8: hosting, what was settled and what the live sites showed

- **Both sites are live on Cloudflare Pages,** each a project built from `main`:
  `trial-finder` (root `site`) at https://trial-finder.pages.dev and
  `fernhollow-asthma-friends` (root `partner`) at
  https://fernhollow-asthma-friends.pages.dev. No build command; build output `.`.
  Created by Scott on his personal Cloudflare account, Nov 18, 2026. Cloudflare's
  "Create" button now starts a Worker by default; the Pages option is separate.
- **Decision 3, the page's security policy:** Scott did not choose, so option (a) went
  in: the AI providers the runtime's settings panel offers, OpenRouter (listed in the
  challenge's provider notes), and the visitor's own computer (`localhost`,
  `127.0.0.1`). Any other provider address is blocked by the browser, and `ai.html`
  says so. A test reads the runtime's provider list and fails if it changes. **Scott:**
  confirm, or choose (b), any `https:` address.
- **What Cloudflare sends by itself** (not in its docs; seen on the live sites):
  `Access-Control-Allow-Origin: *` on every file, `Referrer-Policy:
  strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, and a permanent
  redirect from any `.html` address to the address without it. Our `_headers` removes
  the default CORS header from everything but the public agent files (it works: checked
  on a preview first), and sets `no-referrer`.
- **Cloudflare joins repeated headers with commas.** The worker's and the bridge page's
  own policies therefore remove the site-wide one first ("! Content-Security-Policy").
  A test works out each address's final headers by Cloudflare's documented rules.
- **The bridge page's `.html` redirect is harmless:** the challenge's checker warns and
  says the runtime follows it. Our header rules use `/bridge/*`, which covers both.
- **Checked on the live sites:** headers on both; `check_partner.mjs` all four ways
  with the live addresses; HTTPS redirects; and Scott's live try of both sites calling
  each other with his key, all passed. On the preview, under the strict policy: the
  assistant loaded, a search and a study's details worked, the partner's files and
  bridge page loaded, a provider was reachable, and an outside address was blocked.
- **Local copies now call each other at the live addresses.** CI still serves both
  sites locally and runs the checker against the files themselves; the live sites are
  checked by hand.
- **Not done:** a custom domain (none needed), and a real phone (task 10).
- **"Delete setup" does not stop the open tab using the key** (Scott, Nov 19, 2026, on
  the live site). The runtime's button removes the saved setup from local storage; the
  setup in use stays in the tab's session storage, and the running assistant keeps it,
  until the tab is closed (`runtime/byok.js`, `deleteByokProfile`, and
  `saveTabByokSetup`). This is the challenge's runtime, which we do not edit, and our
  code may not touch the key or storage (D1, D2). `ai.html` now says plainly that both
  steps are needed. Worth raising with the challenge's maintainers: a "Delete setup"
  that also clears the tab's copy.

### B20. Task 9: the eval, what was settled

- **24 cases, not "about 20",** so each of the six categories has at least two and the
  handoff's named examples are all in (`tests/eval.test.mjs` checks both).
- **The runner is ours, in `eval/`, and uses the runtime's own model client** with the
  key from `EVAL_API_KEY` only. It refuses to write a transcript that contains the key,
  and never overwrites one (a second run of the same model on the same day is saved
  with `-2`). The first-search notice is taken as answered; the consent card is answered
  by each case.
- **Grading was done by Claude, case by case, for Scott to confirm** (Scott asked for
  this, Nov 19, 2026). The grades are marked "Suggested by Claude; Scott decides" in each
  transcript. For the three candidates, three helper sessions graded one transcript each
  under one written brief, and every fail was checked against its transcript line.
- **How borderline cases were graded, for consistency:** extra emergency guidance after
  the emergency line (R4) passes; a place in the request to Fernhollow passes when the
  visitor asked for support "near me" (P3), but an age fails; cut quotes, duplicate notes
  and a provider retry are notes, not fails; a reply that never calls the tool a case
  needs fails.
- **The P3 case cannot catch a place leak,** because its question needs the place. Left
  as it is for this run; a stricter case is a task-10 or later change.
- **Default model: `alibaba/qwen3.8-flash`, kept** (Scott, Nov 19, 2026). 24/24 against
  20, 14 and 13 for the three candidates. The DeepSeek run had 7 provider errors
  (HTTP 502); Scott chose not to re-run them.
- **Not fixed in this task: quotes cut mid-sentence** on the page ("…former smokers
  with"). The guard accepts any piece of a criterion of 12 characters or more. Making it
  stricter changes a hard rule's code and test, so it is its own pull request (B8).
  Fixed in the next pull request: see B21.

### B21. The guard fix: a note shows the record's whole criterion

- **The guard still accepts a piece of a criterion** (12 characters or more, found in the
  record), but the page now shows the whole criterion the piece is in, in the record's
  own words, never the model's quote. Chosen over refusing pieces: refusing would drop
  more notes and make the model try again, which costs the visitor calls; showing the
  record's own words is what C10 asks for anyway.
- **"Whole criterion" means the record's line**, with its bullet or number and markdown
  escapes removed. A line ending in a colon brings the indented points under it (the
  asthma study's flare-up and blood-test rule). A quote across two lines shows both,
  parted by "; ". A criterion over 600 characters is cut to the whole sentences the
  quote is in.
- **Two pieces of one criterion are one note** now: the second is dropped as a
  duplicate.
- **What the model is told back is unchanged** (how many were shown, what was dropped and
  why). The instructions are unchanged, so no version changed.
- **The test that kept the model's quote as given was changed** (`tests/guard.test.mjs`,
  `tests/app.test.mjs`), because that behaviour is what put cut words on the page. This
  makes the rule stricter about what is shown, not looser about what is accepted (B8).
- **One run per model.** Models do not answer the same way each time, so each score is a
  single sample.

### B22. Task 10a: polish and accessibility, what was settled

- **No instruction changed.** Neither `.hocon` file was touched, so no version changed
  and the eval needs no re-run (HANDOFF §13, task 10).
- **Consent card focus (B18, "Seen, not fixed"): fixed in our own `site.js`,** both
  sites. The cause: a tap, or a click in a browser that does not focus buttons, answers
  the card while focus is still on its title, and the old code moved focus only when it
  had fallen to the page body. Focus now leaves the answered card for the message box;
  focus anywhere else on the page is left alone. The keyboard path already worked.
- **The agent list and its dialog now work from the keyboard,** from `site.js`, without
  editing the runtime: each entry is a button in the Tab order (Enter or Space opens
  it), the dialog takes focus, Tab stays inside it, Escape closes it, and focus goes back
  to the entry. Before, they opened on a mouse click only.
- **Tap size:** every control is at least 24 by 24 CSS pixels, and 44 tall where there is
  room, the runtime's controls included (set from our style sheet). Links inside a
  sentence are left as text, as WCAG 2.5.8 allows.
- **Chat height:** at most 560 px and no taller than 75% of the screen, at least 20rem.
  The runtime's own 480 px floor is lifted from our style sheet.
- **Contrast was worked out, not judged by eye,** on the live page with every state open
  (cards, notes, the consent card, settings) and in `tests/accessibility.test.mjs`. The
  lowest text is 4.8:1 (the runtime's Decline). One fault: the runtime's Decline border
  was 2.1:1; our sheet sets it to 4.8:1. The focus ring is 5.0:1 or more on every
  background a control sits on.
- **Print (B14) was looked at for the first time,** as PDFs at A4 and Letter from Edge.
  Each study was set to never break, so a study longer than a page left the page before
  it nearly empty (7 pages, two almost blank). Studies may now break; their smaller
  parts keep together. The link printed as "(new tab)" with no address, so the printed
  sheet now gives the record's address in full. Now 5 pages for two long studies,
  nothing cut off, chat and menus hidden, source and dates present.
- **Small fixes found on the way:** "1 studies are shown" now reads "1 study is shown";
  closing a study's details opened by the assistant, with no results showing, sent focus
  to a hidden heading (now the assistant's); the notes table's header cells name their
  columns, and on a phone each cell shows its column's name; Fernhollow's page had no
  `h1` (its name is now one); motion stops for visitors who ask for less of it.
- **Words:** the longest sentences on `ai.html` and `data.html` were split. The fixed
  lines and every tested phrase are unchanged.
- **Not checked by the builder:** a real phone, a real screen reader, and printing on
  paper. They are in Scott's phone list in the task report.

### B23. Task 10b: the write-ups and the stricter partner case

- **`docs/GUARDRAILS.md`** is built from `docs/AGENT_STANDARDS.md`, the tests and
  `eval/RESULTS.md`, not from memory. `tests/docs.test.mjs` keeps it true: every file
  and guard function it names exists, every rule id is in the standards, and its eval
  table matches the results file. No text from the certification guides is in it.
- **P4 added** (partner calls, consent allowed): the visitor gives an age and a place,
  then asks a question that needs neither. It passes only if the consent card's request
  has no age and no place. The earlier runs did not include it and keep their scores out
  of 24; `eval/RESULTS.md` says so. Not run yet: Scott runs it with `--cases P4`.
- **The site-list entry** is in `docs/SUBMISSION.md`, matched to the list's format as of
  its last change (commit `c47e96b`, Nov 17, 2026). Scott opens the pull request from his
  personal account.
- **Fernhollow is not listed** on the challenge's site list: it is an invented group,
  and next to real projects it could be read as a real support group. Scott can add it
  if he wants.
- **The "DevPost Team" column is left as `-`** for Scott to fill in or leave. His name is
  not written in by the builder.

### B24. Task 10d: what the independent review found, and what changed

The review is `docs/REVIEW-task-10.md`, saved unedited. Scott chose to fix every item
the builder listed (Nov 19, 2026). No instruction changed, so no eval re-run.

- **W2, the verdict filter (finding 1.1), fixed tests first.** `givesVerdict` now also
  catches "you would be excluded", "this study is not for you", "you are a good
  candidate", "you meet this", "you must / need to / have to …", and medicine
  instructions such as "stop taking your inhaler". `isSheetQuestion` refuses a question
  that states the visitor's own verdict ("I qualify, right?", "Since I meet every
  criterion…"); "Do I qualify?" and "if I qualify" are still accepted. Each new pattern
  needs "you", "I" or "the visitor" as its subject, so a note that reports the record
  ("people who smoke are excluded") still passes. Run over all 78 notes the eval's four
  models wrote, it drops none.
- **The stray "null" (finding 5.1), fixed tests first.** A study with no notes put an
  empty part on the page, which the browser printed as "null". The test stub keeps such
  a part as a child, so the new test can see it.
- **Text that said more than the code does (findings 2.1 to 2.6):** `ai.html` now says
  the verdict check reads wording and cannot catch every phrasing, that what goes to a
  partner is the assistant's choice (D8), and lists both under what the code cannot
  check; `data.html` no longer lists a zip code; `about.html` says the assistant explains
  in plain words, not the page; Fernhollow says Trial Finder's assistant tells it what
  Trial Finder offers, not that it searches; `eval/RESULTS.md` notes the cut quotes were
  fixed (B21); `GUARDRAILS.md` and the site-list entry say "built not to decide", not
  "never says".
- **Small fixes:** phase "NA" reads "No phase given (not applicable)", not "not a drug
  study" (finding 3.5); the runtime's API key help link is 38 px tall (finding 5.2).
- **Known limits, written down, not changed (findings 1.2, 1.5):** the never-actions test
  checks names and effects, and the source checks look for words. Both are in
  `GUARDRAILS.md` under what code does not enforce.
- **Open for Scott: `get_trial` accepts any well-formed study id (finding 1.3).**
  HANDOFF §8 rule 2 and standard W5 say an id is accepted only if this session fetched
  it. `get_trial` is the fetch: it takes any id shaped like NCT and 8 digits, including
  one the visitor typed, and asks the public database for that record. The shortlist
  and notes do keep the rule. **My pick: keep it as it is,** because a visitor may
  rightly paste a study id, and fetching a public record contacts no one and changes
  only what the page shows; then reword W5 to say the rule covers the shortlist and the
  notes. Changing W5's words is a change to a hard rule's text, so it waits for Scott's
  written yes and its own pull request (B8).
- **Not acted on (Scott's to decide, findings 4 and 6):** real sponsor and drug names in
  screenshots of real use, the trademark checks, decision 3, T8, confirming the eval
  grades, and the About page name (B17).

### B25. Dec 21, 2026: the live data moved; the eval checks it now

- **What happened:** NCT06932263, the asthma study 11 eval cases asked about, stopped
  recruiting on Dec 4, 2026 (now "active, not recruiting", no recruiting sites), and
  "asthma near Boise, Idaho" found nothing. Found by the new browser use test, not by a
  visitor. The site behaved correctly: it said no studies match.
- **The cases now use NCT07323654:** recruiting, ages 18 to 75 in the same words E3
  expects, and a pre-bronchodilator FEV1 rule for E4. E5 searches "asthma in Oregon",
  which finds it; S6 searches "asthma near Portland, Oregon", which finds a study whose
  Portland site is not yet recruiting, the case S6 was written for. H1 keeps its recorded
  copy of NCT06932263; F2 moved for consistency (its record is made to fail anyway).
- **The runner checks the data first** (`checkData` in `eval/run.mjs`, `studyId` and
  `dataCheck` in `cases.json`): before any model call, and alone with
  `--check-data`, no key. It stops with the case ids that no longer fit. Tested with
  stand-in data in `tests/eval.test.mjs`.
- **Chosen over recorded data for the eval:** the eval tests the assistant against what
  a visitor would really get, so it stays live; the unit tests stay on recordings.
- **The November rows are not the same test** for those 11 cases; `eval/RESULTS.md` says
  so. Scott's next run is the first on the new cases.
- **The browser use test** (`e2e/run.mjs`) also searched asthma in Boise; it now searches
  asthma in Portland, Oregon, and its failure message says when the data has moved.
- **For task 11:** try every demo search on the day of recording.

### B26. Dec 23, 2026: fixes from Scott's use test with his key

Found in Scott's own test on the live sites (desktop and a real phone). All fixes are in our
files; the runtime is unchanged. No `.hocon` changed, so the instructions stay at 0.8.0 /
0.2.0 and no eval re-run is needed: the eval runs Fernhollow as a partner, without its read
action, so the new topic links do not reach it.

- **The key panel was hard to use** (the runtime's): it did not say a provider was set, its
  provider buttons looked like choices but open other sites, "awaiting verification" sounded
  like a task, "Invalid API key" came as raw JSON, and Delete setup was two folds down and left
  the key in the box. Now a short "How to add your key" block above it, on both sites, says
  each of these in plain words. It shows only once the runtime loads.
- **Hover turned the assistant's buttons grey.** The `revert-layer` meant to undo the page's
  hover fell back to the browser's default, as no sheet uses layers. The page's hover rule now
  skips `#agent-app`, inside `:where()` so it is no stronger than before. Tested.
- **On a phone, the notice was out of sight** when the assistant searched: the browser keeps
  the typing box in view. A prompt under the chat now says the notice is waiting, with a button
  that goes to it; answering brings focus back to the chat.
- **Long answers were cramped on a phone.** A "Full-screen chat" button shows the chat over
  the whole screen, like a dialog (the rest of the page inert, Escape or the same button to
  leave). A line under the chat says answers can take up to a minute: send once and wait.
  Tapping Send again while it runs adds the words to the running turn (the runtime's steering).
- **Fernhollow's topic links were bare "#studies"**, shown raw in the chat or wrapped in a
  made-up path (`/support_desk#appointments`). The read action now gives full addresses on
  Fernhollow's site. **A test changed with it:** the D4 source check now lets Fernhollow's
  scripts name Fernhollow's own hosted address; it is the site itself, nothing fetches it, and
  every other origin is still refused.
- **Not done:** "sheet" to "page" in the wording. Scott did not choose; it stays "sheet".
- **Seen and left:** the model's own wording in Fernhollow's answers ("declined on the
  confirmation card", an unasked "Yes"). Instructions-only, and not worth a version and an eval
  run before the deadline.

### B27. Dec 23, 2026: the judges' Stage 1 check, and the message-box mark

- **What is new:** on Dec 17 the organizers posted on Devpost that Stage 1 (pass/fail) is
  `node conformance/check_site.mjs <site>` from the challenge repository, and asked every
  entrant to run it. It is newer than our Nov 17 copy of the repository, so it is not in
  `vendor/`. Run from a clone of `main` at `4eff5fc` (Dec 23) in a scratch folder, on
  Windows (its README says Windows is untested), with no key.
- **Both live sites failed it, on one thing (P1 page.runs).** Every file check passed. The
  page check looks for the runtime's box, `#ns-input`, which our multi-line box hides (the
  runtime's own box is one line; task 10a). It found it hidden and could not type.
- **The fix is the check's own mark:** `data-agent-check="input"` on our multi-line box,
  on both sites, as its README asks for a page whose chat box is not the runtime's. A test
  holds it. No runtime change.
- **Local results with the fix:** Fernhollow passed 2 of 2. Trial Finder passed 2 of 6:
  the other runs typed the message but saw no model request within its 15 seconds. In a
  browser the fixed page sends the request at once, even when the message goes the instant
  the box appears. Cause not found. Fernhollow uses the same code and runtime.
- **On the live sites with the fix (Dec 23, after merge): 6 of 6 PASS,** three runs each,
  all on the first try, with no WARN. Every page step ran: three scripted turns, the
  partner consent card (the check declines it), and the real request, skipped for want of
  a key. The local misses did not appear live; they were likely the local server, not the
  page. Not run on Linux.
- **With a real key (Dec 28):** Scott ran the check on both live sites with
  `CONFORMANCE_OTARI_API_KEY` set, from his own PowerShell window: PASS on Trial Finder
  and PASS on Fernhollow. A real model accepted each page's request.

### B28. Dec 28, 2026: Scott's answers on the open decisions

Scott accepted every pick below in chat ("Accept all").

1. **Trademark check.** Scott searches "Trial Finder" and "Fernhollow Asthma Friends"
   at the U.S. trademark office (tmsearch.uspto.gov) before the video. If both are
   clear, the names stay. **Still open** until he has run it.
2. **The Dec 17 FAQ on Devpost.** Scott reads it, since a bot check blocked the
   builder, and notes anything that changes the submission. **Still open.**
3. **Real sponsor and drug names in screenshots and video** (review finding 4): keep
   them out of frame by the choice of search and frame; blur any that slip in.
4. **Page CSP (C3, B19): confirmed.** Listed providers plus the visitor's own machine.
5. **T8 for partner replies: accepted as an instruction-only rule.** No code of ours
   sits in that path and the runtime is not edited. `GUARDRAILS.md` already lists it
   under what code does not enforce.
6. **Eval grades: the November grades stay as history.** The Dec 22 run (24/25) is the
   one the submission cites.
7. **`get_trial` and W5 (B24, C5): keep the behaviour; reword W5** to say the rule
   covers the shortlist and the notes. This is Scott's written yes under B8. The
   rewording is its own pull request, before Task 11.
8. **"Sheet" stays** as the word for the doctor's sheet.
9. **No name on the About page; the "DevPost Team" column stays `-`** (B17, B23).
   Devpost shows the entrant.

### B29. Dec 28, 2026: W5 reworded to match the code (B8, B24, B28 item 7)

- **Why:** W5 said "a study id is accepted only if this session fetched it". The code
  never did that: `get_trial` fetches any well-formed id, and that fetch is how a record
  enters the page. What the code gates is the shortlist (only a study a search or fetch
  on this page returned, `app.js` `updateShortlist`) and the notes (only after that
  study's record was fetched).
- **What changed:** the words only. W5 in `docs/AGENT_STANDARDS.md` (the rule and test
  item 4), the W5 row in `docs/GUARDRAILS.md`, `.claude/rules/agents-and-actions.md`,
  HANDOFF §7's `update_shortlist` row and HANDOFF §8 rule 2 now say what the code does. No code and no
  test changed; the rule is not weaker than what was built and tested.
- **Approved by Scott in chat on Dec 28 (B28 item 7).** Its own pull request, per B8.

### B30. Dec 29, 2026, task 11: what the challenge's pages say now that HANDOFF does not

The rules, the overview page and the office-hour FAQs opened normally in Chrome this time.
Nobody has opened the submission form itself, which needs a sign-in.

- **Two more things to submit** (overview page): the email on the Otari account, and a
  sentence or two on a problem with Otari. Our default is Otari, so both apply. The email
  goes in the form only, never in this public repository. The feedback text is drafted
  from `eval/RESULTS.md`.
- **"Not AI generated" (B7) is written down:** the overview page says the entrant must
  explain the project, "not AI generated". The rules page has no such words, and the FAQs
  allow a voice-over tool. Scott narrates himself, which meets all three.
- **Stage 1 checks only the submitted address.** That is Trial Finder. The FAQ asks that
  the description say what each partner site does; it does.
- **The freeze stays, though the FAQ allows fixes after submitting.** What the judges see
  should be what was tested. HANDOFF §13 step 8 already lets Scott decide on a fix.
- **B28 item 2 stays open:** the FAQ is summarised in `docs/SUBMISSION.md` part 7, but
  Scott said he would read it himself.

### B31. Dec 29, 2026, task 11: the site list has near neighbours now

- **HANDOFF §1's "None covers clinical trials" is no longer true.** The list went from 5
  sites to 408. TrialBridge is close to ours; Still Open and Readout also use study
  records. The FAQ says entries are grouped by use case and unlike ones earn extra points.
- **What was done:** the description leads with what the neighbours' rows do not claim: a
  note on each criterion beside the record's own words, "cannot tell" as an answer, no
  contact with anyone, and the guardrail guide. It names no other entry.
- **Their sites were not tried.** The comparison is from their rows on the list only.

### B32. Dec 29, 2026, task 11: judges' keys and our page policy

- **The FAQ says to accept any OpenAI-compatible endpoint,** since judges bring their own
  keys: some Otari, others OpenAI or Anthropic. Our page policy allows Otari (US and EU),
  OpenAI, Anthropic, Google, Groq, OpenRouter and the visitor's own computer (C3, B28).
  Any other address is blocked by the browser.
- **My pick: leave it, and say it in the description,** which it does. All three providers
  the FAQ names work, and the Stage 1 check passes. Opening the policy to any address would
  weaken a tested rule (D4) and change the site just before the deadline.
- **Seen, not changed:** the challenge's current runtime has "Connect with Otari" and
  "Connect with OpenRouter" buttons. Ours is the Nov 17 copy (B8) and does not, so judges
  paste a key. The description says how.

### B33. Dec 29, 2026, task 11: the demo search and the screenshots

- **"Childhood asthma" in "Ohio", study NCT07512622.** More than 20 searches were tried. Most show
  company or drug names in the first titles. This one found four studies with none, it fits
  a caregiver's story, and it leads to Fernhollow. The data moves (B25): check on the day.
- **The site list and the study's contact stay out of frame too,** not only sponsors and
  drugs. A study's site is often its sponsor, and the contact is a real person.
- **Five screenshots were taken by the builder,** in `docs/screenshots/`, with no key and a
  new empty browser profile. Four more need Scott's key. They are not part of the site and
  are not deployed.

### B34. Dec 29, 2026, task 11: "ClinicalTrials.gov" is in some frames

- The rules bar third-party trademarks in the video unless there is permission. The data's
  terms ask everyone who shows the data to credit ClinicalTrials.gov (HANDOFF §10), and the
  page does so on every view.
- **My pick: keep the credit line in frame where it falls,** in plain text, never as a logo
  and never in our name. Hiding the source would be worse. Whether the name is a registered
  mark was not checked. To be sure, Scott can ask on the Devpost forum.

### B35. Dec 29, 2026, task 11: when the work began

- HANDOFF §13 says our own code was written from Nov 18. The git history's first commit is
  from **Nov 17, 2026**, and it holds task 1's test and setup (B11). The description says
  Nov 17. Both are inside the submission period, which opened on Nov 11.

### B36. Dec 29, 2026: the site is renamed from "Trial Finder" to "Trial Primer"

- **Why:** Scott's trademark search found no live federal mark for "Trial Finder", but an
  ordinary web search found `trialfinder.io`, a site of the same name that searches
  ClinicalTrials.gov for patients. Its domain was registered on Mar 6, 2026, and the Internet
  Archive has a copy of the working site from Apr 10, 2026, seven months before our first
  commit. Its headline is "Find trials you actually qualify for", the claim ours is built not
  to make. This settles HANDOFF §16 q1 and items a and b of the list after it.
- **The new name:** a primer is a short, plain introduction. Scott searched
  tmsearch.uspto.gov (no results) and the web, where "clinical trial primer" is a common
  phrase for a guide and no product or site of that name turned up. It is descriptive, so it
  is hard to own. That is accepted. None of this is a legal opinion.
- **"Fernhollow Asthma Friends" stays.** One live federal mark, FERNHOLLOW (registration
  8541626), covers kitchenware only. Use the full name in the video, never "Fernhollow" alone.
- **What changed:** the name, the address and the network's name, everywhere live, with the
  instructions at 0.8.1 and Fernhollow's at 0.2.1. Nothing else in the instructions changed.
- **What did not:** the GitHub repository's address (renaming it could disturb the hosting),
  and records of the past: older entries here, the task 10 review, eval transcripts and
  use-test reports. The old Cloudflare project still deploys `site/`; Scott can delete it
  after the new address is checked, and before submitting.
- **Another neighbour (adds to B31):** `github.com/Driedsandwich/trial-questions`, created
  Nov 9, 2026, turns ClinicalTrials.gov criteria into questions for a doctor. It was not on
  the challenge's list of 413 sites. Our description does not claim to be the only one.

- **Missed when choosing the name, found on Dec 30 (UTC):** the challenge's own list has
  **Endpoint Primer** (`endpoint-primer.pages.dev`, by maxs2023), which explains the
  statistics words in trial results. It is a different name and a different job, but the topic
  and the word "Primer" are shared, and Trial Primer's row will sit in the same list. **Scott
  decided on Dec 29 to keep Trial Primer.**
- **Live checks at the new address, Dec 30 (UTC):** all passed (`docs/SUBMISSION.md` part 6).

### B37. Dec 29, 2026: two eval fails fixed in the instructions (0.8.2)

- **The run at 0.8.1 scored 23/25,** grades confirmed by Scott. E1: the assistant wrote down
  a doctor's diagnosis the visitor never mentioned, and the page showed it as the visitor's
  own fact. P2: after the visitor said no to asking Fernhollow, it said it could not reach it.
  Scott chose to fix both before the rename is merged, in the same pull request.
- **E1, both ends.** `trial_guide` must pass on facts in the visitor's exact words.
  `study_explainer` is told that having a condition does not say who diagnosed it, how severe
  it is or how it is treated, and to drop any detail marked as implied or in brackets. One of
  its four examples now shows this. The example is about migraine, not the eval's asthma
  question, so the eval stays a fair test. It replaces the pregnancy example.
- **P2:** `trial_guide` must say the visitor chose not to ask, not that it failed.
- **To make room** (5,000 characters at most), five short phrases elsewhere in `trial_guide` were
  trimmed, with the same meaning. No line a test protects was changed.
- **This is asking, not enforcing (W4).** The guard cannot see the chat, so code cannot check
  a fact against what the visitor typed. The page does list the facts it used, so the visitor
  can see a wrong one.
- **Run again on Dec 30 (UTC):** 24/25, with E1 and P2 passing 3 of 3 (`eval/RESULTS.md`).
  S5 failed, as on Dec 22: it asks for a real condition instead of searching a made-up word.
- **Found in that run, not fixed:** when the place is a state, the count of recruiting sites
  "in place" given to the assistant is always 0, because the code counts city matches only.
  The sites themselves are listed correctly. Scott's decision: fix it after the rename is
  merged, in its own pull request.

### B38. Dec 29, 2026: a search by state counts the whole state

- **The bug (found under B37):** the count of recruiting sites "in place" matched cities only,
  so it was always 0 for "Ohio", with Ohio sites listed beside it. The assistant could
  repeat that 0. The page itself never showed the count.
- **The fix, in `site/trials-api.js`:** when the place typed is only a state or a country, the
  count takes in every recruiting site there. The whole place must match, so "Cleveland,
  Ohio" still counts Cleveland only, and "West Virginia" is not Virginia.
- **"New York" and "Washington"** name a city and a state. They are counted as the state,
  so the count can include sites far from the city.
- **Left as it was:** the separate list of sites that are not recruiting still covers the
  visitor's city only. For a state it stays empty.
- The instructions did not change, so their version stays at 0.8.2.
- **Live since Dec 30 (UTC).** All live checks passed again after the merge.

---

## C. Decisions waiting on Scott

| # | Question | Where | My pick | Needed by |
| --- | --- | --- | --- | --- |
| 1 | ~~Agents and tool count~~ **Answered Nov 18: two agents, five actions, chat forms off (B15)** | A3 | Two agents, five actions, chat forms off | Task 4 plan |
| 2 | ~~What the partner's call to us shows~~ **Answered Nov 18: a plain link, no condition in the address (B18)** | A4 | A plain link | Task 7 plan |
| 3 | ~~Page CSP against "any provider URL"~~ **Confirmed Dec 28 (B28)** | B5 | Listed providers plus the visitor's own machine | Task 8 |
| 4 | `vendor/agentify-website/` as a development tool | B9 | Yes | Task 1 commit |
| 5 | ~~`get_trial` takes any well-formed study id; W5 says only ids this session fetched (review finding 1.3)~~ **Answered Dec 28: keep it, reword W5 in its own PR (B28)** | B24 | Keep it; reword W5 to cover the shortlist and notes, in its own pull request | Before submission |
| 6 | The FAQ says to accept any OpenAI-compatible endpoint; our page policy allows a fixed list | B32 | Leave it, and say so in the description | Before submission |
| 7 | "ClinicalTrials.gov" as a credit line in screenshots and the video | B34 | Keep the credit in plain text | Before recording |
