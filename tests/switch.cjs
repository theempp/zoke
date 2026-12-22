const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const fixture = await require("./fixture.cjs")();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 900 },
    });
    page.setDefaultTimeout(5000);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const seen = new Set(),
      pairs = new Set();
    let last,
      links = [];
    await page.goto(fixture.url);
    // Walk each directed edge once, reusing the same browser and cookie jar.
    for (const i of [0, 1, 2, 3, 0, 2, 1, 3, 2, 0, 3, 1, 0]) {
      const [name, password] = fixture.users[i];
      await page.getByLabel("Username").fill(name);
      await page.getByLabel("Password").fill(password);
      await click("Sign in");
      assert.equal(await page.locator("#identity").innerText(), name);
      if (last !== undefined) {
        pairs.add(last + "-" + i);
        for (const url of links)
          assert.equal((await page.request.get(url)).status(), 404);
      }
      links = await page
        .locator("main img,main a")
        .evaluateAll((nodes) => nodes.map((n) => n.src || n.href));
      assert.equal(links.length, 3);
      for (const url of links)
        assert.equal((await page.request.get(url)).status(), 200);
      assert.equal(
        await page.evaluate(() => localStorage.length + sessionStorage.length),
        0,
      );
      await click("Settings");
      const memory = page.getByLabel(/Remember a preference/),
        reminder = page.getByLabel(/Show Friday/);
      assert.equal(await memory.isChecked(), seen.has(i) && i % 2 === 1);
      assert.equal(await reminder.isChecked(), !seen.has(i) || i < 2);
      await memory.setChecked(i % 2 === 1);
      await reminder.setChecked(i < 2);
      await click("Save settings");
      await click("Chats");
      const marker = name + " only";
      assert.equal(
        await page.locator(".messages").innerText(),
        seen.has(i) ? marker : "",
      );
      if (!seen.has(i)) {
        await page.getByLabel("Message", { exact: true }).fill(marker);
        await click("Send message");
        seen.add(i);
      }
      await click("Settings");
      await click("Sign out");
      await page.getByLabel("Username").waitFor();
      assert.ok(!(await page.locator("body").innerText()).includes(marker));
      last = i;
    }
    assert.equal(pairs.size, 12);
    console.log(
      "12 browser switches, copied media links, messages and settings OK",
    );
  } finally {
    await browser.close();
    await fixture.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
