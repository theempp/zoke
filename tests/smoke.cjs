const captures = process.argv.includes("--captures");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const fixture = await require("./fixture.cjs")();
  const { url, users } = fixture;
  try {
    const context = await browser.newContext();
    const p = await context.newPage();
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
      console.error("Failed resource", r.method(), r.url(), r.failure());
      process.exitCode = 1;
    });
    p.on("request", (r) => {
      if (!r.url().startsWith(url) && !r.url().startsWith("data:")) {
        console.error("Unexpected network request");
        process.exitCode = 1;
      }
    });
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });

    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    async function confirmLeader(from, to) {
      await click("Save changes");
      const dialog = p.getByRole("dialog");
      await dialog.getByText("Change team leader?", { exact: true }).waitFor();
      assert.deepEqual(await dialog.locator("form b").allTextContents(), [from, to]);
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth));
      await click("Confirm change");
      await p.evaluate(() => pending);
      assert.equal(await p.getByRole("alert").count(), 0);
    }
    const fill = (label, val) => p.getByLabel(label, { exact: true }).fill(val);
    for (const [i, [name, password]] of users.entries()) {
      const width = i % 2 ? 390 : 1440;
      await p.setViewportSize({ width, height: 930 });
      await p.goto(url + "app.html");

      await fill("Username", name);
      await fill("Password", password);
      await click("Sign in");
      await p.locator("#identity").waitFor();
      assert.equal(await p.locator("#identity").innerText(), name);
      await p.locator(".banner").evaluate((img) => img.decode());
      require("node:fs").mkdirSync("private", { recursive: true });
      await p.screenshot({ path: "private/v04-home" + width + ".png" });
      await p.getByText("Quote sheet", { exact: true }).click();
      await p.locator("#sheet").getByText(new RegExp(name)).waitFor();
      await p.keyboard.press("Escape");
      await p.getByText("Sample audio", { exact: true }).click();
      await p.waitForFunction(
        () => document.querySelector("audio")?.duration === 1,
      );
      await p.keyboard.press("Escape");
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
      await confirmLeader("No leader (collaborative)", "Otis");
      await click("Save team");
      await p.evaluate(() => pending);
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
      const board = await context.newPage();
      board.setDefaultTimeout(8000);
      await board.goto(url + "app.html");
      const boardButton = name => board.getByRole("button", { name, exact: true });
      await boardButton("Projects").click();
      await boardButton("Board").click();
      await boardButton("Spend $20 · Pending").click();
      await click("Spend $20 · Pending");
      await click("Decline");
      await boardButton("Spend $20 · Declined").waitFor();
      assert.equal(await board.getByRole("dialog").count(), 0);
      await click("Publish a post · Pending");
      await click("Approve this action");
      await p.evaluate(() => pending);
      await p.reload();
      await click("Inbox");
      await click("Spend $20 · Declined");
      if (await p.getByText("Approve this action").count())
        throw Error("repeat approval");
      await p.keyboard.press("Escape");
      await boardButton("Publish a post · Approved").waitFor();
      await click("Publish a post · Approved");
      await p.keyboard.press("Escape");
      await click("Chats");
      await click("Kite production");
      const snapshot = () =>
        p.evaluate(async () => {
          await pending;
          return (await request(account.base + "/state")).state;
        });
      const before = await snapshot();
      await click("Team leader · Otis");
      await p.locator('select[name="lead"]').selectOption("1");
      await click("Save changes");
      await click("Cancel");
      await p.waitForFunction(() => !document.querySelector("dialog").open);
      await p.getByRole("button", { name: "Team leader · Otis" }).waitFor();
      assert.deepEqual(await snapshot(), before);
      await click("Team leader · Otis");
      await p.locator('select[name="lead"]').selectOption("1");
      await confirmLeader("Otis", "Mira");
      await p.evaluate(() => pending);
      await p.reload();
      await click("Chats");
      await click("Kite production");
      const after = await snapshot();
      const { delegate, ...previous } = before.groups[1];
      assert.equal(delegate, 1);
      assert.equal(previous.requests[1].status, "Approved");
      previous.requests[1].status = "Stale";
      assert.deepEqual(after.groups[1], { ...previous, lead: 1 });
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
      await boardButton("Publish a post · Stale").waitFor();
      // A separate browser profile cannot receive the other tabs' broadcasts.
      const remote = await browser.newContext({
        viewport: { width: width === 390 ? 1440 : 390, height: 930 },
        serviceWorkers: "block",
      });
      await remote.route("**/*", route =>
        route.request().url().startsWith(url) ? route.continue() : route.abort());
      const peer = await remote.newPage();
      peer.setDefaultTimeout(8000);
      const peerButton = name => peer.getByRole("button", { name, exact: true });
      await peer.goto(url + "app.html");
      await peer.getByLabel("Username", { exact: true }).fill(name);
      await peer.getByLabel("Password", { exact: true }).fill(password);
      await peerButton("Sign in").click();
      await peerButton("Inbox").click();
      await peerButton("Contact a supplier · Pending").click();
      await peerButton("Approve for Mira").waitFor();
      async function resumePeer(status) {
        const checked = peer.waitForResponse(url + "api/session");
        await peer.evaluate(() => window.dispatchEvent(new Event("focus")));
        assert.ok((await checked).ok());
        await peerButton("Contact a supplier · " + status).waitFor();
        assert.equal(await peer.getByRole("dialog").count(), 0);
      }
      await click("Inbox");
      await click("Contact a supplier · Pending");
      await p.getByRole("button", { name: "Approve for Mira" }).waitFor();
      await boardButton("Contact a supplier · Pending").click();
      await boardButton("Approve for Mira").click();
      await p.getByRole("button", { name: "Contact a supplier · Approved" }).waitFor();
      assert.equal(await p.getByRole("dialog").count(), 0);
      const decided = (await snapshot()).groups[1].requests[2];
      assert.equal(decided.id, after.groups[1].requests[2].id);
      assert.equal(decided.approvedActorId, after.agentIds[1]);
      await resumePeer("Approved");
      assert.deepEqual(await peer.evaluate(() => s.groups[1].requests[2]), decided);
      await p.reload();
      await click("Inbox");
      await click("Contact a supplier · Approved");
      assert.equal(await p.getByRole("button", { name: /^Approve / }).count(), 0);
      await p.keyboard.press("Escape");
      await click("Chats");
      await click("Kite production");
      await click("Team leader · Mira");
      await mode.selectOption("chief");
      await confirmLeader("Mira", "Chief");
      await boardButton("Contact a supplier · Stale").waitFor();
      await resumePeer("Stale");
      await remote.close();
      await board.close();
      await click("Chief");
      await mode.selectOption("collaborative");
      await confirmLeader("Chief", "No leader (collaborative)");
      await p.getByText("Please check the sample order.").waitFor();
      const joint = (await snapshot()).groups[1];
      assert.deepEqual(joint.ids, [1, 2, 0]);
      assert.equal(joint.lead, null);
      assert.deepEqual(
        joint.requests.map((r) => r.status),
        ["Declined", "Stale", "Stale"],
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
      await p.evaluate(() => pending);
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
      await p.locator("#identity").waitFor();
      await click("Continue");
      await p.getByRole("heading", { name: "Home" }).waitFor();
      await click("Projects");
      await click("Search workspace");
      await fill("Projects, agents, messages and notes", "sample order.");
      await click("Search");
      await p
        .locator("#results")
        .getByText("Please check the sample order.")
        .waitFor();
      await p.keyboard.press("Escape");
      await click("Chats");
      await click("Kite production");
      await click("Collaborative");
      await mode.selectOption("chief");
      await confirmLeader("No leader (collaborative)", "Chief");
      await click("Request fresh decisions");
      await click("Inbox");
      await click("Publish a post · Pending");
      await click("Approve this action");
      await click("Publish a post · Approved");
      await click("Dry run once");
      await click("Publish a post · Used");
      assert.equal(await p.getByText("Dry run once").count(), 0);
      await p.keyboard.press("Escape");
      await click("Chats");
      await click("Kite launch");
      await click("Team access");
      await p.getByText("No quote access").first().waitFor();
      await p.keyboard.press("Escape");
      await p
        .getByRole("button", { name: "Mira Researcher", exact: true })
        .first()
        .click();
      await p.getByLabel("Include Kite supplier quotes").check();
      await click("Save profile");
      await click("Team access");
      await p.getByText("Can read Kite quotes").waitFor();
      await p.keyboard.press("Escape");
      await click("Collaborative");
      await mode.selectOption("chief");
      await confirmLeader("No leader (collaborative)", "Chief");
      await click("Simulate leader actions");
      await click("Spend $20 · Pending");
      await click("Approve this action");
      await click("Spend $20 · Approved");
      await p.screenshot({ path: "private/v04-review" + width + ".png" });
      await click("Revoke approval");
      await click("Spend $20 · Revoked");
      assert.equal(await p.getByText("Dry run once").count(), 0);
      await p.keyboard.press("Escape");
      await click("Home");
      const other = await p.context().newPage();
      await other.goto(url);
      await other.locator("#identity").waitFor();
      await click("Chats");
      await fill("Message", "Saved in first tab");
      await click("Send message");
      await p.evaluate(() => pending);
      await other.getByRole("button", { name: "Dismiss", exact: true }).click();
      await other.getByText("Another tab saved changes first.").waitFor();
      await other.getByText("Reload saved work").click();
      await other.getByText("Launch check-in").waitFor();
      await other.getByRole("button", { name: "Chats", exact: true }).click();
      await other.getByText("Saved in first tab").waitFor();
      await click("Settings");
      await click("Sign out");
      await p.getByLabel("Username").waitFor();
      await other.getByLabel("Username").waitFor();
      await other.close();
      console.log(name, width, "OK");
    }
    await fill("Username", users[3][0]);
    await fill("Password", users[3][1]);
    await click("Sign in");
    await p.getByRole("button", { name: "Nova Planner", exact: true }).waitFor();

    async function createProject(name, job, kind) {
      await click("Projects");
      await click("New project");
      await fill("Project name", name);
      await p.getByRole("checkbox", { name: "Nova", exact: true }).check();
      await fill("How should they work together?", job);
      await click("Start chat");
      await click("Assign project work");
      await p.getByLabel("Supported task").selectOption(kind);
      await click("Save assignment");
      await p.getByText(job, { exact: false }).first().waitFor();
    }
    await createProject("Shirt order", "Compare fictional suppliers", "supplier");
    await click("Grant quote access for this task");
    await click("Enter shipping");
    await fill("Shipping (USD)", "25");
    await click("Save shipping");
    await p.getByText(/lowest delivered cost at .*425/).waitFor();
    await click("Edit shipping");
    await fill("Shipping (USD)", "40");
    await click("Save shipping");
    await click("Contact Ridge · Pending");
    await p.getByRole("dialog").getByText(/\$437\.00 delivered for 50 shirts/).waitFor();
    await click("Approve this action");
    await click("Contact Ridge · Approved");
    await click("Dry run once");
    await click("Contact Ridge · Used");
    await p.keyboard.press("Escape");
    await click("Prepare another draft");
    await click("Contact Ridge · Pending");
    await click("Decline");
    await click("Contact Ridge · Declined");
    assert.equal(await p.getByText("Dry run once").count(), 0);
    await p.keyboard.press("Escape");

    await createProject("Photography", "Practice framing and light", "photography");
    await click("Check project access");
    await p.getByRole("dialog").getByText("No quote access").waitFor();
    await p.keyboard.press("Escape");
    await click("Schedule three sessions");
    await fill("Framing", "2027-01-01");
    await fill("Light", "2027-01-02");
    await fill("Motion", "2027-01-03");
    await click("Save practice plan");
    await p.getByRole("listitem").filter({ hasText: "Light" }).getByRole("button", { name: "Reschedule" }).click();
    await fill("New date", "2027-01-04");
    await click("Save date");
    await click("Mark complete");
    await p.getByText("1 of 3 completed").waitFor();
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.reload();
    await click("Chats");
    await click("Photography");
    await p.getByText("1 of 3 completed").waitFor();
    await p.getByText("2027-01-04 · Scheduled").waitFor();
    await click("Shirt order");
    await p.getByText(/lowest delivered cost at .*437/).waitFor();
    await click("Check project access");
    await p.getByRole("dialog").getByText("Can read Kite quotes").waitFor();
    await p.keyboard.press("Escape");
    console.log("V1 browser walkthrough OK");
  } finally {
    await browser.close();
    await fixture.close();
  }
})();
