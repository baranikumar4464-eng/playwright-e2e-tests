import { promises as fs } from "fs";
import path from "path";
import ExcelJS from "exceljs";
import { type Page } from "@playwright/test";
import { log } from "./logger";

export type AutoQuotePolicyResult = {
  state: string;
  firstName: string;
  lastName: string;
  coveragePlan: string;
  paymentPlan: string;
  paymentMethod: string;
};

const resultsDirectory = path.resolve(process.cwd(), "auto-quote-results");
const screenshotsDirectory = path.join(resultsDirectory, "screenshots");
const workbookPath = path.join(resultsDirectory, "auto-quote-policies.xlsx");
const workbookLockPath = `${workbookPath}.lock`;
const worksheetName = "Policies";
const headers = [
  "Policy Number",
  "State",
  "First Name",
  "Last Name",
  "Coverage Plan",
  "Payment Plan",
  "Payment Method",
  "Screenshot",
  "Captured At",
];

async function withWorkbookLock<T>(action: () => Promise<T>): Promise<T> {
  const lockDeadline = Date.now() + 60_000;
  let lockHandle;

  while (!lockHandle) {
    try {
      lockHandle = await fs.open(workbookLockPath, "wx");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (Date.now() >= lockDeadline) {
        throw new Error(`Timed out waiting to write policy results workbook "${workbookPath}".`);
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  try {
    return await action();
  } finally {
    await lockHandle.close();
    await fs.unlink(workbookLockPath);
  }
}

export async function saveAutoQuotePolicyResult(page: Page, result: AutoQuotePolicyResult) {
  const policyIdText = await page.getByText(/Your Policy ID:\s*AUT\d+/).innerText();
  const policyNumber = policyIdText.match(/AUT\d+/)?.[0];
  if (!policyNumber) {
    throw new Error("The final-review page did not contain a valid Auto Quote policy number.");
  }

  await fs.mkdir(screenshotsDirectory, { recursive: true });
  const capturedAt = new Date();
  const timestamp = capturedAt.toISOString().replace(/[:.]/g, "-");
  const screenshotPath = path.join(screenshotsDirectory, `${policyNumber}-${timestamp}.png`);
  await page.screenshot({
    path: screenshotPath,
    fullPage: true,
    style: `
      .mainHeaderDiv.fixed-top,
      .progressFixedTop,
      .footerClass.fixed-bottom {
        position: static !important;
      }
    `,
  });

  await withWorkbookLock(async () => {
    const workbook = new ExcelJS.Workbook();
    if (await fs.stat(workbookPath).then(() => true).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return false;
      throw error;
    })) {
      await workbook.xlsx.readFile(workbookPath);
    }

    const worksheet = workbook.getWorksheet(worksheetName) ?? workbook.addWorksheet(worksheetName);
    if (worksheet.rowCount === 0) {
      worksheet.addRow(headers);
      worksheet.getRow(1).font = { bold: true };
      worksheet.views = [{ state: "frozen", ySplit: 1 }];
    }

    worksheet.addRow([
      policyNumber,
      result.state,
      result.firstName,
      result.lastName,
      result.coveragePlan,
      result.paymentPlan,
      result.paymentMethod,
      path.relative(resultsDirectory, screenshotPath),
      capturedAt.toISOString(),
    ]);
    await workbook.xlsx.writeFile(workbookPath);
  });

  await log(
    "info",
    `Auto Quote policy recorded: ${JSON.stringify({
      policyNumber,
      state: result.state,
      firstName: result.firstName,
      lastName: result.lastName,
      coveragePlan: result.coveragePlan,
      paymentPlan: result.paymentPlan,
      paymentMethod: result.paymentMethod,
      screenshot: path.relative(process.cwd(), screenshotPath),
      workbook: path.relative(process.cwd(), workbookPath),
    })}`,
  );
}
