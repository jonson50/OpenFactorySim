import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { once } from "node:events";

const server = createServer(async (req, res) => {
  const file = req.url === "/" ? "index.html" : req.url?.slice(1);
  if (!file || !/^[\w-]+\.(js|html|css)$/.test(file)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const contents = await readFile("dist/web/browser/" + file);
    res.setHeader(
      "content-type",
      file.endsWith(".js")
        ? "text/javascript"
        : file.endsWith(".css")
          ? "text/css"
          : "text/html",
    );
    res.end(contents);
  } catch {
    res.writeHead(404).end();
  }
});
test.beforeAll(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
});
test.afterAll(() => {
  server.close();
});
test.beforeEach(async ({ page }) => {
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No local server");
  await page.goto("http://127.0.0.1:" + address.port);
});
test("worker steps, pauses, resumes and resets the sample", async ({
  page,
}) => {
  const worker = page.waitForEvent("worker");
  await page.getByText("Step", { exact: false }).first().click();
  await worker;
  await expect(page.locator(".metrics strong").first()).toHaveText("1");
  await page.getByText("Resume").click();
  await page.getByRole("button", { name: /Pause/ }).click();
  await expect(page.locator(".clock")).toContainText("Paused");
  await page.getByLabel("Speed").selectOption({ label: "10×" });
  await page.getByText("Resume").click();
  await expect(page.locator(".clock")).toContainText("Complete");
  await expect(page.locator(".metrics strong")).toHaveText([
    "1,061",
    "960",
    "101",
    /2,566\.55\s*s/,
  ]);
  await expect(page.getByText(/100% utilized/)).toBeVisible();
  await page.screenshot({ path: "test-results/preview.png", fullPage: true });
  await page.getByText("Reset").click();
  await expect(page.locator(".clock")).toContainText("Ready");
});
test("edit and reopen a local line, exchange model JSON", async ({ page }) => {
  const menu = page.getByRole("button", { name: /Projects/ });
  await menu.click();
  await page.getByText("New project").click();
  await page.getByLabel("Project name").fill("Direct line");
  await page.getByLabel("Add source").click();
  await page.getByRole("button", { name: /Run/ }).click();
  await expect(page.getByRole("alert")).toContainText("unconnected");
  await page.getByLabel("Add sink").click();
  await page.locator(".station").first().click();
  await page.getByLabel("Connect output").selectOption("sink");
  await page.getByLabel("Duration").fill("60");
  await page.getByText("Save project").click();
  await expect(page.getByText("Saved locally")).toBeVisible();
  await page.reload();
  await menu.click();
  await page.getByText("Direct line").click();
  await expect(page.locator(".station")).toHaveCount(2);
  await menu.click();
  const file = page.waitForEvent("download");
  await page.getByText("Export JSON").click();
  await menu.click();
  await page.getByText("New project").click();
  await expect(page.locator(".station")).toHaveCount(0);
  await page
    .locator("input[type=file]")
    .setInputFiles(await (await file).path());
  await expect(page.locator(".station")).toHaveCount(2);
  await page.getByRole("button", { name: /Run/ }).click();
  await expect(page.locator(".metrics strong").nth(1)).toHaveText("4");
});

test("dragging a station persists its position and invalid import keeps the project", async ({
  page,
}) => {
  const station = page.locator(".station").first();
  const box = (await station.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 90, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(async () => (await station.boundingBox())!.y)
    .toBeGreaterThan(box.y + 30);
  await page.getByText("Save project").click();
  await expect(page.getByText("Saved locally")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /Projects/ }).click();
  await page.getByRole("menuitem", { name: "Basic production line" }).click();
  await expect
    .poll(async () => (await station.boundingBox())!.y)
    .toBeGreaterThan(box.y + 30);
  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("alert")).toContainText(
    "Invalid production model",
  );
  await expect(page.locator(".station")).toHaveCount(4);
});

test("3D selection, worker projection, local transforms and floor placement", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const open = page.getByRole("button", { name: "3D scene" });
  await open.click();
  const canvas = page.getByLabel("Factory floor");
  const tags = page.locator(".tag");
  await expect(tags.first()).toHaveCSS("position", "absolute");
  await expect
    .poll(() => tags.first().evaluate((el) => el.style.transform))
    .toContain("translate");
  await page.screenshot({ path: "test-results/floor.png" });
  await canvas.click({ position: { x: 345, y: 145 } });
  await expect(page.getByText("Arrival interval")).toBeVisible();
  await page.getByText("Step", { exact: false }).first().click();
  await expect(tags.first()).toHaveText("source · 1 in");
  await page.getByRole("button", { name: "Move", exact: true }).click();
  await canvas.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  // In the default camera at 1280 × 720, drag the red X handle of the source.
  await page.mouse.move(627, 407);
  await page.mouse.down();
  await page.mouse.move(597, 402, { steps: 10 });
  await page.mouse.up();
  const x = page.getByLabel("x", { exact: true });
  await expect(x).toHaveValue(/^-/);
  const moved = await x.inputValue();
  for (const mode of ["Rotate", "Scale"]) {
    await page.getByRole("button", { name: mode, exact: true }).click();
  }
  const yaw = page.getByLabel("yaw", { exact: true });
  await yaw.fill("45");
  await yaw.press("Tab");
  await expect(page.locator(".clock")).toContainText("Paused");
  await page.getByText("Save project").click();
  await expect(page.getByText("Saved locally")).toBeVisible();
  await page.getByText("Diagram", { exact: true }).click();
  await expect(page.locator(".station.chosen")).toContainText("source");
  await page.reload();
  await page.getByRole("button", { name: /Projects/ }).click();
  await page.getByRole("menuitem", { name: "Basic production line" }).click();
  await open.click();
  await expect(yaw).toHaveValue("45");
  await expect(x).toHaveValue(moved);
  await page.getByLabel("Place on floor").selectOption("queue");
  await expect(
    page.getByText("Click the floor", { exact: false }),
  ).toBeVisible();
  await canvas.click({ position: { x: 140, y: 100 } });
  await expect(tags).toHaveCount(5);
  await page.getByText("Delete", { exact: true }).click();
  await expect(tags).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("output options follow occupied ports and wiring edits reset the run", async ({
  page,
}) => {
  const output = page.getByLabel("Connect output");
  await page.getByText("Step", { exact: false }).first().click();
  await expect(page.locator(".clock")).toContainText("Paused");
  await expect(output.locator('option[value="sink"]')).toBeEnabled();
  await expect(output.locator('option[value="queue"]')).toBeDisabled();
  await output.selectOption("");
  await expect(page.locator(".clock")).toContainText("Ready");
  await page.locator(".station").first().click();
  await expect(output.locator('option[value="sink"]')).toBeEnabled();
  await expect(output.locator('option[value="processor"]')).toBeDisabled();
});
