import type { Metadata } from "next";
import { SiteChrome } from "@/components/common/SiteChrome";
import { StoreProvider } from "@/components/common/StoreProvider";
import { getCurrentUser } from "@/lib/auth";
import socialLinks from "@/config/social-links.json";
import "@/styles/global.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Celebration Treasure — Every Celebration. One Destination.",
    template: "%s | Celebration Treasure",
  },
  icons: {
    icon: "/images/brand/celebration-treasure-logo.png",
    apple: "/images/brand/celebration-treasure-logo.png",
  },
  description:
    "Discover personalized digital celebration websites, animated invitations, Valentine & Rose Day digital gifts, interactive quizzes, and shared memory galleries.",
  keywords: [
    "digital celebration marketplace",
    "wedding website",
    "birthday website",
    "digital invitations",
    "valentine digital gift",
    "rose day ecard",
    "couple quiz",
    "digital guestbook",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: appUrl,
    siteName: "Celebration Treasure",
    title: "Celebration Treasure — Make Every Celebration a Memory Worth Keeping",
    description:
      "Personalized digital celebrations, beautiful invitations, interactive experiences, and unforgettable gifts — all in one place.",
    images: [
      {
        url: "/images/hero/celebration-hero.jpg",
        width: 1200,
        height: 675,
        alt: "Celebration Treasure",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Celebration Treasure — Every Celebration. One Destination.",
    description:
      "Personalized digital celebrations, beautiful invitations, interactive experiences, and unforgettable gifts.",
    images: ["/images/hero/celebration-hero.jpg"],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>
        <StoreProvider initialUser={user}>
          <SiteChrome socialLinks={socialLinks}>{children}</SiteChrome>
        </StoreProvider>
      </body>
    </html>
  );
}
