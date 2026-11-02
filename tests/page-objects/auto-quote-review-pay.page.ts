import { expect, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

export type AutoQuotePaymentType = "Credit Card" | "Checking Account";

type PaymentDetails =
  | {
      paymentType: "Credit Card";
      firstName: string;
      lastName: string;
      cardNumber: string;
      expiryMonth: string;
      expiryYear: string;
      cvv: string;
      zip: string;
    }
  | {
      paymentType: "Checking Account";
      firstName: string;
      lastName: string;
      routingNumber: string;
      accountNumber: string;
    };

export default class AutoQuoteReviewPayPage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  private get paymentInputs() {
    return this.page.locator("input#paymentInfo");
  }

  async enterTestPaymentDetails(details: PaymentDetails) {
    await this.waitForScreenReady(
      this.page.getByText("Please review and enter your payment method.", { exact: true }),
      90_000,
    );

    await this.clickAfterLoading(this.page.getByRole("combobox", { name: "Payment type:" }));
    await this.clickAfterLoading(
      this.page.getByRole("option", { name: details.paymentType, exact: true }),
    );
    await expect(this.page.getByRole("combobox", { name: "Payment type:" })).toContainText(
      details.paymentType,
    );

    const expectedFieldCount = details.paymentType === "Credit Card" ? 7 : 5;
    await expect(this.paymentInputs).toHaveCount(expectedFieldCount);
    // The application repeats id="paymentInfo"; inputs follow the visible form order.
    const fields = this.paymentInputs;
    await this.fillAfterLoading(fields.nth(0), details.firstName);
    await this.fillAfterLoading(fields.nth(1), details.lastName);

    if (details.paymentType === "Credit Card") {
      await this.fillAfterLoading(fields.nth(2), details.cardNumber);
      await this.fillAfterLoading(fields.nth(3), details.expiryMonth);
      await this.fillAfterLoading(fields.nth(4), details.expiryYear);
      await this.fillAfterLoading(fields.nth(5), details.cvv);
      await this.fillAfterLoading(fields.nth(6), details.zip);
    } else {
      await this.fillAfterLoading(fields.nth(2), details.routingNumber);
      await this.fillAfterLoading(fields.nth(3), details.accountNumber);
      await this.fillAfterLoading(fields.nth(4), details.accountNumber);
    }
  }

  async completeAndVerifyPolicy() {
    const currentUrl = this.page.url();
    await this.clickAfterLoading(this.page.getByRole("button", { name: "Complete", exact: true }));
    await expect.poll(() => this.page.url(), { timeout: 120_000 }).not.toBe(currentUrl);
    await expect(
      this.page.getByRole("heading", { name: "Policy Documents & Payment Details", exact: true }),
    ).toBeVisible({ timeout: 120_000 });
    await expect(this.page.getByText(/Payment received! Confirmation #\d+/)).toBeVisible();
    await expect(this.page.getByText(/Your Policy ID: AUT\d+/)).toBeVisible();
  }
}
