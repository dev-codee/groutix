export type LeadBrand = "groutix" | "groutncaulk";

export function isLeadBrand(value: unknown): value is LeadBrand {
  return value === "groutix" || value === "groutncaulk";
}

export function matchesLeadBrand(lead: { leadBrand?: LeadBrand }, brand?: LeadBrand) {
  return brand === undefined || (lead.leadBrand ?? "groutix") === brand;
}

export const leadBrands = {
  groutix: {
    name: "Groutix",
    legalName: "Groutix Australia Pty Ltd",
    registration: "ACN: 687 415 005",
    phone: "(03) 7023 8094",
    phoneHref: "+61370238094",
    email: "info@groutix.com",
    domain: "groutix.com",
    address: "33 MacKenzie St, Melbourne VIC 3000",
    logo: "/new_logo.jpeg",
    termsUrl: "https://groutix.com/terms-and-conditions/",
    filePrefix: "Groutix",
  },
  groutncaulk: {
    name: "Grout & Caulk",
    legalName: "Grout & Caulk",
    registration: "ABN: 52 687 415 005",
    phone: "(03) 7023 8096",
    phoneHref: "+61370238096",
    email: "info@groutncaulk.com",
    domain: "groutncaulk.com",
    address: "33 MacKenzie St, Melbourne VIC 3000",
    logo: "/grout-and-caulk-wordmark.png",
    termsUrl: "https://groutncaulk.com/terms",
    filePrefix: "Grout_and_Caulk",
  },
} as const;

export const GROUT_CAULK_CURING_NOTICE = [
  "Use the work area after 24 hours for silicone and 4 days for Flexi Grout or injection resin.",
  "Avoid water and foot traffic on repaired tiles for 4 days.",
] as const;

export function getLeadBrand(brand?: LeadBrand) {
  return leadBrands[brand === "groutncaulk" ? brand : "groutix"];
}

/** Localize the brand references in the existing customer communication templates. */
export function brandCustomerCopy(value: string, brand?: LeadBrand, html = false): string {
  if (brand !== "groutncaulk") return value;
  const business = leadBrands.groutncaulk;
  const name = html ? "Grout &amp; Caulk" : business.name;
  return value
    .replace(/https?:\/\/(?:www\.)?groutix\.com(?:\.au)?\/terms(?:-and)?-conditions\/?/gi, business.termsUrl)
    .replace(/https?:\/\/(?:www\.)?groutix\.com(?:\.au)?(?=\/?["'\s<]|$)/gi, `https://${business.domain}`)
    .replace(/(?:info|support|accounts)@groutix\.com(?:\.au)?\b/gi, business.email)
    .replace(/(?<![/:@.\w])(?:www\.)?groutix\.com(?:\.au)?(?![\w/])/gi, business.domain)
    .replace(/\+61370238094/g, business.phoneHref)
    .replace(/(?:\(03\)\s*|03\s*)?7023\s*8094\b|1300\s*476\s*884\b/g, business.phone)
    .replace(/Groutix(?: Australia)? Pty Ltd\b|\bGroutix\b(?!\.[a-z])/gi, name)
    .replace(/Stay Sealed\.\s*Stay Smiling\./gi, "")
    .trim();
}
