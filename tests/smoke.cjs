const captures = process.argv.includes("--captures");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    p.on("requestfailed", (r) => {
      // Chrome may cancel the speculative desktop fallback on mobile.
      // The selected source and successful image decode are checked below.
      if (
        p.viewportSize().width === 390 &&
        r.url() === url + "workspace1440.png" &&
        r.failure()?.errorText === "net::ERR_ABORTED"
      )
        return;
      console.error("Failed resource", r.url(), r.failure());
      process.exitCode = 1;
    });
    p.on("request", (r) => {
      if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) {
        console.error("Unexpected network request");
        process.exitCode = 1;
      }
    });
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    const url =
      "file://" + require("path").resolve(__dirname, "../preview") + "/";
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const fill = (label, val) => p.getByLabel(label, { exact: true }).fill(val);
    for (const width of [1440, 390]) {
      await p.setViewportSize({ width, height: 930 });
      await p.goto(url + "app.html");
      await p.evaluate(() => localStorage.clear());
      await p.reload();
      if (captures)
        await p.screenshot({
          path: __dirname + "/../preview/workspace" + width + ".png",
        });
      for (const tab of ["Projects", "Agents", "Inbox", "Chats", "Home"]) {
        await click(tab);
        if (await p.evaluate(() => document.body.scrollWidth > innerWidth))
          throw Error(tab);
      }
      await click("Compare quotes");
      await fill("North Mill shipping ($)", "25");
      await click("Calculate totals");
      await p
        .getByRole("dialog")
        .getByText(/North Mill has the lowest delivered cost at .425/)
        .waitFor();
      await click("Approve version 1");
      await click("View decision");
      await click("Revise draft");
      await fill("Revision note", "test");
      await click("Save revision");
      await click("Compare quotes");
      await p.getByRole("button", { name: "Approve version 2" }).waitFor();
      await p.keyboard.press("Escape");
      await click("Add agent");
      await click("Plan a product launch");
      await click("Create agent");
      await click("New group chat");
      await fill("Group name", "Kite production");
      await p.getByLabel("Mira").check();
      await p.getByLabel("Otis").check();
      await fill(
        "How should they work together?",
        "Prepare the first sample order.",
      );
      await click("Start chat");
      await fill("Message", "Please check the sample order.");
      await click("Send message");
      await click("Collaborative");
      const mode = p.locator('select[name="mode"]');
      await mode.selectOption("leader");
      await p.locator('select[name="lead"]').selectOption("2");
      await click("Save changes");
      await click("Save team");
      await p.reload();
      await click("Chats");
      await click("Kite production");
      await p.getByText("Please check the sample order.").waitFor();
      await click("Simulate leader actions");
      await p.getByText(/Assigned the first draft to Mira/).waitFor();
      await p.getByText(/Scheduled a team review/).waitFor();
      await p.getByText(/Asked Mira to revise/).waitFor();
      await click("Spend $20 · Pending");
      await p.keyboard.press("Escape");
      await click("Inbox");
      await click("Spend $20 · Pending");
      await click("Decline");
      await click("Publish a post · Pending");
      await click("Approve this action");
      await p.reload();
      await click("Inbox");
      await click("Spend $20 · Declined");
      if (await p.getByText("Approve this action").count())
        throw Error("repeat approval");
      await p.keyboard.press("Escape");
      await click("Publish a post · Approved");
      await p.keyboard.press("Escape");
      await click("Chats");
      await click("Kite production");
      const snapshot = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("zoke.sample.v1")));
      const before = await snapshot();
      await click("Team leader · Otis");
      await p.locator('select[name="lead"]').selectOption("1");
      await click("Save changes");
      await p.reload();
      await click("Chats");
      await click("Kite production");
      const after = await snapshot();
      assert.deepEqual(after.groups[1], { ...before.groups[1], lead: 1 });
      assert.deepEqual(after.groups[0], before.groups[0]);
      assert.deepEqual(after.messages.g1.slice(0, -1), before.messages.g1);
      await p
        .getByText(
          "Mira now coordinates this team. Otis remains a team member.",
        )
        .waitFor();
      await p.getByText("Coordinated by Mira · 1 pending").waitFor();
      await p.getByText("First draft · Mira").waitFor();
      await p.getByText("Revision requested", { exact: true }).waitFor();
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth > innerWidth),
        false,
      );
      if (captures)
        await p.screenshot({
          path: __dirname + "/handoff" + width + ".png",
          fullPage: true,
        });
      await click("Contact a supplier · Pending");
      await click("Decline");
      await click("Chats");
      await click("Kite production");
      await click("Team leader · Mira");
      await mode.selectOption("chief");
      await click("Save changes");
      await click("Chief");
      await mode.selectOption("collaborative");
      await click("Save changes");
      await p.getByText("Please check the sample order.").waitFor();
      const joint = (await snapshot()).groups[1];
      assert.deepEqual(joint.ids, [1, 2, 0]);
      assert.equal(joint.lead, null);
      assert.deepEqual(
        joint.requests.map((r) => r.status),
        ["Declined", "Approved", "Declined"],
      );
      await click("Reuse team");
      if ((await mode.inputValue()) !== "collaborative") throw Error("default");
      if ((await p.locator("dialog input:checked").count()) !== 3)
        throw Error("reuse");
      await p.keyboard.press("Escape");
      await click("Settings");
      await p.keyboard.press("Escape");
      if (
        !(await p
          .getByRole("button", { name: "Settings" })
          .evaluate((e) => e === document.activeElement))
      )
        throw Error("focus");
      await click("Projects");
      await click("New project");
      await fill("Project name", "Project A");
      await p.getByLabel("Chief", { exact: true }).check();
      await fill("How should they work together?", "sample");
      await mode.selectOption("chief");
      await click("Start chat");
      await click("Chief");
      await p.keyboard.press("Escape");
      await click("Projects");
      await p.getByText("Project A").waitFor();
      await p.goto(url + "index.html");
      const selectedImage = await p
        .locator("picture img")
        .evaluate(async (img) => {
          await img.decode();
          return img.currentSrc;
        });
      assert.ok(selectedImage.endsWith("workspace" + width + ".png"));
      if (captures)
        await p.screenshot({
          path: __dirname + "/landing" + width + ".png",
          fullPage: true,
        });
      if (
        await p.evaluate(
          () =>
            document.body.scrollWidth > innerWidth ||
            [...document.images].some((i) => !i.naturalWidth),
        )
      )
        throw Error("landing");
      await p.getByText("Downloads").click();
      await p.getByText("Try the sample workspace").last().click();
      await p.getByText("Local sample").waitFor();
      await click("Continue");
      await p.getByRole("heading", { name: "Home" }).waitFor();
      console.log(width, "OK");
    }
  } finally {
    await browser.close();
  }
})();
