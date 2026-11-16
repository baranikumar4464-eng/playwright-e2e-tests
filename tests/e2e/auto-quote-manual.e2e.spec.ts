import { test } from "@playwright/test";
import type { AutoQuoteTestData } from "../helpers/auto-quote-test-data";
import AutoQuoteAddressPage from "../page-objects/auto-quote-address.page";
import AutoQuoteApplicantPage from "../page-objects/auto-quote-applicant.page";
import AutoQuoteBindDriverPage from "../page-objects/auto-quote-bind-driver.page";
import AutoQuoteBindVehiclePage from "../page-objects/auto-quote-bind-vehicle.page";
import AutoQuoteCoveragePage from "../page-objects/auto-quote-coverage.page";
import AutoQuoteDiscountsPage from "../page-objects/auto-quote-discounts.page";
import AutoQuoteDriverDetailsPage from "../page-objects/auto-quote-driver-details.page";
import AutoQuotePolicyDetailsPage, { type AutoQuotePolicyQualificationAnswers } from "../page-objects/auto-quote-policy-details.page";
import AutoQuoteTelematicsPage from "../page-objects/auto-quote-telematics.page";
import AutoQuoteVehiclePage from "../page-objects/auto-quote-vehicle.page";

const quoteUrl = "https://memberapps.qa.acg.aaa.com/auto-quote/auto-quote?p=auto";

const manualTestData: AutoQuoteTestData = {
  testId: "manual-auto-quote",
  firstName: "MARK",
  lastName: "LEMRIN",
  dateOfBirth: "05/10/1979",
  gender: "Male",
  driverLicenseNumber: "U1701400171729",
  licenseState: "WI",
  address: "123 Main Street, Madison, WI 53703",
  email: "test@example.com",
  phone: "6085550101",
  vin: "1V26C2CA1LC202851",
  state: "WI",
  zip: "53703",
};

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

test("completes an Auto Quote using data entered in this spec", async ({ page }) => {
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

  await test.step("Enter applicant details and address", async () => {
    await applicantPage.startQuote(quoteUrl);
    await applicantPage.completeApplicantDetails(manualTestData);
    await addressPage.enterAddress(manualTestData.address);
  });

  await test.step("Complete vehicle and driver quote details", async () => {
    await vehiclePage.addVehicle(manualTestData.vin);
    await driverDetailsPage.completeDriverDetails({
      gender: manualTestData.gender,
      maritalStatus: "Single",
      currentlyInsured: "Yes",
      incidentsLastFiveYears: "No",
    });
    await telematicsPage.continueToDiscounts("Yes");
    await discountsPage.completeDiscountQuestions();
    await coveragePage.verifyPreQuoteSummary(manualTestData);
  });

  await test.step("Enter driver license details", async () => {
    await coveragePage.selectPlanAndContinueToBuy("Advantage");
    await policyDetailsPage.answerQualificationQuestions(policyAnswers);
    await bindVehiclePage.answerVehicleQuestions(vehicleAnswers);
    await bindDriverPage.completeDriverInformation(manualTestData);
  });
});
