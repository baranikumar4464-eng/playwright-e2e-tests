import { expect, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

type YesNo = "Yes" | "No";

export type AutoQuoteSelectionReviewAnswers = {
  paperlessEnrollment: YesNo;
  paperlessPreference: "Text/Email" | "Email";
  paperlessTermsConsent: boolean;
  aaadriveEnrollment: YesNo;
  aaadriveTextConsent: boolean;
  aaaLifeInsurance: YesNo;
  aaaMembership: YesNo;
};

export default class AutoQuoteSelectionReviewPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  private get membershipNumberInput() {
    return this.page.getByRole("textbox", { name: "AAA Membership #", exact: true });
  }

  private async setCheckbox(locator: ReturnType<Page["locator"]>, checked: boolean) {
    await this.waitForLoadingToFinish();
    if ((await locator.isChecked()) !== checked) {
      await locator.locator("xpath=..").click();
    }

    if (checked) {
      await expect(locator).toBeChecked();
    } else {
      await expect(locator).not.toBeChecked();
    }
  }

  async completeSelections(answers: AutoQuoteSelectionReviewAnswers, membershipId: string) {
    if (!membershipId) {
      throw new Error("The UAT membership ID is missing from the workbook's Memberships sheet.");
    }

    await this.waitForScreenReady(this.page.getByText(/let’s review your selections/i), 120_000);
    const radios = this.page.getByRole("radio");
    await expect(radios).toHaveCount(8);
    const rawRadios = this.page.locator('input[type="radio"]');
    await expect(rawRadios).toHaveCount(10);

    const radioAnswers: Array<{ yesId: string; noId: string; answer: YesNo }> = [
      {
        yesId: "paperlessDiscount_yes",
        noId: "paperlessDiscount_no",
        answer: answers.paperlessEnrollment,
      },
      {
        yesId: "isCMTEnroll_yes",
        noId: "isCMTEnroll_no",
        answer: answers.aaadriveEnrollment,
      },
      {
        yesId: "aaaMemberLifeInsurance_yes",
        noId: "aaaMemberLifeInsurance_no",
        answer: answers.aaaLifeInsurance,
      },
      {
        yesId: "aaaMembership_yes",
        noId: "aaaMembership_no",
        answer: answers.aaaMembership,
      },
    ];

    for (const { yesId, noId, answer } of radioAnswers) {
      const option = this.page.locator(`#${answer === "Yes" ? yesId : noId}`);
      await this.waitForLoadingToFinish();
      await option.check({ force: true });
      await expect(option).toBeChecked();
    }

    const preferenceIndex = answers.paperlessPreference === "Text/Email" ? 2 : 3;
    const paperlessPreference = rawRadios.nth(preferenceIndex);
    await this.waitForLoadingToFinish();
    await paperlessPreference.check({ force: true });
    await expect(paperlessPreference).toBeChecked();

    const paperlessConsent = this.page.locator("#agreedPaperlessTC");
    const aaadriveConsent = this.page.locator("#isAAADriveagreed");
    await this.setCheckbox(paperlessConsent, answers.paperlessTermsConsent);
    await this.setCheckbox(aaadriveConsent, answers.aaadriveTextConsent);

    await this.fillAfterLoading(this.membershipNumberInput, membershipId);
    await this.membershipNumberInput.press("Tab");
    await expect(this.page.getByText(/Member since \d{4}/)).toBeVisible({ timeout: 20_000 });

    await this.clickAfterLoading(this.page.getByRole("button", { name: "Continue", exact: true }));
    const requestFailure = this.page.getByText(
      "Unfortunately, we're unable to complete your request. Please contact an agent at 844-222-0573 for assistance.",
      { exact: true },
    );
    await expect
      .poll(
        async () => {
          if (await requestFailure.isVisible()) return "failure";
          return /\/auto-bind\/payment(?:\/|$)/i.test(this.page.url()) ? "payment" : "loading";
        },
        { timeout: 90_000, intervals: [1_000, 2_000, 5_000] },
      )
      .not.toBe("loading");

    if (await requestFailure.isVisible()) {
      throw new Error(`The UAT service could not continue from Selection Review: ${await requestFailure.innerText()}`);
    }

    if (!/\/auto-bind\/payment(?:\/|$)/i.test(this.page.url())) {
      throw new Error("The Selection Review screen ended without navigating to Payment or showing a request error.");
    }
  }
}
