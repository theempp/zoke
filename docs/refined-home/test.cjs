const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const url = require("url").pathToFileURL(
  require("path").resolve("index.html"),
).href;
async function verify(browser, name, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 200));
  });
  await page.route(/^https?:/, (r) => {
    errors.push("network");
    r.abort();
  });
  page.setDefaultTimeout(2600);
  const b = (name, root = page) =>
    root.getByRole("button", { name, exact: true });
  const click = (name, root) => b(name, root).click();
  const fit = async (label) =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " " + width + " overflow " + label,
    );
  const nav = async (dest) => {
    const scope = page.getByRole("navigation", { name: "Pages" });
    if (!(await b(dest, scope).isVisible())) await click("All pages");
    await click(dest, page.getByRole("navigation", { name: "Pages" }));
    await fit(dest);
  };
  const select = async (label) => {
    const row = page
      .locator(".directory,.fold")
      .filter({ hasText: label })
      .first();
    await row.click();
  };
  const widget = page.locator(".widget");
  const trigger = page.locator(".compact");
  const prompt = page.getByLabel("Your prompt");
  try {
    await page.goto(url);
    await prompt.waitFor();
    assert(await page.locator(".refinedPanel").isVisible());
    assert(await page.locator(".reviewPeek").isVisible());
    await fit("opening");
    const root = page.getByLabel("Root folder", { exact: true });
    await prompt.fill("Saved for Wild North");
    await root.selectOption("night");
    assert.equal(await prompt.inputValue(), "");
    await root.selectOption("wild");
    assert.equal(await prompt.inputValue(), "Saved for Wild North");
    await prompt.fill("");
    const layout = await page.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect();
      const banner = rect(".rootBanner"),
        box = rect(".quickcard"),
        model = rect(".modelPick"),
        send = rect(".send");
      return (
        Math.abs(banner.width - box.width) < 3 &&
        banner.bottom <= rect(".conversation").top &&
        model.right + 3 <= send.left &&
        model.bottom <= box.bottom
      );
    });
    assert(layout, "Check banner and model selector spacing");
    await click("Minimize");
    await trigger.hover();
    await widget.getByRole("tab", { name: "Activity" }).waitFor();
    await click("Pause", widget);
    await click("Resume", widget);
    await widget.getByRole("tab", { name: "Chat" }).click();
    await page.getByLabel("Notch draft").fill("Notch test");
    await click("Start run", widget);
    await widget.getByText("Notch test", { exact: true }).first().waitFor();
    await page.mouse.move(3, 640);
    await page.locator(".extension").waitFor({ state: "hidden" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await widget.getByRole("tab", { name: "Reviews" }).click();
    await page.keyboard.press("Escape");
    await page.locator(".extension").waitFor({ state: "hidden" });
    await click("Quit Zoke");
    assert.equal(await widget.count(), 0);
    await click("Relaunch Zoke");
    await trigger.waitFor();
    await page.keyboard.press("Control+k");
    await page.locator('textarea[aria-label="Your prompt"]:focus').waitFor();
    await prompt.fill("@rid");
    await prompt.press("Enter");
    assert(await b("Remove Ridge.jpg").isVisible());
    await prompt.fill("/co");
    await prompt.press("Enter");
    assert(
      await b("Choose tool")
        .innerText()
        .then((v) => v.includes("Code")),
    );
    await prompt.fill("First");
    await prompt.press("Shift+Enter");
    assert.equal(await prompt.inputValue(), "First\n");
    await click("Auto", page.locator(".composebar"));
    const dialog = page.getByRole("dialog");
    await click("Sonnet", dialog.locator(".wheel-list"));
    await click("Apply model", dialog);
    assert(await b("Sonnet").isVisible());
    const create = async (kind, value, inputs = []) => {
      const single = kind.slice(0, -1).toLowerCase();
      await nav(
        { Teams: "Manage teams", Projects: "Project folders" }[kind] || kind,
      );
      await click("New " + single);
      await page.getByLabel("Name", { exact: true }).fill(value);
      await page
        .getByLabel(kind === "Agents" ? "Role" : "Description", { exact: true })
        .fill("Private demo");
      if (kind === "Teams") assert(await b("Save team").isDisabled());
      if (kind === "Agents") {
        for (const n of [
          "Dragon",
          "Bunny",
          "Fox",
          "Crocodile",
          "Mammoth",
          "Triceratops",
          "Rook",
          "Clover",
        ]) {
          await click(n);
          assert.equal(await page.locator(".caption").innerText(), n);
        }
        await page.keyboard.press("ArrowRight");
        assert.equal(await page.locator(".caption").innerText(), "Dragon");
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("Escape");
        await page.locator('button[aria-label="Clover"]:focus').waitFor();
      }
      for (const field of inputs)
        await page.getByLabel(field, { exact: true }).check();
      await fit("create " + kind);
      await click("Save " + single);
      await page
        .locator("main")
        .getByText(value, { exact: true })
        .first()
        .waitFor();
    };
    await create("Skills", "Proofread");
    await create("Resources", "New memo");
    await create("Agents", "Rin", ["New memo", "Proofread"]);
    await click("Edit agent");
    assert(await page.getByLabel("New memo", { exact: true }).isChecked());
    assert.equal(await b("Clover").getAttribute("aria-pressed"), "true");
    await page.getByRole("textbox", { name: "Role" }).fill("Copy editor");
    await click("Save agent");
    await create("Teams", "Proof team", ["Rin"]);
    await create("Projects", "Launch", ["Proof team"]);
    await click("Chat in project");
    assert.equal(
      await page
        .locator(".rootBanner select")
        .inputValue()
        .then((x) => x.startsWith("item")),
      true,
    );
    await prompt.fill("Review proposal");
    await prompt.press("Enter");
    await page.locator(".runlink").last().click();
    await page.getByText("Assigned to", { exact: true }).waitFor();
    const record = await page.locator(".context").innerText();
    for (const field of ["Rin", "Proofread", "New memo", "Sonnet"])
      assert(record.includes(field), record);
    await click("Tool calls");
    await page
      .locator(".activity")
      .getByText("Read project context", { exact: true })
      .waitFor();
    await click("Trace");
    await page.locator(".trace").waitFor();
    await fit("Trace");
    await click("Run sample check");
    await click("Approve draft");
    await click("Undo approval");
    await nav("Runs");
    await nav("Run reviews");
    await page
      .locator(".task")
      .filter({ hasText: "Compare the cover crops" })
      .first()
      .click();
    await click("Compare crops");
    assert.equal(await page.locator(".proof figure").count(), 2);
    await nav("Home");
    const first = page.frameLocator("iframe");
    const inPage = (s) => first.locator(s).first();
    const tap = (s) => inPage(s).click();
    await root.selectOption("wild");
    await prompt.fill("First version check");
    await prompt.press("Enter");
    await page
      .locator(".dn-bottom")
      .filter({ hasText: "First version check" })
      .waitFor();
    await page.locator(".toggleUpdates").click();
    await click("Running", page.locator(".updates"));
    assert(
      await page
        .locator(".updates")
        .getByText("First version check", { exact: true })
        .isVisible(),
    );
    await page.locator(".updates .update").first().click();
    await page.locator(".evidence").waitFor();
    await nav("Home");
    assert.equal(
      await page
        .getByRole("navigation", { name: "Pages" })
        .getByText("Quick", { exact: true })
        .count(),
      0,
    );
    await nav("Projects");
    await tap(".rowP .idP");
    await tap(".tab1");
    await first
      .getByText("First version check", { exact: true })
      .first()
      .waitFor();
    await first.getByText("Notch test", { exact: true }).first().waitFor();
    await first.getByText("Use project files in Home").click();
    await prompt.waitFor();
    assert(await b("Remove Ridge.jpg").isVisible());
    await nav("Reviews");
    await tap(".boxR1");
    await tap(".batchR");
    await tap(".batchYes");
    await inPage(".rowR1 .yes").waitFor();
    await nav("Team");
    await inPage(".teamT").waitFor();
    assert((await inPage("main").innerText()).includes("Rin"));
    await tap(".modeT");
    await tap(".leadT1");
    await tap(".reviewLeadT");
    await tap(".saveLeadT");
    await nav("Schedule");
    await inPage(".scheduleS").waitFor();
    await tap(".labelX1");
    await nav("Reviews");
    await inPage(".rowR1 .yes").waitFor();
    await nav("Home");
    assert(await b("Sonnet").isVisible());
    await nav("Settings");
    await page.locator(".gauge button").nth(1).click();
    await page.locator(".gauge button").nth(2).click();
    const toggle = page.getByLabel("Show while Zoke is running");
    await toggle.uncheck();
    assert.equal(await widget.count(), 0);
    await toggle.check();
    await nav("Home");
    if (width === 1440) {
      await nav("Settings");
      if (await b("Pop out notch").count()) {
        const opened = page.context().waitForEvent("page", { timeout: 4000 });
        await click("Pop out notch");
        const float = await opened;
        await float.locator(".compact").hover({ timeout: 3000 });
        await float.getByRole("tab", { name: "Chat" }).click({ timeout: 3000 });
        await float.getByLabel("Notch draft").fill("Detached test");
        await float.getByRole("button", { name: "Start run" }).click();
        await float
          .getByText("Detached test", { exact: true })
          .first()
          .waitFor({ timeout: 3000 });
        await float.close();
        await trigger.waitFor();
        console.log("PASS separate Chrome pop-out");
      }
    }
    assert.deepEqual(errors, []);
    console.log("PASS", name, width);
  } catch (e) {
    console.log("FAIL", name, width, errors, e.message.slice(0, 450));
    await page.screenshot({ path: "failure-" + name + "-" + width + ".jpg" });
    throw e;
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of process.argv.slice(2).map(Number)) {
      await verify(browser, "refined", width);
    }
  } finally {
    await browser.close();
  }
})();
