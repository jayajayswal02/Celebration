import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GAMES_CATALOG, getCategoryById, getGameBySlug } from "@/lib/games/catalog";
import { GamePageClient } from "@/components/Games/GamePageClient";

export function generateStaticParams() {
  return GAMES_CATALOG.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) {
    return { title: "Game Not Found" };
  }
  const category = getCategoryById(game.categoryId);
  return {
    title: `${game.title} — ${category.name}`,
    description: game.description,
    keywords: [...game.keywords, category.name, "Celebration Treasure games"],
    openGraph: {
      title: `${game.emoji} ${game.title} | Celebration Treasure`,
      description: game.description,
      type: "website",
    },
  };
}

export default async function IndividualGamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) {
    notFound();
  }
  return <GamePageClient slug={slug} />;
}
