import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FaqPageClient from "./FaqPageClient";
import { faqJsonLd } from "@/lib/seo";
import { getSiteContent } from "@/lib/siteContentServer";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers to common questions about Groutix shower regrouting, leaking shower repairs, tile regrouting, pricing and our 10-year waterproof warranty.",
  alternates: { canonical: "/faq" },
  openGraph: {
    title: "Frequently Asked Questions | Groutix",
    description:
      "Answers to common questions about shower regrouting, leaking shower repairs, tile regrouting, pricing and our 10-year waterproof warranty.",
    url: "/faq",
    type: "website",
  },
};

export default async function FaqPage() {
  // Same questions as the visible page, including any edited in the admin.
  const { faqCategories } = await getSiteContent();
  const faqs = faqCategories.flatMap((category) => category.faqs.map((f) => ({ q: f.question, a: f.answer })));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faqs)).replace(/</g, "\\u003c") }}
      />
      <Navbar />
      <FaqPageClient />
      <Footer />
    </>
  );
}
