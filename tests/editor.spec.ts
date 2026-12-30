import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

import {
    choose,
    clickStage,
    cornerPixel,
    dismissRuffleWarning,
    download,
    engineAddress,
    jpegSize,
    pngSize,
    SPOT,
    spyEngine,
    waitForParts,
} from "./stage";

const FIXTURE = fileURLToPath(new URL("fixtures/avatar.kao", import.meta.url));
const LOGO = fileURLToPath(new URL("fixtures/logo.kao", import.meta.url));

test("creates an avatar, exports a 1440px PNG and resumes editing", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (r) => requests.push(r.url()));
    await spyEngine(page);
    const started = page.waitForResponse((r) => r.url().endsWith("library/colors.xml"));
    await page.goto("/");
    await started;
    expect(await engineAddress(page)).toContain("engine.swf?vF=2&vL=en");
    await page.waitForTimeout(3000);

    // The first click only activates the player
    await clickStage(page, SPOT.blank);
    await clickStage(page, SPOT.right);
    await waitForParts(page, "f");

    await clickStage(page, SPOT.save);
    await page.waitForTimeout(3000);
    await clickStage(page, SPOT.nameField);
    await page.keyboard.type("E2E Avatar", { delay: 50 });
    await clickStage(page, SPOT.nameSubmit);

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "E2E Avatar" })).toBeVisible();

    await expect(dialog.getByRole("link", { name: "Download image" })).toBeFocused();

    const image = await download(page, dialog.getByRole("link", { name: "Download image" }));
    expect(image.name).toBe("e2e-avatar-1440px.png");
    expect(pngSize(image.data)).toEqual({ width: 1440, height: 1440 });

    // The default format keeps the background
    expect((await cornerPixel(page, image.data))[3]).toBe(255);

    const code = await download(page, dialog.getByRole("button", { name: "Download code" }));
    expect(code.name).toBe("e2e-avatar.kao");
    const saved = JSON.parse(code.data.toString());
    expect(saved).toMatchObject({ app: "kao", version: 1, name: "E2E Avatar" });
    expect(saved.ida).toMatch(/^f.*:/);

    await dialog.getByRole("button", { name: "Resume editing" }).click();
    await expect.poll(() => engineAddress(page)).toContain("vF=4");
    expect(new URL(await engineAddress(page)).searchParams.get("vIDA")).toBe(saved.ida);
    await waitForParts(page, "f");

    // The avatar code is read by the engine, but never sent to the web server
    expect(requests.filter((url) => url.includes("vIDA"))).toEqual([]);

    const history = page.getByRole("region", { name: "My avatars" });
    await expect(history.getByRole("listitem")).toHaveCount(1);
    await expect(history.getByRole("button", { name: "Edit E2E Avatar" })).toBeVisible();
});

test("keeps working after a hairstyle that has no back layer", async ({ page }) => {
    await page.goto("/");
    await page.waitForResponse((r) => r.url().endsWith("library/colors.xml"));
    await page.waitForTimeout(3000);

    await clickStage(page, SPOT.blank);
    await clickStage(page, SPOT.left);
    await waitForParts(page, "m");
    await dismissRuffleWarning(page);

    await clickStage(page, SPOT.hairMenu);
    await page.waitForTimeout(2000);
    await clickStage(page, SPOT.longHair);
    await page.waitForTimeout(5000);

    // Long hairstyle 19 has no back layer, so the engine gets a 404 for it
    const layer = page.waitForResponse((r) => r.url().endsWith("library/m/08/08/19.swf"));
    await clickStage(page, SPOT.hair19);
    expect((await layer).status()).toBe(404);
    await page.waitForTimeout(3000);

    // A frozen editor ignores the click and never asks for the layers of the next hairstyle
    const next = page.waitForRequest((r) => r.url().endsWith("library/m/08/08/20.swf"));
    await clickStage(page, SPOT.hair20);
    await next;
});

test("reopens an avatar whose logo text starts with an n", async ({ page }) => {
    await page.goto("/");
    await page.waitForResponse((r) => r.url().endsWith("library/colors.xml"));

    await page
        .getByRole("region", { name: "Avatar codes" })
        .locator('input[type="file"]')
        .setInputFiles(LOGO);
    await waitForParts(page, "f");
    await dismissRuffleWarning(page);

    // A frozen editor ignores the save button
    await clickStage(page, SPOT.blank);
    await clickStage(page, SPOT.save);

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Logo Avatar" })).toBeVisible();

    const code = await download(page, dialog.getByRole("button", { name: "Download code" }));
    expect(JSON.parse(code.data.toString()).ida).toContain(":04/02/01m009nina:");
});

for (const layer of ["pattern", "theme"]) {
    test(`leaves the ${layer} out of a transparent PNG`, async ({ page }) => {
        await page.goto("/");
        await page.waitForResponse((r) => r.url().endsWith("library/colors.xml"));
        await choose(page, "Format", "Transparent PNG");

        await page
            .getByRole("region", { name: "Avatar codes" })
            .locator('input[type="file"]')
            .setInputFiles(fileURLToPath(new URL(`fixtures/${layer}.kao`, import.meta.url)));
        await waitForParts(page, "f");
        await dismissRuffleWarning(page);

        await clickStage(page, SPOT.blank);
        await clickStage(page, SPOT.save);

        const link = page.getByRole("dialog").getByRole("link", { name: "Download image" });
        const image = await download(page, link);
        expect((await cornerPixel(page, image.data))[3]).toBe(0);
    });
}

test("opens a .kao file and exports a 720px JPEG", async ({ page }) => {
    await spyEngine(page);
    await page.goto("/");
    await page.waitForResponse((r) => r.url().endsWith("library/colors.xml"));

    await choose(page, "Size", "720 px");
    await choose(page, "Format", "JPEG");

    await page
        .getByRole("region", { name: "Avatar codes" })
        .locator('input[type="file"]')
        .setInputFiles(FIXTURE);
    await expect.poll(() => engineAddress(page)).toContain("vF=4");
    await waitForParts(page, "f");
    await dismissRuffleWarning(page);

    // In edit mode the engine saves directly, without the name form
    await clickStage(page, SPOT.blank);
    await clickStage(page, SPOT.save);

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Test Avatar" })).toBeVisible();

    const image = await download(page, dialog.getByRole("link", { name: "Download image" }));
    expect(image.name).toBe("test-avatar-720px.jpg");
    expect(jpegSize(image.data)).toEqual({ width: 720, height: 720 });

    // Only a transparent format leaves the background out: elsewhere the corner is not white
    expect(Math.min(...(await cornerPixel(page, image.data)).slice(0, 3))).toBeLessThan(240);
});
