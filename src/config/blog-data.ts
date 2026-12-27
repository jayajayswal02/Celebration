export type BlogCategory =
  | "Birthday Ideas"
  | "Wedding Ideas"
  | "Anniversary"
  | "Valentine's Day"
  | "Digital Gifts"
  | "Celebration Tips";

export interface BlogSectionBlock {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  coverImage: string;
  coverAlt: string;
  publishedDate: string; // YYYY-MM-DD
  readTime: string;
  authorLabel: string;
  tags: string[];
  sections: BlogSectionBlock[];
}

export const BLOG_CATEGORIES: BlogCategory[] = [
  "Birthday Ideas",
  "Wedding Ideas",
  "Anniversary",
  "Valentine's Day",
  "Digital Gifts",
  "Celebration Tips",
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: "blog-birthday-surprise-ideas",
    slug: "creative-milestone-birthday-ideas-with-digital-tributes",
    title: "10 Creative Milestone Birthday Ideas That Feel Truly Personal",
    excerpt:
      "From surprise digital wish walls to throwback trivia nights, discover thoughtful ways to turn a 25th, 30th, or 50th birthday into a keepsake worth revisiting.",
    category: "Birthday Ideas",
    coverImage: "/images/blog/birthday-ideas.jpg",
    coverAlt: "Blush pink and lavender birthday celebration table with gold candles and pastel cake",
    publishedDate: "2026-12-08",
    readTime: "6 min read",
    authorLabel: "Celebration Treasure Editorial",
    tags: ["birthday", "milestone", "wish-wall", "party-planning"],
    sections: [
      {
        heading: "Why Personal Tributes Outshine Standard Gifts",
        paragraphs: [
          "Milestone birthdays invite reflection on the friendships, memories, and inside jokes that shaped the past decade. Combining an intimate dinner or house party with a digital celebration hub lets every loved one—whether across town or in another time zone—take part.",
          "Instead of scattered group-chat messages that disappear within hours, a dedicated birthday tribute website gathers photos, short notes, and trivia in one warm, lasting link.",
        ],
      },
      {
        heading: "Ideas Guests Actually Enjoy Joining",
        paragraphs: [
          "Keep participation effortless so busy friends and grandparents alike feel included:",
        ],
        bullets: [
          "Build a surprise group wish wall and reveal the link right before cutting the cake.",
          "Add a playful 8-question trivia game featuring favorite travel spots and childhood stories.",
          "Pair an animated confetti digital invitation with a clear countdown and dress-code note.",
          "Curate a photo timeline highlighting one memorable moment for every decade or chapter.",
        ],
      },
      {
        heading: "Timing the Big Reveal",
        paragraphs: [
          "Send contributor links at least 7 to 10 days before the celebration so everyone has calm time to write a heartfelt note and upload a favorite photo. On the morning of the birthday, share the polished link via WhatsApp or display a QR code right beside the cake table.",
        ],
      },
    ],
  },
  {
    id: "blog-wedding-digital-invitation-guide",
    slug: "modern-wedding-website-and-digital-invitation-guide",
    title: "How to Plan a Modern Wedding Website & Digital Invitation Suite",
    excerpt:
      "A calm checklist for organizing love-story timelines, RSVPs, venue maps, and animated save-the-date invites that delight guests on mobile.",
    category: "Wedding Ideas",
    coverImage: "/images/blog/wedding-ideas.jpg",
    coverAlt: "Luxury ivory and gold wedding invitation flat-lay with wax seal and white orchids",
    publishedDate: "2026-12-01",
    readTime: "7 min read",
    authorLabel: "Celebration Treasure Editorial",
    tags: ["wedding", "invitations", "rsvp", "wedding-website"],
    sections: [
      {
        heading: "Bringing Elegance and Clarity Together",
        paragraphs: [
          "Guests love a wedding invitation that feels romantic the moment it opens—and practical the second they need a venue address or dress code. A coordinated digital wedding website and animated invite gives your celebration both beauty and effortless clarity.",
          "Many couples pair a minimal Save-the-Date card sent months ahead with a full Celebration Website once schedules and accommodation blocks are confirmed.",
        ],
      },
      {
        heading: "Essential Sections Every Wedding Site Should Include",
        paragraphs: [
          "Before sharing your custom link, double-check that these five details are crystal clear:",
        ],
        bullets: [
          "Event Schedule: Exact dates, start times, and attire notes for each ceremony.",
          "Simple RSVP Form: Meal preferences, guest counts, and one-tap confirmations.",
          "Love Story Timeline: Three to five milestone highlights introducing both families.",
          "Shared Photo Vault & Wish Wall: So guests can upload candid phone photos all weekend.",
          "Travel & Contact Notes: Clear venue landmarks and a point of contact for guests.",
        ],
      },
      {
        heading: "Mobile-First Typography Matters",
        paragraphs: [
          "Over 80% of guests open wedding invitations on WhatsApp or phone browsers. Choose calm color palettes with strong text contrast—like ivory, deep plum, lavender, and soft gold—so every detail reads effortlessly on any screen size.",
        ],
      },
    ],
  },
  {
    id: "blog-anniversary-keepsake-ideas",
    slug: "heartfelt-anniversary-keepsake-ideas-for-every-year",
    title: "Heartfelt Anniversary Ideas: Turning Shared Years into a Keepsake",
    excerpt:
      "Celebrate your first, tenth, or silver anniversary with memory timelines, private love letters, and meaningful digital rituals you can revisit every year.",
    category: "Anniversary",
    coverImage: "/images/blog/anniversary.svg",
    coverAlt: "Candlelit champagne glasses beside a vintage linen photo album tied with plum silk ribbon",
    publishedDate: "2026-11-24",
    readTime: "5 min read",
    authorLabel: "Celebration Treasure Editorial",
    tags: ["anniversary", "keepsake", "couple", "memories"],
    sections: [
      {
        heading: "Celebrating the Small Moments",
        paragraphs: [
          "Anniversaries are rarely just about grand dinners; they are about noticing how far you have walked together. A digital anniversary keepsake captures the quiet chapters—first apartments, rainy road trips, family dinners, and handwritten promises—in a space you can open on any future anniversary.",
        ],
      },
      {
        heading: "Simple Ways to Personalize Your Evening",
        paragraphs: [
          "Consider weaving one interactive surprise into your celebration dinner:",
        ],
        bullets: [
          "Create a year-by-year timeline with one candid photo and a two-sentence memory per year.",
          "Write a private letter unlocked at midnight with a playful shared passcode.",
          "Play a lighthearted couple quiz and laugh over who remembers the first date better.",
          "For milestone anniversaries, invite close family to sign a tribute guestbook beforehand.",
        ],
      },
    ],
  },
  {
    id: "blog-valentines-7-days-surprise",
    slug: "planning-a-memorable-valentines-week-surprise-online",
    title: "Planning a Memorable 7-Day Valentine's Week Surprise",
    excerpt:
      "Go beyond a single card with daily unlockable reveals for Rose Day, Propose Day, Promise Day, and Valentine's Day—even in a long-distance relationship.",
    category: "Valentine's Day",
    coverImage: "/images/blog/valentines-day.jpg",
    coverAlt: "Deep crimson and blush rose bouquet beside a wax-sealed plum love envelope",
    publishedDate: "2026-11-16",
    readTime: "6 min read",
    authorLabel: "Celebration Treasure Editorial",
    tags: ["valentines-day", "rose-day", "long-distance", "romance"],
    sections: [
      {
        heading: "Making Every Day of Rose Week Feel Intentional",
        paragraphs: [
          "Traditional single-day gifts can feel rushed. Spreading small, thoughtful gestures across Rose Day, Propose Day, Chocolate Day, Promise Day, and Valentine's Day builds genuine anticipation and warmth—especially for couples celebrating miles apart.",
        ],
      },
      {
        heading: "A Simple 7-Day Digital Surprise Rhythm",
        paragraphs: [
          "Pair real-world treats with a matching digital card each morning:",
        ],
        bullets: [
          "Rose Day: Share an animated crimson rose eCard with a short poem.",
          "Propose Day: Highlight three favorite reasons you admire your partner.",
          "Promise Day: Create a signed digital promise card with five sincere vows.",
          "Valentine's Day: Reveal a full photo gallery and interactive couple quiz.",
        ],
      },
    ],
  },
  {
    id: "blog-digital-gifts-etiquette-guide",
    slug: "why-thoughtful-digital-gifts-make-lasting-memories",
    title: "Why Thoughtful Digital Gifts Are Changing Modern Gifting",
    excerpt:
      "Discover how interactive eCards, custom mini-websites, and collaborative guestbooks blend instant convenience with genuine emotional storytelling.",
    category: "Digital Gifts",
    coverImage: "/images/blog/digital-gifts.jpg",
    coverAlt: "Minimalist cream desk flat-lay with tablet, smartphone, gold ribbon, and lavender peonies",
    publishedDate: "2026-11-08",
    readTime: "5 min read",
    authorLabel: "Celebration Treasure Editorial",
    tags: ["digital-gifts", "ecards", "sustainable-gifting"],
    sections: [
      {
        heading: "Instant Delivery Without Feeling Generic",
        paragraphs: [
          "The best digital gifts never feel like last-minute placeholders. When tailored with personal stories, real photographs, custom color palettes, and interactive touches like wax-seal reveals or passcode locks, a digital keepsake carries real emotional weight.",
        ],
      },
      {
        heading: "Ideal Moments for Digital Gifts",
        paragraphs: [
          "Digital experiences shine when distance, timing, or sustainability matter most:",
        ],
        bullets: [
          "Long-distance birthdays, anniversaries, and Rose Day surprises.",
          "Eco-conscious weddings looking to reduce printed paper waste.",
          "Group farewells, graduations, and retirements with contributors worldwide.",
          "Post-event thank-you suites featuring candid celebration photos.",
        ],
      },
    ],
  },
  {
    id: "blog-celebration-tips-stress-free-hosting",
    slug: "stress-free-celebration-planning-tips-for-hosts",
    title: "7 Stress-Free Celebration Tips Every Host Will Thank Themselves For",
    excerpt:
      "Stay present on the big day with smart RSVP tracking, gentle guest reminders, interactive party games, and a simple checklist that saves hours.",
    category: "Celebration Tips",
    coverImage: "/images/blog/celebration-tips.jpg",
    coverAlt: "Stylish event planning flat-lay with golden confetti, blush florals, and brass candle holders",
    publishedDate: "2026-10-29",
    readTime: "5 min read",
    authorLabel: "Celebration Treasure Editorial",
    tags: ["tips", "hosting", "rsvp", "event-planning"],
    sections: [
      {
        heading: "Automate Logistics So You Can Enjoy the Room",
        paragraphs: [
          "The most memorable hosts are the ones who actually enjoy their own party. Centralizing invitations, RSVP replies, directions, and guest photos inside one shareable link prevents endless repetitive messages the week before your event.",
        ],
      },
      {
        heading: "Our Favorite Time-Saving Hosting Habits",
        bullets: [
          "Share one clear link early with date, venue map, and dress code.",
          "Send a gentle reminder 72 hours prior with parking or arrival tips.",
          "Queue one quick interactive trivia or guestbook QR code to break the ice.",
          "Collect guest photos inside a single shared gallery instead of chasing chats afterward.",
        ],
        paragraphs: [
          "Small preparation steps create space for genuine laughter, unhurried conversations, and lasting memories.",
        ],
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function formatBlogDate(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00Z`).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
