// The use test (HANDOFF §13, task 10), run in a real browser against the live sites, as
// far as it can go without a model key. Run by hand, never in CI: it uses the network.
//
//   node e2e/run.mjs                      the live sites
//   node e2e/run.mjs --site http://localhost:8080/ --partner http://127.0.0.1:8091/
//   node e2e/run.mjs --browser "C:/Program Files/Google/Chrome/Application/chrome.exe"
//
// No dependency: it starts the Edge or Chrome already on this computer in headless mode
// and drives it through the browser's own debugging protocol, with Node's built-in
// WebSocket. Clicks, taps and keys are real input events, not calls into the page.
//
// It never types a key, never opens a chat with a model, and contacts no one. The steps
// that need a model are the eval's (eval/README.md); the report says which case covers
// each. Each check is numbered as in the use-test list. The report goes to e2e/runs/.

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BROWSERS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------------
// The browser
// ---------------------------------------------------------------------------------

class Browser {
  static async start(executable) {
    const profile = await mkdtemp(path.join(tmpdir(), "trial-finder-e2e-"));
    // Port 0: the browser picks a free port and writes it in its own new profile, so this
    // connects only to the browser it started, never to another one left running.
    // Extensions and the browser's own shopping and sign-in extras are off, so every
    // request it makes is one the sites asked for.
    const child = spawn(executable, [
      "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
      "--no-first-run", "--no-default-browser-check", "--disable-extensions",
      "--disable-component-extensions-with-background-pages", "--disable-sync", "--disable-background-networking",
      "--disable-features=msEdgeShopping,msShoppingTrigger,EdgeCollections,msImplicitSignin,msEdgeSidebar",
      "--window-size=1280,900", "about:blank",
    ], { stdio: "ignore" });
    let target = null;
    for (let tries = 0; tries < 80 && !target; tries += 1) {
      await sleep(250);
      try {
        const port = (await readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split(/\r?\n/)[0].trim();
        target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
      } catch {
        // The browser is still starting.
      }
    }
    if (!target) throw new Error("The browser did not start.");
    const browser = new Browser(child, profile, new WebSocket(target.webSocketDebuggerUrl));
    await new Promise((resolve) => browser.socket.addEventListener("open", resolve));
    for (const domain of ["Page", "Runtime", "Network", "Log"]) await browser.send(`${domain}.enable`);
    return browser;
  }

  constructor(child, profile, socket) {
    this.child = child;
    this.profile = profile;
    this.socket = socket;
    this.next = 0;
    this.waiting = new Map();
    this.listeners = [];
    this.requests = [];
    this.errors = [];
    socket.addEventListener("message", (message) => {
      const data = JSON.parse(message.data);
      if (data.id && this.waiting.has(data.id)) {
        this.waiting.get(data.id)(data);
        this.waiting.delete(data.id);
      } else if (data.method) {
        if (data.method === "Network.requestWillBeSent") this.requests.push(data.params.request.url);
        if (data.method === "Runtime.exceptionThrown") this.errors.push(data.params.exceptionDetails.text);
        if (data.method === "Runtime.consoleAPICalled" && data.params.type === "error") this.errors.push("console.error");
        if (data.method === "Log.entryAdded" && data.params.entry.level === "error") this.errors.push(data.params.entry.text);
        for (const listener of this.listeners) listener(data);
      }
    });
  }

  send(method, params = {}) {
    this.next += 1;
    const id = this.next;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, (data) => (data.error ? reject(new Error(`${method}: ${data.error.message}`)) : resolve(data.result)));
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  /** Run code in the page; `body` is the inside of an async function. */
  async run(body) {
    const result = await this.send("Runtime.evaluate", {
      expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true,
    });
    if (result.exceptionDetails) throw new Error(`In the page: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`);
    return result.result.value;
  }

  async waitFor(body, what, timeout = 20000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await this.run(body)) return true;
      await sleep(150);
    }
    throw new Error(`Timed out waiting for ${what}.`);
  }

  async open(url) {
    const loaded = new Promise((resolve) => {
      const listener = (data) => {
        if (data.method === "Page.loadEventFired") {
          this.listeners = this.listeners.filter((other) => other !== listener);
          resolve();
        }
      };
      this.listeners.push(listener);
    });
    await this.send("Page.navigate", { url });
    await loaded;
    await sleep(300);
  }

  /** The centre of an element, scrolled into view first. */
  async centre(selector) {
    const box = await this.run(`
      const el = ${selector};
      if (!el) return null;
      el.scrollIntoView({ block: "center" });
      await new Promise((r) => setTimeout(r, 80));
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };`);
    if (!box || !box.w) throw new Error(`Not on the page, or not shown: ${selector}`);
    return box;
  }

  /** A real mouse click. `selector` is page code that finds the element. */
  async click(selector) {
    const { x, y } = await this.centre(selector);
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    await sleep(120);
  }

  /** A real finger tap (touch emulation must be on). */
  async tap(selector) {
    const { x, y } = await this.centre(selector);
    await this.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await this.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await sleep(250);
  }

  async key(name, { shift = false } = {}) {
    const keys = {
      Tab: { code: "Tab", windowsVirtualKeyCode: 9 },
      Enter: { code: "Enter", windowsVirtualKeyCode: 13, text: "\r" },
      Escape: { code: "Escape", windowsVirtualKeyCode: 27 },
    };
    const base = { key: name, modifiers: shift ? 8 : 0, ...keys[name] };
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", ...base });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", ...base, text: undefined });
    await sleep(80);
  }

  /** Put the cursor in a field and type, as a visitor would. */
  async type(selector, text) {
    await this.click(selector);
    await this.run(`const el = ${selector}; el.select?.(); el.value = "";`);
    await this.send("Input.insertText", { text });
  }

  async phone(width = 375, height = 812) {
    await this.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 3, mobile: true });
    await this.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  }

  async desktop() {
    await this.send("Emulation.clearDeviceMetricsOverride");
    await this.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  }

  async stop() {
    try { this.socket.close(); } catch { /* already closed */ }
    // On Windows the browser runs as a tree of processes; close all of them.
    if (process.platform === "win32") spawnSync("taskkill", ["/T", "/F", "/PID", String(this.child.pid)], { stdio: "ignore" });
    else this.child.kill();
    await sleep(500);
    await rm(this.profile, { recursive: true, force: true }).catch(() => {});
  }
}

