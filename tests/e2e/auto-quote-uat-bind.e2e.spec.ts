import { test } from "@playwright/test";
import {
  loadAutoQuotePaymentFixtures,
  loadAutoQuoteTestData,
} from "../helpers/auto-quote-test-data";
import { saveAutoQuotePolicyResult } from "../helpers/auto-quote-policy-results";
import AutoQuoteAddressPage from "../page-objects/auto-quote-address.page";
import AutoQuoteApplicantPage from "../page-objects/auto-quote-applicant.page";
import AutoQuoteBindDriverPage from "../page-objects/auto-quote-bind-driver.page";
import AutoQuoteBindVehiclePage from "../page-objects/auto-quote-bind-vehicle.page";
import AutoQuoteCoveragePage from "../page-objects/auto-quote-coverage.page";
import AutoQuoteDiscountsPage from "../page-objects/auto-quote-discounts.page";
import AutoQuoteDriverDetailsPage from "../page-objects/auto-quote-driver-details.page";
import AutoQuotePolicyDetailsPage, {
  type AutoQuotePolicyQualificationAnswers,
} from "../page-objects/auto-quote-policy-details.page";
import AutoQuotePaymentPlanPage, {
  type AutoQuotePaymentPlanCode,
} from "../page-objects/auto-quote-payment-plan.page";
import AutoQuoteReviewPayPage, {
  type AutoQuotePaymentType,
} from "../page-objects/auto-quote-review-pay.page";
import AutoQuoteSelectionReviewPage, {
  type AutoQuoteSelectionReviewAnswers,
} from "../page-objects/auto-quote-selection-review.page";
import AutoQuoteTelematicsPage from "../page-objects/auto-quote-telematics.page";
import AutoQuoteVehiclePage from "../page-objects/auto-quote-vehicle.page";

const policyAnswers: AutoQuotePolicyQualificationAnswers = {
  canceledDeniedOrNonRenewed: "No",
  sr22OrFr44: "No",
  anyDriverOutOfState: "No",
  allDriversStateResidents: "Yes",
  anyInvalidLicense: "No",
  insuranceFraudHistory: "No",
  educationCommunityEmployment: "No",
};

const vehicleAnswers = {
  listedOnTitle: "Yes",
  substantiallyModified: "No",
  existingDamage: "No",
} as const;

const reviewAnswers: AutoQuoteSelectionReviewAnswers = {
  paperlessEnrollment: "Yes",
  paperlessPreference: "Text/Email",
  paperlessTermsConsent: true,
  aaadriveEnrollment: "Yes",
  aaadriveTextConsent: true,
  aaaLifeInsurance: "No",
  aaaMembership: "Yes",
};

const paymentPlanCode: AutoQuotePaymentPlanCode = "EFT6";
const paymentType: AutoQuotePaymentType = "Credit Card";
const paymentCardTestData = {
  expiryMonth: "11",
  expiryYear: "30",
  cvv: "123",
} as const;

const smokeStates = ["WI", "IA", "MN", "NE", "IN", "MI", "FL", "TN", "IL"] as const;
const requestedState = process.env.AUTO_QUOTE_STATE?.trim().toUpperCase();
if (requestedState && !smokeStates.includes(requestedState as (typeof smokeStates)[number])) {
  throw new Error(
    `Unsupported AUTO_QUOTE_STATE "${requestedState}". Choose one of: ${smokeStates.join(", ")}.`,
  );
}
const statesToRun: readonly string[] = requestedState ? [requestedState] : smokeStates;

