import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8"
};

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const target = path.resolve(root, "." + pathname);
  if (!target.startsWith(root + path.sep) && target !== root) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  fs.readFile(target, (error, data) => {
    if (error) {
      response.writeHead(404).end("Not found");
      return;
    }
    response.writeHead(200, { "content-type": mime[path.extname(target)] || "application/octet-stream" });
    response.end(data);
  });
});

await new Promise(resolve => server.listen(4173, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const failures = [];
  page.on("pageerror", error => failures.push(error.message));

  const suites = [
    "pxl3-lexer-tests.html",
    "pxl3-parser-tests.html",
    "pxl3-semantic-tests.html",
    "version-selector-tests.html",
    "pxl-source-pipeline-tests.html"
  ];

  for (const suite of suites) {
    failures.length = 0;
    await page.goto("http://127.0.0.1:4173/tests/" + suite, { waitUntil: "load" });
    await page.waitForFunction(() => {
      const summary = document.getElementById("summary");
      return summary && summary.textContent !== "Running…";
    });
    const summary = await page.locator("#summary").innerText();
    const details = await page.locator("#results").innerText();
    assert.match(summary, /\d+\/\d+ tests passed/, suite + ": " + summary);
    assert.doesNotMatch(summary, /^0\//, suite + ": no tests were discovered");
    assert.equal(failures.length, 0, suite + " browser errors: " + failures.join("; "));
    console.log("PASS " + suite + " — " + summary);
    if (!/^(\d+)\/\1 tests passed$/.test(summary)) {
      throw new Error(suite + " has failing tests:\n" + details);
    }
  }

  failures.length = 0;
  await page.goto("http://127.0.0.1:4173/tests/pxl2-legacy-compatibility-check.html", { waitUntil: "load" });
  await page.locator("#run").click();
  await page.waitForFunction(() => /27\/27/.test(document.getElementById("status")?.textContent || ""));
  const report = JSON.parse(await page.locator("#output").innerText());
  assert.equal(report.fixtureCount, 27);
  assert.equal(report.passed, 27);
  assert.equal(report.failed, 0);
  assert.equal(failures.length, 0, "legacy browser errors: " + failures.join("; "));
  console.log("PASS pxl2-legacy-compatibility-check.html — 27/27 fixtures");
  failures.length = 0;
  await page.goto("http://127.0.0.1:4173/apps/pcs-3.0-alpha.html", { waitUntil: "load" });
  await page.waitForFunction(() => /PXL 3.0 выполнен/.test(document.getElementById("status")?.textContent || ""));
  assert.equal(await page.locator("#preview").evaluate(el => el.width), 32);
  assert.equal(await page.locator("#preview").evaluate(el => el.height), 32);
  assert.equal(failures.length, 0, "PCS Alpha page errors: " + failures.join("; "));
  console.log("PASS pcs-3.0-alpha.html — default PXL 3.0 program executed");

  await page.locator("#code").fill("CANVAS 2 2\nPIXEL 1 1");
  await page.locator("#run").click();
  await page.waitForFunction(() => /PXL 2.0 выполнен/.test(document.getElementById("status")?.textContent || ""));
  assert.equal(await page.locator("#preview").evaluate(el => el.width), 2);
  assert.equal(await page.locator("#preview").evaluate(el => el.height), 2);
  console.log("PASS pcs-3.0-alpha.html — PXL 2.0 fallback preserved");

  await page.locator("#manualModeBtn").click();
  await page.locator("#manualTool").selectOption("pencil");
  const manualCanvas = page.locator("#preview");
  await manualCanvas.evaluate(el => { el.style.width = "320px"; el.style.height = "320px"; });
  const manualBox = await manualCanvas.boundingBox();
  await page.mouse.click(manualBox.x + 45, manualBox.y + 55);

  await page.locator("#manualTool").selectOption("line");
  await page.locator("#manualColor").evaluate(el => { el.value = "#ff0000"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.mouse.move(manualBox.x + 15, manualBox.y + 15);
  await page.mouse.down();
  await page.mouse.move(manualBox.x + 35, manualBox.y + 15);
  await page.mouse.up();

  await page.locator("#manualTool").selectOption("rect");
  await page.locator("#manualColor").evaluate(el => { el.value = "#0000ff"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.mouse.move(manualBox.x + 65, manualBox.y + 65);
  await page.mouse.down();
  await page.mouse.move(manualBox.x + 75, manualBox.y + 75);
  await page.mouse.up();

  const manualDownloadPromise = page.waitForEvent("download");
  await page.locator("#saveProject").click();
  const manualDownload = await manualDownloadPromise;
  const manualDownloadPath = await manualDownload.path();
  const manualSavedProject = JSON.parse(await fs.promises.readFile(manualDownloadPath, "utf8"));

  await page.locator("#manualConvert").click();
  await page.waitForFunction(() => /PXL 3.0 выполнен/.test(document.getElementById("status")?.textContent || ""));
  const generatedSource = await page.locator("#code").inputValue();
  assert.match(generatedSource, /VERSION 3\.0/);
  assert.match(generatedSource, /PIXEL 4, 5/);
  assert.match(generatedSource, /RECT 1, 1, 3, 1/);
  assert.match(generatedSource, /RECT 6, 6, 7, 7/);
  assert.equal(manualSavedProject.source, generatedSource, "saving in manual mode must serialize the visible raster");

  console.log("PASS pcs-3.0-alpha.html — manual pixel converted to PXL 3.0");

  const projectSource = "VERSION 3.0\nCANVAS 3, 2\nCOLOR #00AAFF\nPIXEL 1, 1";
  const projectFixture = {
    format: "PXL-PROJECT",
    formatVersion: 1,
    metadata: {
      name: "Browser roundtrip",
      createdAt: "2026-12-16T00:00:00.000Z",
      updatedAt: "2026-12-16T00:01:00.000Z"
    },
    source: projectSource
  };
  await page.locator("#projectFile").setInputFiles({
    name: "browser-roundtrip.pxl",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(projectFixture), "utf8")
  });
  await page.waitForFunction(() => document.getElementById("code")?.value.includes("CANVAS 3, 2"));
  assert.equal(await page.locator("#projectName").inputValue(), "Browser roundtrip");
  await page.waitForFunction(() => /Проект «Browser roundtrip» открыт/.test(document.getElementById("status")?.textContent || ""));
  assert.equal(await page.locator("#preview").evaluate(el => el.width), 3);
  assert.equal(await page.locator("#preview").evaluate(el => el.height), 2);
  console.log("PASS pcs-3.0-alpha.html — .pxl project opened and rendered");

  const downloadPromise = page.waitForEvent("download");
  await page.locator("#saveProject").click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "Browser roundtrip.pxl");
  const downloadPath = await download.path();
  const savedProject = JSON.parse(await fs.promises.readFile(downloadPath, "utf8"));
  assert.equal(savedProject.format, "PXL-PROJECT");
  assert.equal(savedProject.formatVersion, 1);
  assert.equal(savedProject.source, projectSource);
  assert.equal(savedProject.metadata.name, "Browser roundtrip");
  console.log("PASS pcs-3.0-alpha.html — .pxl project saved with source and metadata");

  await page.setViewportSize({ width: 390, height: 844 });
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(hasHorizontalOverflow, false, "PCS header and workspace must fit a narrow mobile viewport");
  console.log("PASS pcs-3.0-alpha.html — project controls fit a mobile viewport");

  await page.setViewportSize({ width: 1440, height: 900 });
  failures.length = 0;
  await page.goto("http://127.0.0.1:4173/apps/pcs-3.0-alpha2.html", { waitUntil: "load" });
  await page.waitForFunction(() => /Совместный режим/.test(document.getElementById("status")?.textContent || ""));
  assert.equal(await page.locator("#workspace").getAttribute("data-mode"), "split");
  assert.equal(await page.locator("#preview").evaluate(el => el.width), 32);
  assert.match(await page.locator("#result").innerText(), /PXL 3.0 выполнен/);
  assert.equal(failures.length, 0, "PCS Alpha 2 page errors: " + failures.join("; "));
  console.log("PASS pcs-3.0-alpha2.html — initial shared workspace and PXL 3.0 render");

  for (const theme of ["stock", "dark", "light", "minimal", "pxl"]) {
    await page.locator("#themeSelect").selectOption(theme);
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
  }
  console.log("PASS pcs-3.0-alpha2.html — all five appearance choices apply");

  await page.locator("#run").click();
  await page.locator("#manualModeBtn").click();
  const alpha2Canvas = page.locator("#preview");
  await alpha2Canvas.evaluate(el => { el.style.width = "320px"; el.style.height = "320px"; });
  const alpha2Box = await alpha2Canvas.boundingBox();
  await page.mouse.click(alpha2Box.x + 45, alpha2Box.y + 55);
  assert.match(await page.locator("#projectState").innerText(), /Не сохранено/);
  page.once("dialog", dialog => dialog.accept());
  const alpha2SavePromise = page.waitForEvent("download");
  await page.locator("#saveProject").click();
  const alpha2Download = await alpha2SavePromise;
  const alpha2SavedPath = await alpha2Download.path();
  const alpha2SavedProject = JSON.parse(await fs.promises.readFile(alpha2SavedPath, "utf8"));
  assert.match(alpha2SavedProject.source, /VERSION 3\\.0/);
  assert.equal(await page.locator("#code").inputValue(), alpha2SavedProject.source, "manual save must confirm before replacing authored code");
  assert.match(await page.locator("#projectState").innerText(), /Сохранено/);
  const authoredCode = await page.locator("#code").inputValue();
  await page.locator("#codeModeBtn").click();
  assert.equal(await page.locator("#code").inputValue(), authoredCode, "switching to code mode must preserve authored source");
  await page.locator("#modeSplit").click();
  page.once("dialog", dialog => dialog.accept());
  await page.locator("#manualConvert").click();
  await page.waitForFunction(() => /Рисунок преобразован в PXL 3.0/.test(document.getElementById("status")?.textContent || ""));
  assert.match(await page.locator("#code").inputValue(), /VERSION 3\.0/);
  console.log("PASS pcs-3.0-alpha2.html — mode switching preserves code and conversion requires confirmation");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#codeModeBtn").click();
  assert.equal(await page.locator("#codePanel").evaluate(el => getComputedStyle(el).display !== "none"), true);
  assert.equal(await page.locator(".stage").evaluate(el => getComputedStyle(el).display), "none");
  await page.locator("#manualModeBtn").click();
  assert.equal(await page.locator(".stage").evaluate(el => getComputedStyle(el).display !== "none"), true);
  assert.equal(await page.locator("#codePanel").evaluate(el => getComputedStyle(el).display), "none");
  const alpha2Overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(alpha2Overflow, false, "Alpha 2 tabs must fit a narrow mobile viewport");
  console.log("PASS pcs-3.0-alpha2.html — mobile code/canvas tabs fit without horizontal overflow");

} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
