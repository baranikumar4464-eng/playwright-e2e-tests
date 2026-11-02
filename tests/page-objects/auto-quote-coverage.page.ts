import { expect, type Page } from "@playwright/test";
import type { AutoQuoteTestData } from "../helpers/auto-quote-test-data";
import AutoQuoteBasePage from "./auto-quote-base.page";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default class AutoQuoteCoveragePage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  private get preQuoteSummary() {
    return this.page.locator("app-auto-coverage");
  }

  private get continueButton() {
    return this.page.getByRole("button", { name: "Continue", exact: true }).first();
  }

  private get confirmationContinueButton() {
    return this.page.getByRole("button", { name: "Continue", exact: true }).last();
  }

  private get failureCloseButton() {
    return this.page.getByRole("button", { name: "Close", exact: true });
  }

  private get effectiveDateInput() {
    return this.page.getByRole("textbox", { name: "MM/DD/YYYY", exact: true });
  }

  private get planHeadings() {
    return ["Essential", "Advantage", "Ultimate"].map((name) =>
      this.page.getByText(new RegExp(`^${name}$`, "i")),
    );
  }

  private async plansAreVisible() {
    const headings = await Promise.all(this.planHeadings.map((heading) => heading.isVisible()));
    return headings.every(Boolean) && /\$\s*\d/.test(await this.page.locator("body").innerText());
  }

  private async waitForQuoteResult(): Promise<"plans" | "confirmation" | "failure"> {
    let result: "plans" | "confirmation" | "failure" | "loading" = "loading";

    await expect
      .poll(
        async () => {
          if (await this.failureCloseButton.isVisible()) {
            result = "failure";
          } else if (await this.plansAreVisible()) {
            result = "plans";
          } else {
            const continueButtons = this.page.getByRole("button", { name: "Continue", exact: true });
            result = (await continueButtons.count()) > 1 ? "confirmation" : "loading";
          }

          return result;
        },
        { timeout: 120_000, intervals: [1_000, 2_000, 5_000] },
      )
      .not.toBe("loading");

    if (result === "loading") {
      throw new Error("Quote result polling ended without a screen outcome.");
    }

    return result;
  }

  private async continueThroughConfirmation(): Promise<"plans" | "failure"> {
    await this.clickAfterLoading(this.continueButton);
    let result = await this.waitForQuoteResult();

    if (result === "confirmation") {
      await this.clickAfterLoading(this.confirmationContinueButton);
      result = await this.waitForQuoteResult();
    }

    if (result === "confirmation") {
      throw new Error("The quote confirmation popup remained open after clicking Continue.");
    }

    return result;
  }

  async verifyPreQuoteSummary(data: AutoQuoteTestData) {
    await this.waitForScreenReady(this.preQuoteSummary, 120_000);
    await expect(this.page.locator("app-auto-coverage")).toContainText(
      "Verify your information to get the most accurate quote possible.",
    );

    const summaryText = this.preQuoteSummary;
    await expect(summaryText).toContainText(new RegExp(escapeRegExp(data.firstName), "i"));
    await expect(summaryText).toContainText(new RegExp(escapeRegExp(data.lastName), "i"));
    await expect(summaryText).toContainText(/Your vehicles\s+\d{4}\s+\w+/i);

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const result = await this.continueThroughConfirmation();

      if (result === "plans") {
        await expect(this.planHeadings[0]).toBeVisible();
        await expect(this.planHeadings[1]).toBeVisible();
        await expect(this.planHeadings[2]).toBeVisible();
        await expect(this.page.locator("body")).toContainText(/\$\s*\d/);
        return;
      }

      if (attempt === 3) {
        throw new Error(`Quote generation did not reach Plans & Coverage after ${attempt} attempts.`);
      }

      await this.clickAfterLoading(this.failureCloseButton);
      await this.page.waitForTimeout(8_000);
      await this.waitForScreenReady(this.preQuoteSummary, 120_000);
    }
  }

  async selectPlanAndContinueToBuy(plan: "Advantage" | "Ultimate") {
    await this.waitForScreenReady(this.page.getByText(plan.toUpperCase(), { exact: true }), 120_000);
    await this.clickAfterLoading(this.page.getByText(plan.toUpperCase(), { exact: true }));
    await expect(this.page.locator("body")).toContainText(new RegExp(`The ${plan} plan`, "i"));
    await this.clickAfterLoading(
      this.page.getByRole("button", { name: "Continue to Buy", exact: true }).first(),
    );
    await this.waitForScreenReady(this.effectiveDateInput, 120_000);
  }
}
