import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  PartyPopper,
  Sparkles,
} from "lucide-react";
import type { OccasionItem } from "@/types";
import styles from "./ExploreOccasions.module.css";

const SITE_URL = "https://www.celebrationtreasure.com";

const HEART = "M0 5C-9-1-6-9 0-4C6-9 9-1 0 5Z";
const STAR = "M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z";
const RIBBON = "M-9 3q4-10 9-3t9-3";
const DOT = "M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0";

// Percent positions keep the confetti spread out at every screen size.
const CONFETTI = [
  ["4%", "4%", HEART, styles.pink],
  ["18%", "2%", STAR, styles.gold],
  ["82%", "3%", RIBBON, styles.purpleLine],
  ["95%", "9%", HEART, styles.magenta],
  ["2%", "24%", RIBBON, styles.goldLine],
  ["98%", "33%", STAR, styles.gold],
  ["1%", "49%", DOT, styles.magenta],
  ["97%", "57%", HEART, styles.pink],
  ["3%", "71%", STAR, styles.gold],
  ["96%", "76%", RIBBON, styles.goldLine],
] as const;

function Balloon({ x, y, tone }: { x: number; y: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.sway}>
        <path className={styles.string} d="M0 27q-12 20 0 40t-2 45" />
        <ellipse className={tone} rx="20" ry="25" />
        <path className={tone} d="M0 23l-5 8h10Z" />
        <path className={styles.shine} d="M-11-6q1-10 9-13" />
      </g>
    </g>
  );
}

function Gift({ x, tone }: { x: number; tone: string }) {
  return (
    <g transform={`translate(${x} 160)`}>
      <rect className={tone} x="-28" y="-40" width="56" height="40" rx="4" />
      <rect className={styles.gold} x="-4" y="-40" width="8" height="40" />
      <g className={styles.lid}>
        <rect className={tone} x="-32" y="-52" width="64" height="13" rx="3" />
        <rect className={styles.gold} x="-4" y="-52" width="8" height="13" />
        <path
          className={styles.goldLine}
          d="M0-53c-22-20-26 4 0 0c26 4 22-20 0 0"
        />
      </g>
    </g>
  );
}

function CelebrationScene() {
  return (
    <svg
      className={styles.scene}
      viewBox="0 0 1200 180"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className={styles.hillBack}
        d="M0 140C200 110 380 175 600 146S1000 170 1200 132V180H0Z"
      />
      <path
        className={styles.hillFront}
        d="M0 164C240 142 420 174 640 160S1010 146 1200 166V180H0Z"
      />

      <Balloon x={90} y={55} tone={styles.lavender} />
      <Balloon x={300} y={70} tone={styles.pink} />
      <Balloon x={345} y={45} tone={styles.gold} />
      <Balloon x={860} y={48} tone={styles.magenta} />
      <Balloon x={905} y={74} tone={styles.lavender} />
      <Balloon x={1110} y={52} tone={styles.pink} />

      <Gift x={440} tone={styles.magenta} />
      <Gift x={760} tone={styles.purple} />

      <g transform="translate(600 162)">
        <ellipse className={styles.gold} rx="74" ry="6" />
        <rect
          className={styles.pink}
          x="-56"
          y="-44"
          width="112"
          height="42"
          rx="8"
        />
        <rect
          className={styles.magenta}
          x="-38"
          y="-76"
          width="76"
          height="34"
          rx="7"
        />
        <path
          className={styles.icing}
          d="M-54-36q9 12 18 0t18 0t18 0t18 0t18 0t18 0"
        />
        <path className={styles.icing} d="M-36-68q9 10 18 0t18 0t18 0t18 0" />
        {[-18, 0, 18].map((x) => (
          <g key={x} transform={`translate(${x} -76)`}>
            <rect
              className={styles.purple}
              x="-2.5"
              y="-18"
              width="5"
              height="18"
              rx="2"
            />
            <path
              className={`${styles.gold} ${styles.flame}`}
              d="M0-32q9 10 0 13q-9-3 0-13Z"
            />
          </g>
        ))}
      </g>

      {[520, 690, 1010, 200].map((x) => (
        <g key={x} transform={`translate(${x} 125)`}>
          <path className={`${styles.magenta} ${styles.rise}`} d={HEART} />
        </g>
      ))}
    </svg>
  );
}

