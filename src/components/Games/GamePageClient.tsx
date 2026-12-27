"use client";

import React from "react";
import { getGameBySlug } from "@/lib/games/catalog";
import { GameShell } from "./GameShell";
import { GAME_COMPONENTS } from "./GameRegistry";

interface GamePageClientProps {
  slug: string;
}

export function GamePageClient({ slug }: GamePageClientProps) {
  const game = getGameBySlug(slug);
  const GameComponent = GAME_COMPONENTS[slug];

  if (!game || !GameComponent) {
    return (
      <div style={{ padding: "80px 24px", textAlign: "center" }}>
        <h1>Game Not Found</h1>
        <p>This experience could not be located.</p>
      </div>
    );
  }

  return (
    <GameShell game={game}>
      {({ onFinish, bestScore, plays }) => (
        <GameComponent onFinish={onFinish} bestScore={bestScore} plays={plays} />
      )}
    </GameShell>
  );
}
