require("node:fs").mkdirSync("private/home-study", { recursive: true });
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const f = await require("./fixture.cjs")(),
    b = await chromium.launch({ channel: "chrome" });
  try {
    for (const [i, width] of [1440, 390, 320, 860].entries()) {
      const p = await b.newPage({ viewport: { width, height: 930 } });
      p.setDefaultTimeout(3500);
      const click = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
      await p.goto(f.url);
      await p.getByLabel("Username").fill(f.users[i][0]);
      await p.getByLabel("Password").fill(f.users[i][1]);
      await click("Sign in");
      await p.locator(".banner").evaluate((img) => img.decode());
      await p.screenshot({ path: "private/home-study/" + width + ".png" });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      await click("Needs you 1");
      assert.equal(await p.getByText("First drop schedule").count(), 0);
      await click("Compare quotes");
      await p.getByLabel(/North Mill shipping/).fill("25");
      await click("Calculate totals");
      await click("Approve version 1");
      await p.getByText("You’re caught up").waitFor();
      await click("Show all updates");
      await click("View decision");
      await p.keyboard.press("Escape");
      await click("Thread");
      await p.getByLabel("Message", { exact: true }).waitFor();
      await click("Kite launch");
      await click("Collaborative");
      await p.locator("select[name=mode]").selectOption("leader");
      await p.locator("select[name=lead]").selectOption("2");
      await click("Save changes");
      await click("Simulate leader actions");
      await click("Home");
      await click("Needs you 3");
      await click("Publish a post · Pending");
      await click("Decline");
      await p.getByRole("button", { name: "Needs you 2" }).waitFor();
      assert.equal(await p.getByText("Publish a post · Declined").count(), 0);
      await click("Contact a supplier · Pending");
      await p
        .getByText("samples@northmill.example", { exact: false })
        .first()
        .waitFor();
      await p.keyboard.press("Escape");
      await p.close();
      console.log(width, "pass");
    }
  } finally {
    await b.close();
    await f.close();
  }
})();
