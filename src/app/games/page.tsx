import type { Metadata } from "next";
import { GamesHub } from "@/components/Games/GamesHub";

export const metadata: Metadata = {
  title: "Interactive Experiences — 46 Free Celebration Games",
  description:
    "Explore 46 unique, fully playable games across Romantic, Couple, Kids, Party, Creative, Birthday, Wedding, and Festival categories.",
};

export default async function GamesHubPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  return <GamesHub initialCategory={params.category} />;
}
