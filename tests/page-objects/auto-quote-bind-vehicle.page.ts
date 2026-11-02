import { expect, type Page } from "@playwright/test";
import AutoQuoteBasePage from "./auto-quote-base.page";

type YesNo = "Yes" | "No";

export type AutoQuoteBindVehicleAnswers = {
  listedOnTitle: YesNo;
  substantiallyModified: YesNo;
  existingDamage: YesNo;
};

const QUESTION_LABELS = [
  "Are you or your spouse listed on the title or lease for this vehicle?",
  "Has the vehicle been substantially modified to increase performance?",
  "Is there existing damage to the vehicle?",
];

export default class AutoQuoteBindVehiclePage extends AutoQuoteBasePage {
  constructor(page: Page) {
    super(page);
  }

  async answerVehicleQuestions(answers: AutoQuoteBindVehicleAnswers) {
    await this.waitForScreenReady(
      this.page.getByText(/please provide additional details for each vehicle/i),
      120_000,
    );

    for (const question of QUESTION_LABELS) {
      await expect(this.page.getByText(question, { exact: true })).toBeVisible();
    }

    const answerValues = [
      answers.listedOnTitle,
      answers.substantiallyModified,
      answers.existingDamage,
    ];
    const radios = this.page.getByRole("radio");
    await expect(radios).toHaveCount(answerValues.length * 2);

    for (let questionIndex = 0; questionIndex < answerValues.length; questionIndex += 1) {
      const answerIndex = questionIndex * 2 + (answerValues[questionIndex] === "Yes" ? 0 : 1);
      const answer = radios.nth(answerIndex);
      await this.checkAfterLoading(answer);
      await expect(answer).toBeChecked();
    }

    await this.clickAfterLoading(this.page.getByRole("button", { name: "Continue", exact: true }));
    await this.waitForScreenReady(
      this.page.getByRole("textbox", { name: "Driver license number", exact: true }),
      120_000,
    );
  }
}
