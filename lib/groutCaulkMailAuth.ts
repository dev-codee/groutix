import { leadBrands } from "./leadBrand";

export function getGroutCaulkMailAuth(): { user: string; pass: string } | undefined {
  const user = process.env.GROUTNCAULK_SMTP_USER;
  const pass = process.env.GROUTNCAULK_SMTP_PASS;
  if (user && pass) return { user, pass };

  const smtpPassword = process.env.SMTP_PASSWORD;
  if (smtpPassword) return { user: user || leadBrands.groutncaulk.email, pass: smtpPassword };
}
