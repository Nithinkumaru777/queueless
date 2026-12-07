const path = require('path');
const fs = require('fs');
const { test, expect } = require('@playwright/test');

const SCREENSHOT_DIR = path.resolve(__dirname, 'screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe('QueueLess End-to-End Flows', () => {
  test('Patient registers, books token, and receives live Socket.io update when Staff calls next', async ({
    browser,
  }) => {
    const patientContext = await browser.newContext();
    const staffContext = await browser.newContext();
    const patientPage = await patientContext.newPage();
    const staffPage = await staffContext.newPage();

    const uniqueEmail = `e2e.patient.${Date.now()}@queueless.in`;

    // 1. Patient registers
    await patientPage.goto('/register');
    await patientPage.fill('input[name="name"]', 'E2E Test Patient');
    await patientPage.fill('input[name="email"]', uniqueEmail);
    await patientPage.fill('input[name="phone"]', '9845011122');
    await patientPage.fill('input[name="password"]', 'Demo@123');
    await patientPage.getByRole('button', { name: /issue my patient pass/i }).click();

    await patientPage.waitForURL('**/patient', { timeout: 15000 });
    await expect(patientPage.getByText(/E2E TEST PATIENT/i)).toBeVisible();

    // 2. Patient books a token at Victoria Hospital -> General Medicine
    await patientPage.getByRole('button', { name: /print opd token/i }).first().click();
    await patientPage.getByRole('button', { name: /Victoria Hospital/i }).first().click();
    await patientPage.getByRole('button', { name: /General Medicine/i }).first().click();
    await patientPage.getByRole('button', { name: /confirm & print token slip/i }).click();

    await expect(patientPage.getByText(/General Medicine/i).first()).toBeVisible({
      timeout: 10000,
    });
    await patientPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-patient-token.png'),
      fullPage: true,
    });

    // Capture current serving label on patient screen before staff calls next
    const beforeText = await patientPage.locator('body').innerText();

    // 3. Staff logs in on second browser context and clicks Call Next
    await staffPage.goto('/login');
    await staffPage.fill('input[name="email"]', 'staff@queueless.in');
    await staffPage.fill('input[name="password"]', 'Demo@123');
    await staffPage.getByRole('button', { name: /enter counter desk/i }).click();

    await staffPage.waitForURL('**/staff', { timeout: 15000 });
    const callNextBtn = staffPage.getByRole('button', { name: /call next/i }).first();
    await expect(callNextBtn).toBeVisible({ timeout: 10000 });
    await callNextBtn.click();

    await staffPage.waitForTimeout(1000);
    await staffPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-staff-console.png'),
      fullPage: true,
    });

    // 4. Verify patient screen updated live via Socket.io
    await patientPage.waitForTimeout(1200);
    const afterText = await patientPage.locator('body').innerText();
    expect(afterText).not.toEqual(beforeText);
    await patientPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-patient-live-update.png'),
      fullPage: true,
    });

    await patientContext.close();
    await staffContext.close();
  });

  test('Admin creates a new OPD department and Public TV Board loads live counters', async ({
    page,
  }) => {
    // 1. Admin logs in
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@queueless.in');
    await page.fill('input[name="password"]', 'Demo@123');
    await page.getByRole('button', { name: /enter counter desk/i }).click();

    await page.waitForURL('**/admin', { timeout: 15000 });

    // 2. Navigate to Departments tab and create a new department
    await page.getByRole('button', { name: /departments/i }).click();
    await page.getByLabel(/Department Name/i).fill('Cardiology OPD');
    await page.getByLabel(/Token Prefix Letter/i).fill('K');
    await page.getByRole('button', { name: /create department counter/i }).click();

    await expect(page.getByText('Cardiology OPD').first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '04-admin-department.png'),
      fullPage: true,
    });

    // 3. Public TV Board loads without auth
    await page.goto('/board/hosp_victoria');
    await expect(page.getByText(/Victoria Hospital/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/Cardiology OPD/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '05-public-board.png'),
      fullPage: true,
    });
  });
});