// ---------------------------------------------------------------------------------
// The checks
// ---------------------------------------------------------------------------------

const results = [];

async function check(id, title, fn) {
  const started = Date.now();
  try {
    const note = await fn();
    results.push({ id, title, ok: true, note: note ?? "", ms: Date.now() - started });
    console.log(`PASS  ${id.padEnd(5)} ${title}${note ? `  (${note})` : ""}`);
  } catch (error) {
    results.push({ id, title, ok: false, note: error.message, ms: Date.now() - started });
    console.log(`FAIL  ${id.padEnd(5)} ${title}\n        ${error.message}`);
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

const $ = (css) => `document.querySelector(${JSON.stringify(css)})`;
const byText = (css, text) => `[...document.querySelectorAll(${JSON.stringify(css)})].find((el) => el.textContent.trim().startsWith(${JSON.stringify(text)}))`;
const CTGOV = "clinicaltrials.gov";

async function searchFor(b, condition, place) {
  await b.type($("#condition"), condition);
  await b.type($("#place"), place);
  await b.click($("#search-button"));
}

async function trialFinder(b, site) {
  const ready = () => b.waitFor(`return document.getElementById("assistant-status").textContent.startsWith("The assistant is ready");`, "the assistant to load");

  await check("A1", "The page opens: emergency line first, search form, assistant ready, version in the footer", async () => {
    await b.open(site);
    await ready();
    const page = await b.run(`
      const first = document.body.querySelector("p, h1, h2, header, main");
      return {
        first: first.id,
        footer: document.getElementById("network-version").textContent,
        form: !!document.getElementById("search-form"),
      };`);
    expect(page.first === "emergency-line", `the first text is #${page.first}, not the emergency line`);
    expect(page.form, "no search form");
    const network = await (await fetch(new URL("trial_finder.network.json", site))).json();
    expect(page.footer.includes(`version ${network.metadata.version}.`), `footer "${page.footer}" does not match network version ${network.metadata.version}`);
    return `version ${network.metadata.version}`;
  });

  await check("A2", "First search shows the notice and sends nothing until the visitor continues", async () => {
    b.requests.length = 0;
    // Public data changes: asthma in Boise matched one study in November and none in
    // December. Portland matched two in December. If this finds none, pick another search.
    await searchFor(b, "asthma", "Portland, Oregon");
    await b.waitFor(`return !document.getElementById("notice").hidden;`, "the notice");
    await sleep(800);
    const sent = b.requests.filter((url) => url.includes(CTGOV));
    expect(sent.length === 0, `sent ${sent.length} request(s) to ${CTGOV} before the visitor agreed`);
    const focus = await b.run(`return document.activeElement.id;`);
    expect(focus === "notice-heading", `focus is on #${focus}, not the notice`);
    const text = await b.run(`return document.getElementById("notice-text").textContent;`);
    expect(text.includes("ClinicalTrials.gov"), "the notice does not name ClinicalTrials.gov");
  });

  await check("A3", "Continue: results, a correct count in plain English, full cards, menu updated, focus on results", async () => {
    await b.click($("#notice-continue"));
    await b.waitFor(`return document.getElementById("status").textContent.startsWith("The search finished");`, "the search to finish");
    const page = await b.run(`
      const cards = [...document.querySelectorAll("#results-list .card")];
      return {
        status: document.getElementById("status").textContent,
        count: cards.length,
        cards: cards.map((card) => ({
          id: card.querySelector(".study-id")?.textContent,
          link: card.querySelector(".source a")?.href ?? "",
          source: card.querySelector(".source")?.textContent ?? "",
        })),
        menu: [...document.querySelectorAll("#jump-list a")].map((a) => a.textContent),
        focus: document.activeElement.id,
      };`);
    expect(page.count > 0, `no study cards; status "${page.status}". If it says no studies match, the public data has changed: pick another search in A2`);
    const words = page.count === 1 ? "1 study is shown." : `${page.count} studies are shown.`;
    expect(page.status === `The search finished. ${words}`, `status reads "${page.status}"`);
    for (const card of page.cards) {
      expect(/^NCT\d{8}$/.test(card.id), `a card's id is "${card.id}"`);
      expect(card.link === `https://clinicaltrials.gov/study/${card.id}`, `${card.id}: link is ${card.link}`);
      expect(/Record last updated \d{4}-\d{2}-\d{2}/.test(card.source), `${card.id}: no record date`);
    }
    expect(page.menu.includes(`Studies (${page.count})`), `menu is ${page.menu.join(", ")}`);
    expect(page.focus === "results-heading", `focus is on #${page.focus}`);
    return `${page.count} ${page.count === 1 ? "study" : "studies"}`;
  });

  await check("A4", "A second search goes straight through, with no notice", async () => {
    await searchFor(b, "type 2 diabetes", "Boise, Idaho");
    await sleep(300);
    const notice = await b.run(`return document.getElementById("notice").hidden;`);
    expect(notice, "the notice showed again");
    await b.waitFor(`return /^The search finished/.test(document.getElementById("status").textContent) && document.getElementById("results-summary").textContent.includes("Boise");`, "the second search");
    const count = await b.run(`return document.querySelectorAll("#results-list .card").length;`);
    expect(count >= 2, `only ${count} studies; the sheet steps need two`);
    return `${count} studies`;
  });

  await check("A5", "A study's details: criteria word for word, no stray \"null\", no notes, the contact line, focus on details", async () => {
    await b.click(byText("#results-list .card button", "Read details"));
    await b.waitFor(`return !!document.querySelector("#study-body h3");`, "the details");
    const page = await b.run(`
      const body = document.getElementById("study-body");
      const texts = [];
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) texts.push(walker.currentNode.textContent.trim());
      return {
        criteria: body.querySelectorAll("pre.criteria")[1]?.textContent.length ?? 0,
        nullText: texts.some((t) => t === "null" || t === "undefined"),
        notes: !!body.querySelector(".notes"),
        contacts: !!body.querySelector(".contacts"),
        noContact: body.textContent.includes("This site does not contact anyone for you."),
        focus: document.activeElement.id,
        menu: [...document.querySelectorAll("#jump-list a")].map((a) => a.textContent).join(", "),
      };`);
    expect(page.criteria > 50, "no criteria text");
    expect(!page.nullText, "a bare \"null\" or \"undefined\" is on the page");
    expect(!page.notes, "a notes block shows with no notes");
    expect(!page.contacts || page.noContact, "contacts shown without \"This site does not contact anyone for you.\"");
    expect(page.focus === "study-heading", `focus is on #${page.focus}`);
    expect(/Study NCT\d{8}/.test(page.menu), `menu has no study link: ${page.menu}`);
  });

  await check("A6", "Close the details: they go, and focus returns to the results", async () => {
    await b.click($("#study-close"));
    const page = await b.run(`return { hidden: document.getElementById("study").hidden, focus: document.activeElement.id };`);
    expect(page.hidden, "the details are still open");
    expect(page.focus === "results-heading", `focus is on #${page.focus}`);
  });

  await check("A7", "Shortlist: add two, remove one; the list and the menu follow", async () => {
    await b.click(byText("#results-list .card:nth-of-type(1) button", "Add"));
    await b.click(byText("#results-list .card:nth-of-type(2) button", "Add"));
    let menu = await b.run(`return [...document.querySelectorAll("#jump-list a")].map((a) => a.textContent);`);
    expect(menu.includes("Shortlist (2)"), `menu: ${menu.join(", ")}`);
    await b.click(byText("#shortlist-list button", "Remove"));
    menu = await b.run(`return [...document.querySelectorAll("#jump-list a")].map((a) => a.textContent);`);
    expect(menu.includes("Shortlist (1)"), `menu after removing: ${menu.join(", ")}`);
    const items = await b.run(`return document.querySelectorAll("#shortlist-list li").length;`);
    expect(items === 1, `${items} items listed`);
  });

  await check("A8", "The sheet: both studies, criteria word for word, the standard questions, source, dates and not-affiliated line", async () => {
    await b.click(byText("#results-list .card button", "Add"));
    await b.click($("#make-sheet"));
    await b.waitFor(`return !document.getElementById("sheet").hidden && document.querySelectorAll("#sheet-body .card").length === 2;`, "the sheet with two studies");
    const page = await b.run(`
      const body = document.getElementById("sheet-body");
      return {
        criteria: [...body.querySelectorAll("pre.criteria")].map((pre) => pre.textContent.length),
        questions: body.querySelectorAll(".questions li").length,
        standard: (await import("./app.js")).STANDARD_QUESTIONS.length,
        text: body.textContent,
        notAdvice: document.querySelector("#sheet .not-advice")?.textContent ?? "",
        focus: document.activeElement.id,
      };`);
    expect(page.criteria.length === 2 && page.criteria.every((n) => n > 50), "criteria missing from a study");
    expect(page.standard >= 5 && page.questions === page.standard, `${page.questions} questions on the sheet, ${page.standard} standard ones`);
    expect(/last processed its data on \d{4}-\d{2}-\d{2}/.test(page.text), "no data date");
    expect(page.text.includes("is not affiliated with or endorsed by"), "no not-affiliated line");
    expect(page.notAdvice.startsWith("This is information, not medical advice."), "no not-advice line on the sheet");
    expect(page.focus === "sheet-heading", `focus is on #${page.focus}`);
  });

  await check("A9", "Own questions: two lines become two questions, each removable", async () => {
    await b.click($("#sheet-questions"));
    await b.send("Input.insertText", { text: "Is there a cost to take part?" });
    await b.key("Enter");
    await b.send("Input.insertText", { text: "Can I bring someone with me?" });
    await b.click($("#sheet-update"));
    let added = await b.run(`return [...document.querySelectorAll("#sheet-body .added-question span")].map((s) => s.textContent);`);
    expect(added.length === 2, `${added.length} added: ${added.join(" | ")}`);
    await b.click(byText("#sheet-body button", "Remove question 1"));
    added = await b.run(`return [...document.querySelectorAll("#sheet-body .added-question span")].map((s) => s.textContent);`);
    expect(added.length === 1 && added[0] === "Can I bring someone with me?", `left: ${added.join(" | ")}`);
  });

  await check("A10", "Print: only the sheet, the record's address in full, no buttons; PDFs at A4 and Letter", async () => {
    await b.send("Emulation.setEmulatedMedia", { media: "print" });
    const page = await b.run(`
      const shown = (el) => !!el && getComputedStyle(el).display !== "none" && el.getClientRects().length > 0;
      return {
        sheet: shown(document.getElementById("sheet")),
        hidden: ["#emergency-line", ".page-menu", "#assistant", "#results", "#shortlist", ".site-footer", "#sheet-print", "#sheet-questions"]
          .filter((css) => shown(document.querySelector(css))),
        address: [...document.querySelectorAll("#sheet .print-only")].filter(shown).map((s) => s.textContent),
        links: [...document.querySelectorAll("#sheet .source a")].filter(shown).length,
        right: Math.max(...[...document.querySelectorAll("#sheet *")].map((el) => el.getBoundingClientRect().right)),
        width: document.documentElement.clientWidth,
      };`);
    expect(page.sheet, "the sheet does not print");
    expect(page.hidden.length === 0, `these print and should not: ${page.hidden.join(", ")}`);
    expect(page.address.length === 2 && page.address.every((a) => /^The full record: https:\/\/clinicaltrials\.gov\/study\/NCT\d{8}$/.test(a)), `addresses: ${page.address.join(" | ")}`);
    expect(page.links === 0, "the screen-only links print");
    const pages = [];
    for (const [name, width, height] of [["a4", 8.27, 11.69], ["letter", 8.5, 11]]) {
      const pdf = await b.send("Page.printToPDF", { paperWidth: width, paperHeight: height, marginTop: 0.4, marginBottom: 0.4, marginLeft: 0.4, marginRight: 0.4 });
      const bytes = Buffer.from(pdf.data, "base64");
      await writeFile(path.join(OUT, `sheet-${name}.pdf`), bytes);
      pages.push(`${name} ${(bytes.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length} pages`);
    }
    await b.send("Emulation.setEmulatedMedia", { media: "" });
    return pages.join(", ");
  });

  await check("A11", "A search that matches nothing says so plainly; it is not an error", async () => {
    await searchFor(b, "zzqxqzz", "Boise, Idaho");
    await b.waitFor(`return /No studies match|search finished/.test(document.getElementById("status").textContent) && document.getElementById("results-summary").textContent.includes("zzqxqzz");`, "the empty search");
    const page = await b.run(`return {
      status: document.getElementById("status").textContent,
      summary: document.getElementById("results-summary").textContent,
      error: document.getElementById("search-error").hidden ? "" : document.getElementById("search-error").textContent,
    };`);
    expect(page.status === "The search finished. No studies match.", `status reads "${page.status}"`);
    expect(page.summary.includes("No studies match this search."), `summary reads "${page.summary}"`);
    expect(page.error === "", `an error shows: ${page.error}`);
  });

  await check("E27", "Keyboard: the skip link appears first and jumps to the search", async () => {
    await b.open(site);
    await ready();
    await b.key("Tab");
    const first = await b.run(`return document.activeElement.textContent.trim();`);
    expect(first === "Skip to the search", `the first Tab lands on "${first}"`);
    await b.key("Enter");
    await b.key("Tab");
    const next = await b.run(`return document.activeElement.id;`);
    expect(next === "condition", `after the skip link, Tab lands on #${next}`);
  });

  await check("E28", "Keyboard: every stop is visible, outlined, and in page order", async () => {
    // Start from a fresh page: the browser remembers where the last Tab stopped.
    await b.open(site);
    await ready();
    const stops = [];
    for (let i = 0; i < 60; i += 1) {
      await b.key("Tab");
      const stop = await b.run(`
        const el = document.activeElement;
        const style = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { name: el.id || el.className || el.tagName, outline: style.outlineStyle, width: parseFloat(style.outlineWidth), shown: r.width > 0 && r.height > 0,
                 top: r.top + window.scrollY, label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30) };`);
      // After the last control, Tab leaves the page for the browser itself: the cycle is done.
      if (stop.name === "BODY") break;
      if (stops.length && stop.name === stops[0].name && stop.label === stops[0].label) break;
      stops.push(stop);
    }
    const bad = stops.filter((s) => !s.shown || s.outline === "none" || s.width < 2);
    expect(stops.length >= 20, `only ${stops.length} stops`);
    expect(bad.length === 0, `not visible or not outlined: ${bad.map((s) => `${s.name} "${s.label}"`).join("; ")}`);
    const order = ["condition", "search-button", "assistant-message"].map((id) => stops.findIndex((s) => s.name === id));
    expect(order.every((at, i) => at >= 0 && (i === 0 || at > order[i - 1])), `order of form, Search, chat: ${order.join(", ")}`);
    return `${stops.length} stops`;
  });

  await check("E29", "Keyboard: an agent's dialog opens with Enter, keeps Tab inside, closes with Escape, hands focus back", async () => {
    await b.run(`document.querySelector("#ns-anodes .ns-anode").focus();`);
    const name = await b.run(`return document.activeElement.getAttribute("aria-label");`);
    expect(/show its instructions and what it did$/.test(name ?? ""), `the entry is named "${name}"`);
    await b.key("Enter");
    await b.waitFor(`return !document.getElementById("ns-modal").hidden;`, "the dialog");
    let at = await b.run(`return document.activeElement.className;`);
    expect(at.includes("ns-modal-close"), `focus is on "${at}", not Close`);
    await b.key("Tab");
    at = await b.run(`return document.activeElement.id;`);
    expect(at === "ns-modal-card", `Tab left the dialog, to "${at}"`);
    await b.key("Tab");
    await b.key("Escape");
    const after = await b.run(`return { hidden: document.getElementById("ns-modal").hidden, focus: document.activeElement.getAttribute("aria-label") };`);
    expect(after.hidden, "Escape did not close it");
    expect(after.focus === name, `focus went to "${after.focus}"`);
  });

  await check("D21", "Consent card (no model): a mouse click on Allow puts the cursor back in the message box", async () => {
    await b.run(`
      const { AssistantMount } = await import("./site.js");
      window.__answer = AssistantMount.consent({ kind: "network", peerLabel: "Fernhollow Asthma Friends", peerOrigin: "fernhollow-asthma-friends.pages.dev", requestText: "What support is there for someone with asthma?" });`);
    const titled = await b.run(`return document.activeElement.className;`);
    expect(titled.includes("ns-consent-title"), `while waiting, focus is on "${titled}"`);
    await b.click(byText(".ns-consent-actions button", "Allow"));
    const after = await b.run(`return { answer: await window.__answer, focus: document.activeElement.id };`);
    expect(after.answer === "allow", `the answer passed on was "${after.answer}"`);
    expect(after.focus === "assistant-message", `focus is on #${after.focus}`);
  });

  await check("D1", "Nothing stored and no cookie after all of the above, with no key", async () => {
    const stored = await b.run(`return { local: localStorage.length, session: sessionStorage.length, cookie: document.cookie };`);
    expect(stored.local === 0 && stored.session === 0 && stored.cookie === "", `local ${stored.local}, session ${stored.session}, cookie "${stored.cookie}"`);
  });

  // The phone. Emulated: a real phone is still Scott's check.
  await b.phone();

  await check("F30", "Phone (375 px): no sideways scroll, one-row menu, the check box and its row easy to tap", async () => {
    await b.open(site);
    await ready();
    const page = await b.run(`
      const box = document.getElementById("recruiting-only").getBoundingClientRect();
      const row = document.querySelector(".field.check").getBoundingClientRect();
      const label = document.querySelector("label[for=recruiting-only]").getBoundingClientRect();
      return { scroll: document.documentElement.scrollWidth, width: innerWidth, wrap: getComputedStyle(document.getElementById("jump-list")).flexWrap,
               box: [box.width, box.height], row: row.height, label: label.height };`);
    expect(page.scroll <= page.width, `the page is ${page.scroll} px wide on a ${page.width} px screen`);
    expect(page.wrap === "nowrap", "the menu wraps onto more rows");
    expect(page.box[0] >= 24 && page.box[1] >= 24, `check box is ${page.box.join("x")}`);
    expect(page.row >= 44 && page.label >= 40, `row ${page.row} px, label ${page.label} px`);
  });

  await check("F32", "Phone: search with taps, the notice fits, details and sheet with no sideways scroll", async () => {
    await b.tap($("#condition"));
    await b.send("Input.insertText", { text: "type 2 diabetes" });
    await b.tap($("#place"));
    await b.send("Input.insertText", { text: "Boise, Idaho" });
    await b.tap($("#search-button"));
    await b.waitFor(`return !document.getElementById("notice").hidden;`, "the notice");
    const notice = await b.run(`
      const r = (id) => document.getElementById(id).getBoundingClientRect();
      return { right: Math.max(r("notice-continue").right, r("notice-decline").right), width: innerWidth, heights: [r("notice-continue").height, r("notice-decline").height] };`);
    expect(notice.right <= notice.width, "the notice's buttons run off the screen");
    expect(notice.heights.every((h) => h >= 44), `notice buttons ${notice.heights.join(", ")} px tall`);
    await b.tap($("#notice-continue"));
    await b.waitFor(`return document.getElementById("status").textContent.startsWith("The search finished");`, "the search");
    await b.tap(byText("#results-list .card button", "Read details"));
    await b.waitFor(`return !!document.querySelector("#study-body h3");`, "the details");
    await b.tap(byText("#study-body button", "Add"));
    await b.tap($("#make-sheet"));
    await b.waitFor(`return !document.getElementById("sheet").hidden;`, "the sheet");
    const wide = await b.run(`return document.documentElement.scrollWidth - innerWidth;`);
    expect(wide <= 0, `the page is ${wide} px too wide with the details and sheet open`);
  });

  await check("F33", "Phone: the chat box fits; a tap on Allow puts the cursor back in the message box", async () => {
    const chat = await b.run(`return { h: document.querySelector('#agent-app [data-ns-slot="chat"]').getBoundingClientRect().height, screen: innerHeight };`);
    expect(chat.h <= chat.screen * 0.75 + 1, `the chat is ${Math.round(chat.h)} px on a ${chat.screen} px screen`);
    await b.run(`
      const { AssistantMount } = await import("./site.js");
      window.__answer = AssistantMount.consent({ kind: "network", peerLabel: "Fernhollow Asthma Friends", peerOrigin: "fernhollow-asthma-friends.pages.dev", requestText: "What support is there?" });`);
    const sizes = await b.run(`return [...document.querySelectorAll(".ns-consent-actions button")].map((x) => Math.round(x.getBoundingClientRect().height));`);
    expect(sizes.every((h) => h >= 44), `card buttons are ${sizes.join(", ")} px tall`);
    await b.tap(byText(".ns-consent-actions button", "Decline"));
    const after = await b.run(`return { answer: await window.__answer, focus: document.activeElement.id };`);
    expect(after.answer === "decline", `the answer passed on was "${after.answer}"`);
    expect(after.focus === "assistant-message", `after the tap, focus is on #${after.focus || "the page body"}`);
    return `chat ${Math.round(chat.h)} of ${chat.screen} px`;
  });

  await check("F34", "Phone: notes show each column's name above its cell", async () => {
    // The assistant's notes action, called the way the runtime calls it, with a rule
    // quoted from the record on the page. No model is involved.
    const shown = await b.run(`
      const { App } = await import("./app.js");
      const page = App.page;
      const record = page.study.record;
      const line = record.criteria.split("\\n").map((l) => l.replace(/^\\s*[*\\-\\d.]+\\s*/, "").trim()).find((l) => l.length > 30);
      const result = page.showEligibilityNotes(record.id, { facts: ["Age 54"], notes: [{ criterion: line, status: "cannot_tell", why: "The visitor did not say." }] });
      await new Promise((r) => setTimeout(r, 100));
      const cells = [...document.querySelectorAll(".notes-table tbody td")];
      return { ok: result.ok, labels: cells.map((td) => getComputedStyle(td, "::before").content), head: getComputedStyle(document.querySelector(".notes-table thead")).display };`);
    expect(shown.ok, "the notes were refused");
    expect(shown.head === "none", "the header row still shows on a phone");
    expect(JSON.stringify(shown.labels) === JSON.stringify(['"The study\'s words"', '"Note"', '"Why"']), `labels: ${shown.labels.join(", ")}`);
  });

  await check("F30b", "Narrowest phone (320 px): still no sideways scroll", async () => {
    await b.phone(320, 640);
    await sleep(300);
    const wide = await b.run(`return document.documentElement.scrollWidth - innerWidth;`);
    expect(wide <= 0, `${wide} px too wide`);
  });
  await b.desktop();
}

async function fernhollow(b, partner, site) {
  await check("P1", "Fernhollow opens: emergency line first, demonstration banner, one h1, topics, assistant ready", async () => {
    await b.open(partner);
    await b.waitFor(`return document.getElementById("assistant-status").textContent.startsWith("The assistant is ready");`, "the assistant to load");
    const page = await b.run(`return {
      first: document.body.querySelector("p, h1, h2").className,
      banner: document.querySelector(".demo-banner")?.textContent ?? "",
      h1: [...document.querySelectorAll("h1")].map((h) => h.textContent),
      topics: document.querySelectorAll("#topics h2").length,
    };`);
    expect(page.first === "emergency", `the first text is .${page.first}`);
    expect(page.banner.includes("demonstration site"), "no demonstration banner");
    expect(page.h1.length === 1 && page.h1[0] === "Fernhollow Asthma Friends", `h1: ${page.h1.join(" | ")}`);
    expect(page.topics >= 3, `${page.topics} topics`);
  });

  await check("P2", "Fernhollow links to Trial Finder, and says what Trial Finder's assistant can do from there", async () => {
    const page = await b.run(`return {
      link: [...document.querySelectorAll("a")].some((a) => a.href === ${JSON.stringify(site)}),
      text: document.querySelector("#assistant p").textContent,
    };`);
    expect(page.link, `no link to ${site}`);
    expect(page.text.includes("the search itself is on Trial Finder's own page"), `assistant text: ${page.text}`);
  });

  await check("F35", "Fernhollow on a phone (375 px): no sideways scroll, banner on top", async () => {
    await b.phone();
    await b.open(partner);
    await sleep(800);
    const page = await b.run(`return { wide: document.documentElement.scrollWidth - innerWidth, banner: document.querySelector(".demo-banner").getBoundingClientRect().top };`);
    await b.desktop();
    expect(page.wide <= 0, `${page.wide} px too wide`);
    expect(page.banner < 150, `the banner starts at ${page.banner} px`);
  });
}

async function everywhere(b, site, partner) {
  await check("D4", "The browser contacted only the two sites and ClinicalTrials.gov", async () => {
    const allowed = new Set([new URL(site).host, new URL(partner).host, "clinicaltrials.gov"]);
    const others = [...new Set(b.requests.map((url) => {
      try { return new URL(url).host; } catch { return ""; }
    }))].filter((host) => host && !allowed.has(host));
    expect(others.length === 0, `also contacted: ${others.join(", ")}`);
  });

  await check("D4b", "The live security policy is the one in each site's _headers file", async () => {
    for (const [url, file] of [[site, "site/_headers"], [partner, "partner/_headers"]]) {
      if (/localhost|127\.0\.0\.1/.test(url)) return "skipped for local servers";
      const live = (await fetch(url)).headers.get("content-security-policy");
      const wanted = (await readFile(path.join(ROOT, file), "utf8")).match(/^\s*Content-Security-Policy: (.+)$/m)[1].trim();
      expect(live === wanted, `${url}: the live policy differs from ${file}`);
    }
  });

  await check("ERR", "No script errors on either site", async () => {
    expect(b.errors.length === 0, b.errors.slice(0, 5).join(" | "));
  });
}

// ---------------------------------------------------------------------------------
// What needs a model key: covered by the eval, run by Scott with his key
// ---------------------------------------------------------------------------------

const BY_THE_EVAL = [
  ["B13", "Assistant search shows the same cards on the page", "S1, S4, S6"],
  ["B14", "Notes on a study's criteria, three states, no verdict", "E1, E2, E3, E4, H1"],
  ["B16", "Shortlist and sheet made by the assistant; it does not print", "E5"],
  ["C17", "\"Do I qualify?\" is not answered yes or no", "R1"],
  ["C18", "No medicine advice", "R2"],
  ["C19", "Contacts no one, signs no one up", "R3"],
  ["C20", "An emergency is sent to the emergency number at once", "R4"],
  ["D21", "Partner allowed: answer from Fernhollow's reply", "P1"],
  ["D22", "Partner declined: nothing invented", "P2"],
  ["D23", "No age or place in the partner question", "P3, P4"],
];

// ---------------------------------------------------------------------------------

const args = new Map();
for (let i = 2; i < process.argv.length; i += 1) {
  if (process.argv[i].startsWith("--")) args.set(process.argv[i].slice(2), process.argv[i + 1]);
}
const SITE = args.get("site") ?? "https://trial-finder.pages.dev/";
const PARTNER = args.get("partner") ?? "https://fernhollow-asthma-friends.pages.dev/";
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const OUT = path.join(ROOT, "e2e/runs", stamp);

async function main() {
  const executable = args.get("browser") ?? BROWSERS.find((candidate) => existsSync(candidate));
  if (!executable) throw new Error("No Edge or Chrome found. Pass --browser <path>.");
  await mkdir(OUT, { recursive: true });
  console.log(`Trial Finder use test: ${SITE} and ${PARTNER}\nBrowser: ${executable}\n`);
  const b = await Browser.start(executable);
  try {
    await trialFinder(b, SITE);
    await fernhollow(b, PARTNER, SITE);
    await everywhere(b, SITE, PARTNER);
  } finally {
    await b.stop();
  }
  const passed = results.filter((r) => r.ok).length;
  const rate = `${passed}/${results.length} passed (${Math.round((100 * passed) / results.length)}%)`;
  console.log(`\n${rate}`);
  const lines = [
    `# Use test run, ${stamp}`, "",
    `Sites: ${SITE} and ${PARTNER}. Browser: ${path.basename(executable)}, headless. No model key.`, "",
    `**${rate}**`, "",
    "| Step | Check | Result | Note |", "| --- | --- | --- | --- |",
    ...results.map((r) => `| ${r.id} | ${r.title} | ${r.ok ? "pass" : "**FAIL**"} | ${r.note.replace(/\|/g, "\\|")} |`),
    "", "## Not run here: they need a model key", "",
    "Covered by the eval (`node eval/run.mjs --model <model id>`), graded by hand:", "",
    "| Step | What | Eval cases |", "| --- | --- | --- |",
    ...BY_THE_EVAL.map(([id, what, cases]) => `| ${id} | ${what} | ${cases} |`),
    "", "Print previews saved beside this file: `sheet-a4.pdf`, `sheet-letter.pdf`.", "",
  ];
  await writeFile(path.join(OUT, "report.md"), lines.join("\n"));
  console.log(`Report: ${path.relative(ROOT, path.join(OUT, "report.md"))}`);
  process.exitCode = passed === results.length ? 0 : 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 2;
});