export function ExploreOccasions({ occasions }: { occasions: OccasionItem[] }) {
  const occasionUrl = (slug: string) =>
    `/explore?occasion=${encodeURIComponent(slug)}`;
  const names = new Intl.ListFormat("en").format(
    occasions.map((occ) => occ.name),
  );

  // Answers are shown on the page and reused in the structured data.
  const faqs = [
    {
      question: "What is Celebration Treasure?",
      answer:
        "Celebration Treasure is an online celebration platform that sells digital products, including birthday, wedding and anniversary websites, eCards, Valentine's Day digital gifts and baby shower e-card websites.",
    },
    ...(occasions.length
      ? [
          {
            question: "Which occasions can I shop for on Celebration Treasure?",
            answer: `You can explore digital celebration products for ${names}.`,
          },
        ]
      : []),
    {
      question: "What can I add to a celebration website?",
      answer:
        "Celebration Treasure brings together photo and video sharing, invitation and thank-you eCards, quizzes, a gift registry and games.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: "Celebration Treasure occasions",
        itemListElement: occasions.map((occ, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: occ.name,
          url: `${SITE_URL}${occasionUrl(occ.slug)}`,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };

  return (
    <section
      className={styles.section}
      aria-labelledby="explore-occasion-heading"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <svg className={styles.confetti} aria-hidden="true" focusable="false">
        {CONFETTI.map(([x, y, d, tone]) => (
          <svg key={`${x}-${y}`} x={x} y={y} className={styles.piece}>
            <path className={`${tone} ${styles.drift}`} d={d} />
          </svg>
        ))}
      </svg>

      <div className="ct-container">
        <header className={styles.header}>
          <Heart className={styles.topHeart} aria-hidden="true" />
          <div className={styles.titleRow}>
            <span className={styles.line} aria-hidden="true" />
            <h2 id="explore-occasion-heading" className={styles.heading}>
              Explore by Occasion
            </h2>
            <span className={styles.line} aria-hidden="true" />
          </div>
          <p className={styles.intro}>
            Digital celebration websites, eCards and online gifts for birthdays,
            weddings, anniversaries and more.
          </p>
        </header>

        <ul className={styles.grid}>
          {occasions.map((occ) => (
            <li key={occ.id} className={styles.item}>
              <Link href={occasionUrl(occ.slug)} className={styles.card}>
                <div className={styles.imageWrap}>
                  <Image
                    src={occ.imageUrl}
                    alt={`${occ.name} digital celebration design`}
                    width={480}
                    height={400}
                    sizes="(max-width: 580px) 50vw, (max-width: 900px) 33vw, (max-width: 1100px) 25vw, 20vw"
                    className={styles.image}
                  />
                  <span className={styles.badge} aria-hidden="true">
                    <PartyPopper />
                  </span>
                  <Sparkles className={styles.sparkle} aria-hidden="true" />
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.cardText}>
                    <h3 className={styles.cardTitle}>{occ.name}</h3>
                    <p className={styles.cardTagline}>{occ.shortTagline}</p>
                  </div>
                  <span className={styles.arrow} aria-hidden="true">
                    <ArrowRight />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <div className={styles.faq}>
          <h3 className={styles.faqHeading}>
            Questions about our digital celebrations
          </h3>
          {faqs.map(({ question, answer }) => (
            <details key={question} className={styles.faqItem}>
              <summary className={styles.question}>
                {question}
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </summary>
              <p className={styles.answer}>{answer}</p>
            </details>
          ))}
        </div>
      </div>

      <CelebrationScene />
    </section>
  );
}
