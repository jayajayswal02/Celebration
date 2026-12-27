"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/Header/Header";
import { Footer, type FooterSocialLinks } from "@/components/Footer/Footer";
import { EnquiryPopupProvider } from "@/components/Enquiry/EnquiryPopup";
import { BreadcrumbBack } from "./BreadcrumbBack";

interface SiteChromeProps {
  children: React.ReactNode;
  socialLinks: FooterSocialLinks;
}

export function SiteChrome({ children, socialLinks }: SiteChromeProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <>
        <BreadcrumbBack />
        <main>{children}</main>
      </>
    );
  }

  return (
    <EnquiryPopupProvider>
      <Header />
      <BreadcrumbBack />
      <main>{children}</main>
      <Footer socialLinks={socialLinks} />
    </EnquiryPopupProvider>
  );
}
