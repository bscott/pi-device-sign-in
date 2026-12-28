import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { signedOutScript } from "../signed-out.ts";

const origin = "https://test.invalid";
const base = `${origin}/_pi-roam/sign-in/link/`;
const mockLink = `${base}#example.mock-link`;

test("a standalone app opens only this Pi’s device links, after confirmation", async (t) => {
	const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN ?? "/usr/bin/chromium" });
	t.after(() => browser.close());
	const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
	context.setDefaultTimeout(3000);
	const opened: string[] = [];
	let posts = 0;
	await context.route("**/*", async (route) => {
		const url = route.request().url();
		opened.push(url);
		if (url === base) {
			assert.equal(route.request().method(), "POST");
			assert.equal(await route.request().headerValue("origin"), origin);
			assert.equal(await route.request().headerValue("referer"), `${origin}/`);
			assert.deepEqual(route.request().postDataJSON(), { token: "example.mock-link" });
			posts++;
			if (posts === 1) return route.fulfill({ status: 403, json: {} });
			if (posts === 2) return route.fulfill({ status: 503, json: {} });
			if (posts === 3) return route.fulfill({ status: 403, contentType: "text/plain", body: "Forbidden" });
			return route.fulfill({ json: { token: "test-session", open: "/" } });
		}
		return route.fulfill({
			contentType: "text/html",
			headers: { "Referrer-Policy": "no-referrer" },
			body:
				url === `${origin}/`
					? `<meta name="viewport" content="width=device-width"><script>${signedOutScript("pi.sign-in")}</script><div class="pi-roam-signed-out"><h1>Signed out</h1><p>Help</p></div>`
					: "Device link page",
		});
	});
	const page = await context.newPage();
	await page.goto(origin);
	assert.equal(await page.locator("form").count(), 0);
	await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
	await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
	await page.reload();
	const field = page.getByLabel("One-time sign-in link");
	const paste = page.getByRole("button", { name: "Paste sign-in link" });
	const submit = page.getByRole("button", { name: "Sign in", exact: true });
	await paste.tap();
	assert.match(await page.getByRole("alert").innerText(), /hold the field/);
	for (const value of [
		"javascript:alert(1)",
		mockLink.replace("test.invalid", "test.invalid.other"),
		mockLink.replace("/link/", "/owner/"),
		`${base}?redirect=bad#abc.xyz`,
		`${base}#`,
		`${mockLink} extra`,
	]) {
		await field.fill(value);
		await submit.tap();
		assert.equal(await field.inputValue(), "");
		assert.equal(await page.getByRole("alert").isVisible(), true);
	}
	assert.deepEqual(opened, [`${origin}/`, `${origin}/`]);
	await field.fill(` ${mockLink} `);
	await submit.tap();
	assert.match(await page.getByRole("alert").innerText(), /Pi rejected this link/);
	assert.equal(page.url(), `${origin}/`);
	assert.equal(await page.evaluate(() => localStorage.length), 0);
	await field.fill(mockLink);
	await submit.tap();
	await page.getByText(/error \(503\)/).waitFor();
	assert.ok(await paste.isEnabled());
	assert.equal(opened.at(-1), base);
	await field.fill(mockLink);
	await submit.tap();
	await page.getByText(/request was blocked/).waitFor();

	const app = await context.newPage();
	await app.addInitScript((value) => {
		Object.defineProperty(navigator, "standalone", { value: true });
		Object.defineProperty(navigator, "clipboard", { value: { readText: async () => value } });
	}, mockLink);
	await app.goto(origin);
	await app.getByRole("button", { name: "Paste sign-in link" }).tap();
	assert.equal(await app.getByLabel("One-time sign-in link").inputValue(), mockLink);
	assert.equal(app.url(), `${origin}/`);
	await app.getByRole("button", { name: "Sign in", exact: true }).tap();
	await app.waitForFunction(() => localStorage.getItem("pi.sign-in") === "test-session");
	assert.equal(posts, 4);
	assert.equal(app.url(), `${origin}/`);
});
