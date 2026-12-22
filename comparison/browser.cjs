const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const spec = require("./fixture.json");
module.exports = async function browserChecks(app, engine, guard) {
  const f = await require("../tests/fixture.cjs")(app);
  guard.allow(f.url);
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--disable-background-networking",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    ],
  });
  const errors = [];
  let attempts = 0;
  const evidence = { chrome: browser.version(), views: [], switches: 0 };
  try {
    for (const width of [1440, 390]) {
      const ctx = await browser.newContext({
        viewport: { width, height: 930 },
        serviceWorkers: "block",
      });
      await ctx.route("**/*", (route) => {
        if (route.request().url().startsWith(f.url)) return route.continue();
        attempts++;
        return route.abort();
      });
      ctx.on("page", (page) => {
        page.on("pageerror", (e) => errors.push(e.message));
        page.setDefaultTimeout(4000);
      });
      const p = await ctx.newPage();
      const button = (name, page = p) =>
        page.getByRole("button", { name, exact: true }).first();
      const click = async (name, page = p) => {
        await button(name, page).click();
        if (!["Sign in", "Sign out", "Reload saved work"].includes(name))
          await page.evaluate(() => pending);
      };
      const signin = async (i) => {
        const [name, password] = f.users[i];
        await p.getByLabel("Username").fill(name);
        await p.getByLabel("Password").fill(password);
        await click("Sign in");
        await p.locator("#identity").waitFor();
        assert.equal(await p.locator("#identity").innerText(), name);
      };
      const capture = async (key) => {
        assert(
          await p.evaluate(
            () =>
              document.body.scrollWidth <= innerWidth &&
              [
                ...document.querySelectorAll("dialog[open],button,select"),
              ].every(
                (el) => el.scrollWidth <= el.clientWidth + 2 || !el.clientWidth,
              ),
          ),
        );
        await p.screenshot({
          path: `private/comparison/${engine}-${width}-${key}.png`,
        });
      };
      const index = width === 1440 ? 0 : 1;
      await p.goto(f.url);
      await signin(index);
      await click("Chats");
      await click("Choose file");
      const scope = p.locator("select[name=duration]");
      assert.equal(await scope.inputValue(), "task");
      assert.deepEqual(await scope.locator("option").allTextContents(), [
        "This task only",
        "This project",
        "Remember for this agent",
      ]);
      for (let k = 0; k < 5; k++) {
        await p.keyboard.press("Tab");
        assert(
          await p.evaluate(() => !!document.activeElement.closest("dialog")),
        );
      }
      await p.keyboard.press("Escape");
      await p.waitForFunction(
        () => document.activeElement.innerText === "Choose file",
      );
      await click("Choose file");
      await scope.selectOption("remember");
      await capture("access");
      await click("Allow access");
      await click("Compare suppliers");
      await click("Inbox");
      await p.getByText(spec.blocker, { exact: true }).waitFor();
      await p.reload();
      await click("Open research");
      await click("Use revised sheet");
      await click("Resume research");
      await click("Home");
      await p.getByText(spec.recommendation, { exact: true }).waitFor();
      await click("Open research");
      await click("Team access");
      await p.locator("dialog").getByText("Remember for this agent").waitFor();
      await p.keyboard.press("Escape");
      await click("Autumn launch");
      assert.equal(await button("Choose file").count(), 0);
      await click("Compare suppliers");
      await click("Kite launch");
      await click("Collaborative");
      await p.locator("select[name=mode]").selectOption("leader");
      await p.locator("select[name=lead]").selectOption("2");
      await click("Save changes");
      await click("Simulate leader actions");
      await click("Inbox");
      await click("Contact a supplier · Pending");
      await click("Approve this action");
      await click("Chats");
      await click("Team leader · Otis");
      await p.locator("select[name=lead]").selectOption("3");
      await click("Save changes");
      await p.reload();
      await click("Chats");
      await button("Team leader · Lumi").waitFor();
      await p.locator(".messages").getByText(spec.recommendation).waitFor();
      await click("Contact a supplier · Approved");
      await click("Change to orders@northmill.example");
      await click("Contact a supplier · Pending");
      await p
        .locator("dialog")
        .getByText(spec.recipient, { exact: false })
        .first()
        .waitFor();
      await capture("decision");
      await click("Approve this action");
      const stale = await ctx.newPage();
      await stale.goto(f.url);
      await click("Inbox", stale);
      await click("Contact a supplier · Approved", stale);
      await click("Contact a supplier · Approved");
      await click("Dry run once");
      await click("Dry run once", stale);
      await stale.getByText("Another tab saved changes first.").waitFor();
      await click("Reload saved work", stale);
      await click("Inbox", stale);
      await button("Contact a supplier · Used", stale).waitFor();
      await stale.close();
      await click("Autumn launch");
      await click("Revoke file access");
      await click("Kite launch");
      await button("Choose file").waitFor();
      assert.doesNotMatch(
        await p.locator("body").innerText(),
        /10,?000|2,?000|payroll/,
      );
      evidence.views.push({
        width,
        height: 930,
        keyboard: true,
        automaticCarryover: true,
        staleTab: true,
        revoked: true,
      });
      if (index === 0) {
        for (const next of [1, 2, 3, 0, 2, 1, 3, 2, 0, 3, 1, 0]) {
          await click("Settings");
          await click("Sign out");
          await signin(next);
          assert.equal(
            await p.getByText(spec.recommendation, { exact: true }).count(),
            next === 0 ? 1 : 0,
          );
          evidence.switches++;
        }
      }
      await ctx.close();
    }
    assert.deepEqual(errors, []);
    assert.equal(attempts, 0);
    return { ...evidence, browserAttempts: attempts };
  } finally {
    await browser.close();
    await f.close();
  }
};
