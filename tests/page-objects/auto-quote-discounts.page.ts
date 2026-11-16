import { expect, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

export default class AutoQuoteDiscountsPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  get continueButton() {
    return this.page.getByRole("button", { name: "Continue", exact: true });
  }

  async completeDiscountQuestions() {
    const continueWithAutoButton = this.page.getByRole("button", {
      name: "Continue with just auto",
      exact: true,
    });
    const discountsHeading = this.page.getByRole("heading", { name: "You may be eligible for" });
    let initialScreen: "bundle" | "discounts" | "loading" = "loading";

    await expect
      .poll(
        async () => {
          if (await continueWithAutoButton.isVisible()) {
            initialScreen = "bundle";
          } else if (await discountsHeading.isVisible()) {
            initialScreen = "discounts";
          }
          return initialScreen !== "loading";
        },
        { timeout: 45_000, intervals: [500, 1_000, 2_000] },
      )
      .toBe(true);

    if (initialScreen === "bundle") {
      await this.clickAfterLoading(continueWithAutoButton);
    }

    await this.waitForScreenReady(discountsHeading);
    const membershipYear = this.page.getByRole("combobox", {
      name: "What year did you become a AAA Member?",
      exact: true,
    });
    await expect(membershipYear).toContainText(/\d{4}/);
    await this.page.locator("#isAAALifeInsurance").uncheck({ force: true });
    await expect(this.page.locator("#isAAALifeInsurance")).not.toBeChecked();
    await expect(this.page.getByText(/Do you own a home.*condo/i)).toBeVisible();
    await this.clickAfterLoading(this.page.getByText("Home", { exact: true }));
    await expect(this.page.locator("#isHome")).toBeChecked();

    await expect(this.page.getByText("Are we the first insurance")).toBeVisible();
    const noOption = this.page.getByRole("radio").nth(1);
    await expect(noOption).toBeVisible();
    await this.checkAfterLoading(noOption);
    await this.clickAfterLoading(this.continueButton);
  }
}