test.describe("Auto Quote multi-state smoke suite", () => {
  test.describe.configure({ mode: "parallel" });

  for (const state of statesToRun) {
    test(`${state}: completes an Advantage policy with EFT6 and a Discover test card`, async (
      { page },
      testInfo,
    ) => {
      const testDataRows = await loadAutoQuoteTestData();
      const paymentFixtures = await loadAutoQuotePaymentFixtures();
      const data = testDataRows.find((row) => row.state === state);
      if (!data) {
        throw new Error(`The selected Auto Quote worksheet does not contain a ${state} row.`);
      }
      if (!data.gender) {
        throw new Error(`Auto Quote data row "${data.testId}" must include a supported Gender value.`);
      }
      if (!data.membershipId) {
        throw new Error('The workbook Memberships sheet must mark the UAT membership ID in its Note column.');
      }
      if (paymentType === "Credit Card" && !data.zip) {
        throw new Error(`Auto Quote data row "${data.testId}" must include a ZIP code for payment testing.`);
      }
      const membershipId = data.membershipId;

      const projectUse = testInfo.project.use as typeof testInfo.project.use & {
        autoQuoteUrl: string;
      };
      const quoteUrl = projectUse.autoQuoteUrl;
      const applicantPage = new AutoQuoteApplicantPage(page);
      const addressPage = new AutoQuoteAddressPage(page);
      const vehiclePage = new AutoQuoteVehiclePage(page);
      const driverDetailsPage = new AutoQuoteDriverDetailsPage(page);
      const telematicsPage = new AutoQuoteTelematicsPage(page);
      const discountsPage = new AutoQuoteDiscountsPage(page);
      const coveragePage = new AutoQuoteCoveragePage(page);
      const policyDetailsPage = new AutoQuotePolicyDetailsPage(page);
      const bindVehiclePage = new AutoQuoteBindVehiclePage(page);
      const bindDriverPage = new AutoQuoteBindDriverPage(page);
      const selectionReviewPage = new AutoQuoteSelectionReviewPage(page);
      const paymentPlanPage = new AutoQuotePaymentPlanPage(page);
      const reviewPayPage = new AutoQuoteReviewPayPage(page);

      await test.step(`Build ${state} quote: ${data.testId}`, async () => {
        await applicantPage.startQuote(quoteUrl);
        await applicantPage.completeApplicantDetails(data);
        await addressPage.enterAddress(data.address);
        await vehiclePage.addVehicle(data.vin);
        await driverDetailsPage.completeDriverDetails({
          gender: data.gender,
          maritalStatus: "Married",
          defensiveCourse: "No",
          currentlyInsured: "Yes",
          incidentsLastFiveYears: "No",
        });
        await telematicsPage.continueToDiscounts("Yes");
        await discountsPage.completeDiscountQuestions();
        await coveragePage.verifyPreQuoteSummary(data);
      });

      await test.step("Select Advantage and continue to policy details", async () => {
        await coveragePage.selectPlanAndContinueToBuy("Advantage");
      });

      await test.step("Choose the first effective date and answer policy questions", async () => {
        await policyDetailsPage.answerQualificationQuestions(policyAnswers);
      });

      await test.step("Answer vehicle questions and provide license details", async () => {
        await bindVehiclePage.answerVehicleQuestions(vehicleAnswers);
        await bindDriverPage.completeDriverInformation(data);
      });

      await test.step("Confirm preferences and continue to payment", async () => {
        await selectionReviewPage.completeSelections(reviewAnswers, membershipId);
      });

      await test.step(`Select ${paymentPlanCode} payment plan and continue`, async () => {
        await paymentPlanPage.selectPlanAndContinue(paymentPlanCode);
      });

      await test.step(`Enter ${paymentType} test details and complete the policy`, async () => {
        if (paymentType === "Credit Card") {
          await reviewPayPage.enterTestPaymentDetails({
            paymentType,
            firstName: data.firstName,
            lastName: data.lastName,
            cardNumber: paymentFixtures.discoverCardNumber,
            ...paymentCardTestData,
            zip: data.zip!,
          });
        } else {
          await reviewPayPage.enterTestPaymentDetails({
            paymentType,
            firstName: data.firstName,
            lastName: data.lastName,
            routingNumber: paymentFixtures.checkingRoutingNumber,
            accountNumber: paymentFixtures.checkingAccountNumber,
          });
        }

        await reviewPayPage.completeAndVerifyPolicy();
        await saveAutoQuotePolicyResult(page, {
          state: data.state ?? "",
          firstName: data.firstName,
          lastName: data.lastName,
          coveragePlan: "Advantage",
          paymentPlan: paymentPlanCode,
          paymentMethod: paymentType,
        });
      });
    });
  }
});
