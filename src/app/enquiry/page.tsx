import type { Metadata } from "next";
import { EnquiryPageClient } from "@/components/Enquiry/EnquiryPageClient";
import { loadEnquiryContactInfo } from "@/lib/enquiry/contact-info";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Enquiry — Custom Celebration Experiences",
  description:
    "Submit a custom enquiry for birthday websites, wedding websites, anniversary keepsakes, digital invitations, gift cards, and interactive games.",
};

export default async function EnquiryPage() {
  const contactInfo = await loadEnquiryContactInfo();
  return <EnquiryPageClient contactInfo={contactInfo} />;
}
