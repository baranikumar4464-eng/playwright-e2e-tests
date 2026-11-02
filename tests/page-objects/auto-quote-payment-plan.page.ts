import { expect, type Locator, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

export type AutoQuotePaymentPlanCode = "EFT6" | "PAY6" | "EFT1";

const paymentPlans: Record<AutoQuotePaymentPlanCode, { label: string; pattern: RegExp }> = {
  EFT6: {
    label: "Monthly payments with automatic renewal via EFT",
    pattern: /Monthly payments with automatic renewal via EFT/,
  },
  PAY6: {
    label: "Monthly direct bill",
    pattern: /Monthly direct bill/,
  },
  EFT1: {
    label: "Pay in full with automatic renewal via EFT",
    pattern: /Pay in full with automatic renewal via EFT/,
  },
};

export default class AutoQuotePaymentPlanPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  private getPlanCard(pattern: RegExp): Locator {
    return this.page.locator(".plan").filter({ hasText: pattern });
  }

  private async ensureDecreaseNoticeWaiverIsSelected(required: boolean) {
    const selectedPlan = this.page.locator(".plan.selected");
    const agreement = selectedPlan.locator('input[type="checkbox"]');
    if (!required && (await agreement.count()) === 0) return;
    await expect(agreement).toHaveCount(1);

    if (!(await agreement.isChecked())) {
      const agreementLabel = selectedPlan
        .locator("label.select-block")
        .filter({ hasText: "I agree to waive notice of any decrease in my payment amount." });
      await expect(agreementLabel).toHaveCount(1);
      await this.clickAfterLoading(agreementLabel);
    }

    await expect(agreement).toBeChecked();
  }

  async selectPlanAndContinue(planCode: AutoQuotePaymentPlanCode) {
    await this.waitForScreenReady(
      this.page.getByRole("heading", { name: "Choose how you would like to pay", exact: true }),
      120_000,
    );

    const plan = paymentPlans[planCode];
    const planCard = this.getPlanCard(plan.pattern);
    await expect(planCard, `Payment plan ${planCode} (${plan.label}) must appear once`).toHaveCount(1);

    if (!(await planCard.getAttribute("class"))?.split(/\s+/).includes("selected")) {
      await this.clickAfterLoading(planCard);
    }
    await expect(planCard).toHaveClass(/\bselected\b/);
    await this.ensureDecreaseNoticeWaiverIsSelected(planCode !== "PAY6");

    const currentUrl = this.page.url();
    await this.clickAfterLoading(this.page.getByRole("button", { name: "Continue", exact: true }));
    await expect.poll(() => this.page.url(), { timeout: 90_000 }).not.toBe(currentUrl);
    await this.waitForScreenReady(
      this.page.getByText("Please review and enter your payment method.", { exact: true }),
      90_000,
    );
  }
}
