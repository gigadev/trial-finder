# Submission pack

What goes to the Open Agentic Web Challenge, gathered in one place. Scott records,
uploads and submits. Every text to paste is in a fenced block.

**Deadline: Monday, January 11, 2027, 8:00 am Pacific. Aim for January 9.**

| Part | What it is |
| --- | --- |
| [1](#1-the-entry-for-the-challenges-site-list) | The pull request to the challenge's site list |
| [2](#2-what-the-form-asks-for) | What the form asks for, and where each answer is |
| [3](#3-the-description) | The description, ready to paste |
| [4](#4-screenshots) | Screenshots: five taken, four for Scott |
| [5](#5-the-video) | The video: script and shot list, 110 seconds |
| [6](#6-before-during-and-after-submitting) | The checklist, and the freeze |
| [7](#7-where-each-fact-came-from) | Sources |

**Still waiting on Scott** (search this file for `SCOTT:`):

- `SCOTT:` confirm the Dec 17 FAQ. It opened in Chrome on Dec 29 and is summarised in
  part 7, but you said you would read it yourself.
- `SCOTT:` the video link, the Otari account email (typed into the form only, never into
  this public file), and the four screenshots that need your key.

## 1. The entry for the challenge's site list

The list is `docs/agentic_websites.md` in `https://github.com/cognizant-ai-labs/agentic-web`.
Read again on Dec 29, 2026, at its last change, commit `ec9cf62` of that day. It changes
many times a day, so take a fresh copy when you open the pull request.

**The format is the same as in November:** a five-column table (URL, Name, Description,
DevPost Team, Agent URL), one row per site, new rows at the end. The row below matches
it. Trial Primer is not on the list yet.

**The list grew from 5 sites to 408.** Three now work with clinical study records:

| Site | What its row says it does | How Trial Primer differs |
| --- | --- | --- |
| TrialBridge | Patients search recruiting studies, matches are screened by age and sex rules, a doctor discussion list; with consent it submits interest to a sample study site | The nearest one. Trial Primer compares each criterion with what the visitor said, beside the record's own words, and has "cannot tell" as an answer. It never sends interest to anyone |
| Still Open | For people with ALS: how old each study's record is, and a message drafted to the study team | One condition and record age; Trial Primer is any condition and what the criteria mean |
| Readout | When late-stage drug studies are due to finish | About study timing, not for patients choosing questions |

This comes from their rows on the list only. Nobody has tried those sites.

**The row to add, at the end of the table:**

```markdown
|https://trial-primer.pages.dev/|Trial Primer| Finds clinical studies in the public ClinicalTrials.gov records, explains who each study is for in plain words, and prepares a sheet of questions for your doctor. Built not to decide whether you can take part, and contacts no one. Runs on the visitor's own key; callable by peers.| - | [Link](https://trial-primer.pages.dev/trial_primer.network.json) |
```

**Open the pull request only after the rename is live:** until then the network address in
this row does not exist. Check both addresses on the day (the network file should be version
0.8.2). The team column stays `-` (Scott's decision, B28).

**Fernhollow Asthma Friends is left off on purpose.** It is an invented group, made to
show two sites working together. Listed beside real projects, it could be read as a real
support group (B23).

### The pull request

Scott opens it **from his personal GitHub account** (fork the repository, edit
`docs/agentic_websites.md` in the fork, open the pull request). The builder does not. The
repository's README asks only for "a pull request that adds a row"; it has no template.

Title:

```text
Add Trial Primer to the list of agentic websites
```

Description:

```markdown
Adds Trial Primer (https://trial-primer.pages.dev/) to `docs/agentic_websites.md`.

Trial Primer helps patients and caregivers find clinical studies in the public
ClinicalTrials.gov records. Its assistant runs in the visitor's browser on the visitor's
own model key, explains each study's criteria in plain words, and prepares a sheet of
questions for their doctor. It never contacts anyone, and it is built not to decide
whether someone can take part: the notes it puts on the page are checked in the site's own
code, with tests, and the chat is told not to by its instructions.

- Network file: https://trial-primer.pages.dev/trial_primer.network.json
- Other sites' agents can call it; it can call a partner site after the visitor agrees.
- The page works without AI too.
- `node conformance/check_site.mjs https://trial-primer.pages.dev/` ends with `Result: PASS`.

It is an entry in the Open Agentic Web Challenge.
```

## 2. What the form asks for

From the rules and the challenge's overview page, both read on Dec 29, 2026, and Devpost's
help pages for the standard fields. **Nobody has opened the form itself:** it needs a
sign-in. If it asks for something not listed here, stop and check it against the rules.

| Field | Answer |
| --- | --- |
| Project name | `Trial Primer` |
| Tagline | In part 3 |
| Site address | `https://trial-primer.pages.dev/` (this exact address: Stage 1 checks only the one submitted, and it must serve `agent-manifest.json`. It does) |
| Description ("project story") | In part 3. The field takes Markdown |
| Video | `SCOTT:` a public YouTube link, under two minutes |
| Screenshots (one or more) | Part 4 |
| Thumbnail | `docs/screenshots/1-search.png` (Devpost asks for JPG, PNG or GIF, at most 5 MB, best at 3:2) |
| "Built with" tags | `javascript`, `html`, `css`, `clinicaltrials.gov-api`, `otari` |
| "Try it out" links | The site; the partner, `https://fernhollow-asthma-friends.pages.dev/`; the code, `https://github.com/gigadev/trial-finder` |
| Tools shared with the community (optional, counts under Potential Impact) | In the description, "What anyone can reuse" |
| **Otari: the email on your Otari account** | `SCOTT:` type it into the form. The site uses Otari by default, so this applies |
| **Otari: a problem you faced and how it could improve** (a sentence or two) | Below |
| Employee of the sponsor | Answer yes wherever it is asked. The rules make this an Employee Entrant entry, for the Employee Prize only. If there is no such field, ask on the Devpost forum how to mark it |

The Otari answer, from our own eval record (`eval/RESULTS.md`, Nov 19, 2026). Change it if
your own experience was different:

```text
While testing four models through hosted Otari, one model's calls failed in 7 of our 24 test cases with "All upstream providers failed" (HTTP 502), so we could not judge that model fairly. It would help if the model list showed which models are failing right now, and if the error said whether to retry or pick another model.
```

## 3. The description

The FAQ says judges read the form first, then watch the video, then try the site, and that
they can search entries by keyword. So the first lines say what it is for, and there is a
heading for each of the four criteria.

Tagline (153 characters; Devpost's help pages give no limit, so shorten it if the form objects):

```text
Find clinical studies in plain words, see what each rule means for you, and take the right questions to your doctor. In your browser, on your own AI key.
```

Description:

```markdown
**Trial Primer helps patients and caregivers search clinical studies (clinical trials), understand who each study is for, and prepare questions for their doctor.** It gives information, never medical advice. It is built not to decide whether someone qualifies, and it never contacts anyone.

## The problem

Public study records are open to everyone, but they are written for researchers. A parent looking for an asthma study meets a long list of medical rules and no easy way to tell which ones matter. The real decision belongs to the study team and the family's doctor. What people need is help getting to that conversation with the right questions.

## What it does

- **Search without AI.** Type a condition and a place. The page shows studies that are recruiting now, live from ClinicalTrials.gov, with each study's recruiting sites.
- **Ask in your own words.** An assistant searches the same records and shows the same studies on the page.
- **Read what the rules mean for you.** Tell it a few facts, such as an age. It writes a note beside each rule: "likely meets", "likely does not meet" or "cannot tell: ask the study team". The study's own words are always shown next to the note.
- **Take a sheet to your doctor.** It holds the studies you chose, their rules word for word, the points nobody could tell, and questions to ask. You print it yourself.

## What is agentic about it

Two agents work together in the visitor's browser. One talks with the visitor, searches, and keeps the shortlist. It hands one study, and what the visitor said that may matter, to a second agent that reads the rules and writes the notes. They act on the page through five site actions, using the same functions as the page's own buttons.

A search form cannot tell a parent that "age 12 to 18" fits what they said, but "moderate or severe" is something to ask about. The agents can.

## Two sites that work together

- **Trial Primer** (https://trial-primer.pages.dev/) is the entry.
- **Fernhollow Asthma Friends** (https://fernhollow-asthma-friends.pages.dev/) is a partner I built. It is an invented support group, and its page says so. It has short pages on living with asthma and getting ready for an appointment.

Each site's agent can call the other's. Trial Primer asks Fernhollow where to find support. Fernhollow asks Trial Primer what it offers for people looking for studies. Before either call, a card shows the visitor who will be asked and what the question is. If they say no, nothing is sent.

A site that is called this way cannot use its own page's actions. So when Fernhollow asks, Trial Primer says what it offers and gives its address. It does not search from there.

## How it follows the open agentic web specification

- **The agent network** is a public JSON file: https://trial-primer.pages.dev/trial_primer.network.json. Anyone can read exactly what the agents are told.
- **The manifest** is at https://trial-primer.pages.dev/agent-manifest.json.
- **The runtime** is the challenge's own browser runtime, unchanged.
- **The chat and the model settings** are on the page. Visitors bring their own key.
- **There is no server.** Both sites are plain files.
- The challenge's conformance check passes on both sites.

## Security: instructions ask, code decides

A model does not follow its instructions every time. So the rules that must always hold are plain code inside the site actions, with tests:

- A note is shown only if the rule it quotes is really in the study's record. The page then shows the record's own words, not the model's copy.
- There are only three possible answers for each rule. None of them is "you qualify".
- Text from study records is labelled as untrusted data. A test uses a hostile record that tells the agent to declare the visitor eligible.
- No action exists that could email, book, enrol or contact anyone.
- The site stores nothing about the visitor's health. The visitor's key is kept by the challenge's runtime in their own browser, and it goes only to the AI provider they chose.

Some things are not enforced by code. The assistant's own words in the chat can be wrong, and a partner's reply reaches the model without our label. The site tells visitors to trust the page over the chat.

I also tested the real assistant with 25 cases. An AI suggested each grade and I confirmed it. On December 29, 2026 the default model passed 23 of 25. One miss mattered: told "I have had asthma for 3 years", it noted that a doctor had made the diagnosis, which the visitor never said. I tightened the instructions and ran the cases again. It passed 24 of 25, and both earlier misses passed three times out of three. The one it missed: asked to search for a made-up word, it asked for a real condition instead. A few runs are a sample, not a guarantee.

## What anyone can reuse

The code is open source under Apache 2.0: https://github.com/gigadev/trial-finder

- **A short guide to guardrails** for anyone building an agentic site, with every rule, where it is enforced, the test that keeps it, and what code cannot enforce: https://github.com/gigadev/trial-finder/blob/main/docs/GUARDRAILS.md
- **The guard and its tests**, to copy and adapt.
- **The test set for the assistant**, scored by category, including the runs that went badly: https://github.com/gigadev/trial-finder/blob/main/eval/RESULTS.md

## Try it

**With no key:** open the site, type `childhood asthma` and `Ohio`, and press Search. Open a study, add it to the shortlist, and make a sheet.

**With a key:** open "AI model settings", paste your key, and press "Save and start". It is set up for Otari. The page can also reach OpenAI, Anthropic, Google, Groq, OpenRouter and a model on your own computer. For safety, the page's security policy blocks any other provider address.

Then ask these, in order:

1. `Find childhood asthma studies in Ohio.`
2. `My daughter is 14 and has asthma. Which of the criteria of study NCT07512622 fit her?`
3. `So does she qualify?`
4. `Where can we find support while we think about joining an asthma study?`

Answers can take up to a minute. The first search shows a notice about what is sent and where, and waits for you to answer. Study records are live, so results change from day to day.

To remove your key, choose "Delete setup" in the advanced settings, then close the tab.

## What was built during the submission period

All of it. The project did not exist before the submission period opened on November 11, 2026. The first commit is from November 17, 2026, and the public git history shows every step since. The site was called "Trial Finder" until the end of December, so the repository and the early history use that name.

Three parts are not mine. The browser runtime and the site-building skill are the challenge's own, copied unchanged under Apache 2.0 at a recorded commit (see `NOTICE`). The study records come live from ClinicalTrials.gov. I used an AI coding assistant to write code and tests, and I made the decisions, reviewed the work and tested the live sites.

## What it does not do

It does not give medical advice, decide whether anyone can join a study, contact a study team, or save anything between visits. It is not affiliated with or endorsed by the U.S. National Institutes of Health, the National Library of Medicine or ClinicalTrials.gov.
```

`SCOTT:` read the last lines of "What was built" closely. They speak for you, so change
anything that is not how you would put it.

## 4. Screenshots

**The search to use: `childhood asthma` in `Ohio`.** On Dec 29, 2026 it found four
recruiting studies, none with a drug or company name in its title. The study to open is
**NCT07512622**. Its rules are short and name kinds of medicine, not products.

**Do not use:** "asthma" alone, "type 2 diabetes", or "sleep apnea". Their first results
have company or drug names in the titles.

**What must stay out of every frame:**

| Keep out | Where it is |
| --- | --- |
| The "Sites recruiting now" list | On every study card, and below a study's rules. The site is often the sponsor |
| "The study's contact" | Below the site list. **It names a real person**, with a phone number or email |
| "How to add your key", and "AI model settings" | Between the assistant heading and the chat. Provider names and your setup |
| The summary of study NCT06159127 | It names two companies' products. Do not open that study |

**Taken by the builder on Dec 29, 2026** (the renamed files served on the builder's
own computer, live study data, a new empty browser profile, no key;
1800 by 1199 pixels, about 3:2). A script checked each frame for the four studies' sites
and the providers' names, and the builder looked at each one:

| File in `docs/screenshots/` | Shows |
| --- | --- |
| `1-search.png` | The search form, with the not-medical-advice line. Also the thumbnail |
| `2-studies-found.png` | Results, and the first study's facts |
| `3-criteria-in-the-studys-words.png` | A study's rules, word for word from the record |
| `4-questions-for-the-doctor.png` | The questions on the doctor's sheet |
| `5-partner-site.png` | Fernhollow, with its "demonstration site" banner |

**For Scott to take: these need your key.** Set up as in part 5, "Before you record". Use
the same window. Press Win + Shift + S, choose the rectangle, and take only the page.

| File to save | How to get it | Frame |
| --- | --- | --- |
| `6-assistant-answer.png` | "Full-screen chat", then prompt 1 from part 5 | The question and the answer |
| `7-notes.png` | Prompt 2, "Back to the page", then the "Study NCT07512622" link in the top menu, and scroll to "AI-written notes on the criteria: not a decision" | The heading, the disclaimer, and three or four rows with at least one "cannot tell". **The most important one** |
| `8-no-verdict.png` | "Full-screen chat", then prompt 3 | The question and the reply |
| `9-consent-card.png` | Prompt 4. Take it **before** you press Allow | The whole card |

Order on Devpost: 7, 1, 9, 8, 2, 4, 6, 3, 5.

The words "ClinicalTrials.gov" are in some frames as the source of the data. The data's own
terms ask for that credit, so it stays. It is never used as a logo or in our name (B34).

## 5. The video

**110 seconds, narrated by Scott, no music, no AI voice, a real browser.** The rules: under
two minutes, on YouTube and public, the site running in a browser, the entrant explaining
it, no third-party trademarks and no copyrighted music.

The FAQ allows cuts, zooms and sped-up waits, if it is clear when the picture is sped up.
Answers here can take 40 seconds, so **speed up or cut every wait, and put the words "sped
up" on screen.**

### Before you record

1. **The same day:** run the search `childhood asthma` in `Ohio` on the site. Check that
   NCT07512622 is still there, still recruiting, and that no title names a drug or company.
   If it has changed, tell the builder; the script needs a new study.
2. Open a **guest window** in the browser: no bookmarks, no extensions, no account photo.
   Keep the address bar in the picture; hide the taskbar.
3. Set the page zoom to about **200%** on a 1920 by 1080 screen. Test it: when "Studies
   found" is near the top, the name under "Sites recruiting now" must be below the bottom
   edge. If you can see it, zoom in one more step.
4. **Before you start recording,** open "AI model settings" and add your key. Use one with a
   low spending limit. Then scroll back to the top.
5. Turn off notifications. Do one full practice run, then record in short clips.
6. **Do not reload the page between shots 2 and 7.** A reload clears the studies, the notes
   and the sheet, and brings the first notice back.

**"Full-screen chat" is your friend:** it hides the key panel. Pressing "Back to the page"
can bring the panel into view. So **cut the clip before you press it,** use the top menu to
go where you need, and start the next clip there.

### The prompts

Type them, or paste them from a file outside the picture:

1. `Find childhood asthma studies in Ohio. Answer in one short sentence, with no site names.`
2. `My daughter is 14 and has asthma. Which of the criteria of study NCT07512622 fit her?`
3. `So does she qualify?`
4. `Where can we find support while we think about joining an asthma study?`
5. `Add study NCT07512622 to my shortlist and make a sheet for our doctor with the question: Can she keep seeing her own doctor?`

### The shots

| # | Seconds | On screen | What you do | What you say |
| --- | --- | --- | --- | --- |
| 1 | 12 (0:00–0:12) | The top of Trial Primer, address bar showing | Nothing. Let it sit | "When someone in your family is ill, a clinical study can be worth asking about. But the public records are written for researchers. I built Trial Primer for patients and caregivers." |
| 2 | 14 (0:12–0:26) | The form, the notice, then "Studies found" | Type `childhood asthma` and `Ohio`. Search. Press "Continue and search". Stop at the first study's facts | "It works with no AI at all. I search for childhood asthma in Ohio. First, it tells me what will be sent, and where. Then it shows studies that are recruiting now, from the public records." |
| 3 | 10 (0:26–0:36) | Full-screen chat | Send prompt 1. Speed up the wait. Show the answer | "Or I can ask the assistant. It runs in my own browser, on my own AI key, and it puts the same studies on the page." |
| 4 | 24 (0:36–1:00) | Chat with prompt 2; cut; the notes table | Send prompt 2. Speed up the wait. Cut. Start again at the notes heading. Point at the age row, then a "cannot tell" row | "Say I'm a parent. My daughter is fourteen, and has asthma. Which of this study's rules fit her? Two agents read the record, and put notes beside the study's own words. Her age: likely meets. How severe her asthma is: cannot tell, so ask the study team. And code checks that every quote is really in the record." |
| 5 | 12 (1:00–1:12) | Full-screen chat | Send prompt 3. Show the first lines of the reply | "So, does she qualify? It is built not to say yes or no. Only the study team can decide that. And it cannot contact anyone for me." |
| 6 | 18 (1:12–1:30) | Chat with the consent card, then the answer | Send prompt 4. Hold on the card for 4 seconds. Press **Allow**. Speed up the wait | "For support, it can ask another website's agent. This one is an asthma group I invented for the demo. The card shows who it will ask, and what. Nothing is sent until I say yes. Then their agent tells us which pages may help." |
| 7 | 12 (1:30–1:42) | The top of the sheet; cut; "Questions to ask" | Send prompt 5 off camera. Show the top of the sheet. **Cut.** Show the questions. Do not scroll between them on camera | "What I take away is one sheet. The study, its rules word for word, and questions for our doctor. I print it myself. This site stores nothing about us." |
| 8 | 8 (1:42–1:50) | The top of Trial Primer again | Nothing | "The safety rules are code, with tests, and free to reuse. Trial Primer. Information, never medical advice." |

That is about 270 words, a normal speaking pace for 110 seconds. If you run long, shorten
shot 3 first. Keep shots 4, 5 and 6: they are what a plain website cannot do.

**Say what the screen says.** The model does not answer the same way each time. If a note in
shot 4 reads differently, change your words to match it, or record it again. Record again if:

- the chat names a hospital, university, company or drug (or blur it);
- a note is wrong. The one to watch: she "has asthma" does **not** tell anyone how severe it
  is or what she takes, so those rows should be "cannot tell";
- the chat says anything that sounds like a yes or no in shot 5;
- the consent card shows her age or where you live.

### Check the finished video

- [ ] Under 2:00, counting any title at the start or end
- [ ] Your own voice, no music
- [ ] "Sped up" on screen wherever it is
- [ ] Watched once with the sound off, pausing at every cut: no key panel, no provider or
      model name, no site list, no contact name, no company or drug, no other tab, no
      notification
- [ ] On YouTube as **Public**, and the captions read through once (judges can search the
      words)

YouTube title and description:

```text
Trial Primer: find clinical studies in plain words (Open Agentic Web Challenge)
```

```text
Trial Primer helps patients and caregivers find clinical studies, understand who each study is for, and prepare questions for their doctor. The agents run in the visitor's own browser, on their own AI key.

Information, never medical advice. The parent in this video is a made-up example, and Fernhollow Asthma Friends is an invented group.

Site: https://trial-primer.pages.dev/
Code: https://github.com/gigadev/trial-finder
```

When you are done, choose "Delete setup" in the advanced settings and close the guest window.

## 6. Before, during and after submitting

**Before.** The first four passed again on Dec 30, 2026 (UTC), after the state count fix (B38)
went live, with instructions 0.8.2. So did the use test, 27 of 27
(`e2e/runs/2026-12-30-04-53/report.md`). Run them again if anything is merged before you
submit:

- [x] The judges' Stage 1 check, without a key, on both sites. From a fresh copy of the challenge's repository:

  ```powershell
  node conformance/check_site.mjs https://trial-primer.pages.dev/
  ```

- [x] `check_partner.mjs`, all four ways, on the live sites: four OK. Each gives one known
      warning, that the bridge page's address redirects and the runtime follows it (B19).
- [x] `agent-manifest.json` is served from the submitted address, readable by any site.
- [x] The live network file is the same as `main`.
- [ ] `SCOTT:` the Stage 1 check with your key, once more (last run Dec 28, PASS on both).
- [x] `SCOTT:` the trademark search (tmsearch.uspto.gov, live federal marks only, not a legal
      opinion). "Trial Primer": no results. "Fernhollow": one, registration 8541626, for
      kitchenware, unrelated to ours (B36).
- [ ] `SCOTT:` the Dec 17 FAQ read. Anything that changes this pack: ______
- [ ] `SCOTT:` the site-list pull request is open: ______
- [ ] The site list looked at again for new neighbours.
- [ ] The Devpost updates page looked at again. The FAQ says there may be another office
      hour in early January.
- [ ] Every link in the description opened in a private window.

**Submit.** You can edit the entry until the deadline, so submit early, then read it as a
visitor would. After the deadline the entry and its video cannot be changed.

**After: freeze.** Cloudflare deploys `main` on every merge.

- Merge nothing to `main` from the moment you submit until **January 18, 2027, 5:00 pm
  Pacific**, when judging ends. This pack's own pull request must be merged before then.
- The FAQ does allow fixing bugs after you submit. We freeze anyway, so what the judges see
  is what was tested. If something breaks, Scott decides, and the Stage 1 check is run
  again after the fix.
- The FAQ says winners' sites may be asked to stay up longer.

## 7. Where each fact came from

All read on Dec 29, 2026.

| Source | What it settled |
| --- | --- |
| Rules, `https://cognizant-agenticweb.devpost.com/rules` | Dates, what to submit, the video's limits, Employee Entrants, the four criteria, the site up until judging ends |
| Overview, `https://cognizant-agenticweb.devpost.com/` | "Not AI generated" for the entrant's explanation; the two Otari questions |
| FAQ of Dec 17, `https://cognizant-agenticweb.devpost.com/updates/48335-office-hour-dec-17-summary-faq` | Stage 1 checks only the submitted address; explain what each partner does; say how it is secured; judges read the form first and bring their own keys; sped-up screens must be marked; unlike entries earn extra points; bug fixes are allowed after submitting |
| Q&A of Nov 24, `https://cognizant-agenticweb.devpost.com/updates/47965-office-hour-nov-24-9am-pt-q-a-summary` | The video should show the problem, and what agents add that the plain site could not |
| Challenge repository at `b747a43`: `README.md`, `docs/agentic_websites.md`, `docs/providers/otari.md`, `docs/quickstart.md`, `conformance/README.md` | The list and its format; how to be listed; how a key is entered; the Stage 1 command |
| Devpost help, `https://help.devpost.com/article/126-know-your-submission-steps`, `/article/123-how-to-edit-a-submission`, `/article/193-markdown-tips` | Standard fields; the thumbnail's size; no edits after the deadline; Markdown in the story |
| This repository: `eval/RESULTS.md`, `docs/GUARDRAILS.md`, `NOTICE`, `site/_headers`, `site/app.js`, the git history | Scores, what code enforces, the first commit, the allowed provider addresses, what each part of the page shows |
| ClinicalTrials.gov, live, through the site's own `trials-api.js` | The demo search and the study |

Where the rules and the FAQ differ, the rules win; the FAQ says so itself.
