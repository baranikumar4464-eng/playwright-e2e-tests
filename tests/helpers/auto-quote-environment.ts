const supportedEnvironments = ["qa", "stg", "uat", "qa1"] as const;
type AutoQuoteEnvironment = (typeof supportedEnvironments)[number];

export function getAutoQuoteEnvironmentConfig() {
  const configuredEnvironment = process.env.AUTO_QUOTE_ENV?.trim().toLowerCase() || "qa";
  if (!supportedEnvironments.includes(configuredEnvironment as AutoQuoteEnvironment)) {
    throw new Error(
      `Unsupported AUTO_QUOTE_ENV "${configuredEnvironment}". Choose one of: ${supportedEnvironments.join(", ")}.`,
    );
  }

  const baseUrl =
    process.env.AUTO_QUOTE_BASE_URL?.trim() ||
    `https://memberapps.${configuredEnvironment}.acg.aaa.com`;
  let parsedBaseUrl: URL;
  try {
    parsedBaseUrl = new URL(baseUrl);
  } catch (error) {
    throw new Error(`AUTO_QUOTE_BASE_URL must be an absolute URL. Received "${baseUrl}".`, {
      cause: error,
    });
  }
  if (!["http:", "https:"].includes(parsedBaseUrl.protocol)) {
    throw new Error("AUTO_QUOTE_BASE_URL must use HTTP or HTTPS.");
  }

  const quoteUrl = process.env.AUTO_QUOTE_URL?.trim();
  if (quoteUrl) {
    let parsedQuoteUrl: URL;
    try {
      parsedQuoteUrl = new URL(quoteUrl);
    } catch (error) {
      throw new Error(`AUTO_QUOTE_URL must be an absolute URL. Received "${quoteUrl}".`, {
        cause: error,
      });
    }
    if (!["http:", "https:"].includes(parsedQuoteUrl.protocol)) {
      throw new Error("AUTO_QUOTE_URL must use HTTP or HTTPS.");
    }
  }

  return {
    environment: configuredEnvironment,
    url: quoteUrl || new URL("/auto-quote/auto-quote?p=auto", `${parsedBaseUrl.origin}/`).toString(),
  };
}
