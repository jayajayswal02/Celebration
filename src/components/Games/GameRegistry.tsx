"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

export interface DynamicGameProps {
  onFinish: (score: number, options?: { completed?: boolean; customNote?: string }) => void;
  bestScore: number;
  plays: number;
}

const LoadingCard = () => (
  <div style={{ padding: "60px 20px", textAlign: "center", color: "#6e1c85", fontWeight: 700 }}>
    ✨ Loading interactive game...
  </div>
);

const load = (loader: () => Promise<{ default: ComponentType<never> }>) =>
  dynamic(loader as () => Promise<{ default: ComponentType<DynamicGameProps> }>, {
    loading: LoadingCard,
    ssr: false,
  });

export const GAME_COMPONENTS: Record<string, ComponentType<DynamicGameProps>> = {
  // 1. Romantic (5)
  "secret-love-message": load(() => import("./romantic/SecretLoveMessage") as Promise<{ default: ComponentType<never> }>),
  "love-compatibility-test": load(() => import("./romantic/LoveCompatibilityTest") as Promise<{ default: ComponentType<never> }>),
  "unlock-my-surprise": load(() => import("./romantic/UnlockMySurprise") as Promise<{ default: ComponentType<never> }>),
  "love-story-puzzle": load(() => import("./romantic/LoveStoryPuzzle") as Promise<{ default: ComponentType<never> }>),
  "scratch-to-reveal-love": load(() => import("./romantic/ScratchToRevealLove") as Promise<{ default: ComponentType<never> }>),

  // 2. Couple (5)
  "how-well-do-you-know-me": load(() => import("./couple/HowWellDoYouKnowMe") as Promise<{ default: ComponentType<never> }>),
  "guess-my-answer": load(() => import("./couple/GuessMyAnswer") as Promise<{ default: ComponentType<never> }>),
  "guess-our-memories": load(() => import("./couple/GuessOurMemories") as Promise<{ default: ComponentType<never> }>),
  "build-our-dream-trip": load(() => import("./couple/BuildOurDreamTrip") as Promise<{ default: ComponentType<never> }>),
  "couple-quiz-battle": load(() => import("./couple/CoupleQuizBattle") as Promise<{ default: ComponentType<never> }>),

  // 3. Kids (7)
  "dino-jump": load(() => import("./kids/DinoJump") as Promise<{ default: ComponentType<never> }>),
  "magic-coloring-book": load(() => import("./kids/MagicColoringBook") as Promise<{ default: ComponentType<never> }>),
  "maze-adventure": load(() => import("./kids/MazeAdventure") as Promise<{ default: ComponentType<never> }>),
  "shadow-match": load(() => import("./kids/ShadowMatch") as Promise<{ default: ComponentType<never> }>),
  "balloon-pop": load(() => import("./kids/BalloonPop") as Promise<{ default: ComponentType<never> }>),
  "fruit-catcher": load(() => import("./kids/FruitCatcher") as Promise<{ default: ComponentType<never> }>),
  "alphabet-adventure": load(() => import("./kids/AlphabetAdventure") as Promise<{ default: ComponentType<never> }>),

  // 4. Party (8)
  "impostor-game": load(() => import("./party/ImpostorGame") as Promise<{ default: ComponentType<never> }>),
  "drawing-telephone": load(() => import("./party/DrawingTelephone") as Promise<{ default: ComponentType<never> }>),
  "online-pictionary": load(() => import("./party/OnlinePictionary") as Promise<{ default: ComponentType<never> }>),
  "who-am-i": load(() => import("./party/WhoAmI") as Promise<{ default: ComponentType<never> }>),
  "find-the-spy": load(() => import("./party/FindTheSpy") as Promise<{ default: ComponentType<never> }>),
  "team-quiz-battle": load(() => import("./party/TeamQuizBattle") as Promise<{ default: ComponentType<never> }>),
  "name-animal-place-thing": load(() => import("./party/NameAnimalPlaceThing") as Promise<{ default: ComponentType<never> }>),
  "guess-the-baby-photo": load(() => import("./party/GuessTheBabyPhoto") as Promise<{ default: ComponentType<never> }>),

  // 5. Creative (6)
  "meme-creator-battle": load(() => import("./creative/MemeCreatorBattle") as Promise<{ default: ComponentType<never> }>),
  "create-your-avatar": load(() => import("./creative/CreateYourAvatar") as Promise<{ default: ComponentType<never> }>),
  "design-your-dream-room": load(() => import("./creative/DesignYourDreamRoom") as Promise<{ default: ComponentType<never> }>),
  "complete-the-drawing": load(() => import("./creative/CompleteTheDrawing") as Promise<{ default: ComponentType<never> }>),
  "music-beat-challenge": load(() => import("./creative/MusicBeatChallenge") as Promise<{ default: ComponentType<never> }>),
  "digital-coloring": load(() => import("./creative/DigitalColoring") as Promise<{ default: ComponentType<never> }>),

  // 6. Birthday (5)
  "birthday-person-quiz": load(() => import("./birthday/BirthdayPersonQuiz") as Promise<{ default: ComponentType<never> }>),
  "birthday-photo-guess": load(() => import("./birthday/BirthdayPhotoGuess") as Promise<{ default: ComponentType<never> }>),
  "birthday-emoji-quiz": load(() => import("./birthday/BirthdayEmojiQuiz") as Promise<{ default: ComponentType<never> }>),
  "cake-decoration-challenge": load(() => import("./birthday/CakeDecorationChallenge") as Promise<{ default: ComponentType<never> }>),
  "birthday-treasure-hunt": load(() => import("./birthday/BirthdayTreasureHunt") as Promise<{ default: ComponentType<never> }>),

  // 7. Wedding (5)
  "bride-vs-groom": load(() => import("./wedding/BrideVsGroom") as Promise<{ default: ComponentType<never> }>),
  "find-the-wedding-guest": load(() => import("./wedding/FindTheWeddingGuest") as Promise<{ default: ComponentType<never> }>),
  "guess-the-love-story": load(() => import("./wedding/GuessTheLoveStory") as Promise<{ default: ComponentType<never> }>),
  "wedding-memory-quiz": load(() => import("./wedding/WeddingMemoryQuiz") as Promise<{ default: ComponentType<never> }>),
  "match-the-couple": load(() => import("./wedding/MatchTheCouple") as Promise<{ default: ComponentType<never> }>),

  // 8. Festival (5)
  "halloween-mystery-game": load(() => import("./festival/HalloweenMysteryGame") as Promise<{ default: ComponentType<never> }>),
  "christmas-gift-hunt": load(() => import("./festival/ChristmasGiftHunt") as Promise<{ default: ComponentType<never> }>),
  "holi-color-challenge": load(() => import("./festival/HoliColorChallenge") as Promise<{ default: ComponentType<never> }>),
  "diwali-quiz": load(() => import("./festival/DiwaliQuiz") as Promise<{ default: ComponentType<never> }>),
  "new-year-resolution-challenge": load(() => import("./festival/NewYearResolutionChallenge") as Promise<{ default: ComponentType<never> }>),
};
