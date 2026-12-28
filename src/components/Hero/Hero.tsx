"use client";

import {
  type ReactNode,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Cake,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Gem,
  Gift,
  Globe,
  Heart,
  Mail,
  Pause,
  Play,
  RotateCw,
  Sparkles,
} from "lucide-react";
import styles from "./Hero.module.css";

const P = ["#e8a3c0", "#c3a9e8", "#f4c46c", "#d9a7c2"];

const THEMES = [
  {
    slug: "birthday",
    label: "Birthday",
    Icon: Cake,
    back: "Celebrate",
    title: "A little birthday magic",
    line: "Let's celebrate together!",
    date: "Saturday · 18 July",
    venue: "The Garden Room, 5 pm",
  },
  {
    slug: "wedding",
    label: "Wedding",
    Icon: Gem,
    back: "Forever",
    title: "Meera & Arjun",
    line: "Join us as we say yes!",
    date: "Sunday · 14 February",
    venue: "Rosewood Lawns, 11 am",
  },
  {
    slug: "anniversary",
    label: "Anniversary",
    Icon: Heart,
    back: "Together",
    title: "25 years of us",
    line: "Raise a toast with us!",
    date: "Friday · 9 October",
    venue: "The Terrace Hall, 7 pm",
  },
  {
    slug: "engagement",
    label: "Engagement",
    Icon: Sparkles,
    back: "Promise",
    title: "Riya & Kabir",
    line: "We're getting engaged!",
    date: "Saturday · 12 December",
    venue: "Lotus Courtyard, 6 pm",
  },
  {
    slug: "baby-shower",
    label: "Baby shower",
    Icon: Baby,
    back: "Welcome",
    title: "A little one is coming",
    line: "Shower us with love!",
    date: "Sunday · 7 March",
    venue: "The Sun Room, 4 pm",
  },
];

const OCCASIONS = [
  ["Wedding", "wedding"],
  ["Engagement", "engagement"],
  ["Birthday", "birthday"],
  ["Anniversary", "anniversary"],
  ["Baby shower", "baby-shower"],
  ["Valentine's Day", "valentines-day"],
  ["Rose Day", "rose-day"],
];

const FAQS = [
  {
    question: "What is Celebration Treasure?",
    answer:
      "Celebration Treasure is an online store for digital celebration products, including celebration websites, digital invitations, digital gifts and interactive games.",
  },
  {
    question: "Which occasions can I celebrate?",
    answer:
      "You can find designs for weddings, engagements, birthdays, anniversaries, baby showers, Valentine's Day and Rose Day.",
  },
  {
    question: "What can I buy for a celebration?",
    answer:
      "Choose from personalised celebration websites, digital invitations, interactive games and digital gifts.",
  },
];

const SITE_URL = "https://www.celebrationtreasure.com";

const schema = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Celebration Treasure",
      url: SITE_URL,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Celebration Treasure",
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": ["WebPage", "FAQPage"],
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      inLanguage: "en",
      name: "Celebration Websites, Digital Invitations & Gifts | Celebration Treasure",
      description:
        "Personalised celebration websites, digital invitations, interactive games and digital gifts for weddings, birthdays, anniversaries, baby showers and more.",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
    {
      "@type": "ItemList",
      name: "Celebration occasions",
      itemListElement: OCCASIONS.map(([name, slug], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        url: `${SITE_URL}/explore?occasion=${slug}`,
      })),
    },
  ],
}).replace(/</g, "\\u003c");

function Bunting() {
  return (
    <svg viewBox="0 0 200 75">
      <path d="M0 6Q90 56 200 4" fill="none" stroke="#a98bb0" strokeWidth="2" />
      {[
        [4, 9],
        [38, 23],
        [72, 30],
        [106, 30],
        [140, 23],
        [172, 12],
      ].map(([x, y], i) => (
        <path
          key={x}
          d={`M${x} ${y}l27 2-15 27Z`}
          fill={P[i % 4]}
          stroke="#fff"
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}

function Balloon({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.float}>
        <path d="M0 40q-14 30 4 62t-4 90" fill="none" stroke="#c49ab5" />
        <ellipse rx="31" ry="41" fill={fill} />
        <path d="M-5 45l5-6 5 6Z" fill={fill} />
        <ellipse
          cx="-12"
          cy="-16"
          rx="6"
          ry="12"
          fill="#fff"
          opacity=".5"
          transform="rotate(25 -12 -16)"
        />
      </g>
    </g>
  );
}

function Present({
  x,
  y,
  s,
  fill,
}: {
  x: number;
  y: number;
  s: number;
  fill: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M5 20h60v50H5ZM0 12h70v14H0Z" fill={fill} />
      <path d="M29 12h12v58H29Z" fill="#f8d891" />
      <path
        d="M35 12C10 12 12-8 35 12C58-8 60 12 35 12"
        fill="none"
        stroke="#eebc5e"
        strokeWidth="5"
      />
    </g>
  );
}

function CakeArt({ slug }: { slug: string }) {
  if (slug !== "birthday")
    return (
      <svg viewBox="0 0 120 100" aria-hidden="true">
        {slug === "wedding" || slug === "engagement" ? (
          <g fill="none" stroke="#d9a441" strokeWidth="6">
            <circle cx="47" cy="58" r="25" />
            <circle cx="73" cy="58" r="25" />
            <path d="M39 30l8-12 8 12-8 6Z" fill="#fff" strokeWidth="3" />
          </g>
        ) : (
          <path
            d="M60 90C10 56 12 14 38 16q16 0 22 18 6-18 22-18c26-2 28 40-22 74Z"
            fill="#e58aa9"
          />
        )}
      </svg>
    );
  return (
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <rect x="35" y="46" width="50" height="22" rx="5" fill="#f0b47c" />
      <rect x="22" y="66" width="76" height="28" rx="6" fill="#eb8fab" />
      <path
        d="M22 72q9 14 19 0t19 0 19 0 19 0"
        fill="none"
        stroke="#fbe3e9"
        strokeWidth="6"
      />
      {[46, 60, 74].map((x) => (
        <g key={x}>
          <path d={`M${x} 46V24`} stroke="#8d6ac8" strokeWidth="5" />
          <ellipse
            className={styles.twinkle}
            cx={x}
            cy="16"
            rx="4"
            ry="7"
            fill="#f4b23f"
          />
        </g>
      ))}
      <path
        d="M14 32l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM104 30l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"
        fill="#b59ae0"
      />
    </svg>
  );
}

function Scene() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.buntLeft}>
        <Bunting />
      </div>
      <div className={styles.buntRight}>
        <Bunting />
      </div>
      {Array.from({ length: 30 }, (_, i) => (
        <i
          key={i}
          className={styles.confetti}
          style={{
            left: `${(i * 37) % 97}%`,
            top: `${(i * 53) % 94}%`,
            background: P[i % 3],
            rotate: `${i * 47}deg`,
          }}
        />
      ))}
      {[
        [6, 50],
        [93, 56],
        [36, 17],
      ].map(([x, y]) => (
        <svg
          key={x}
          className={styles.spark}
          style={{ left: `${x}%`, top: `${y}%` }}
          viewBox="-25 -25 50 50"
        >
          <path d="M0-22v12M0 10v12M-22 0h12M10 0h12M-16-16l9 9M7 7l9 9M16-16L7-7M-7 7l-9 9" />
        </svg>
      ))}
      <svg
        className={styles.waves}
        viewBox="0 0 800 140"
        preserveAspectRatio="none"
      >
        <path d="M0 40Q110 0 250 55T520 50T800 30V140H0Z" fill="#f1dce8" />
        <path
          d="M0 80Q180 30 360 85T800 70V140H0Z"
          fill="#e4d8f5"
          opacity=".85"
        />
        <path d="M0 120Q200 80 430 120T800 110V140H0Z" fill="#f3eafb" />
      </svg>
      <PartyBand />
      <SideDecor />
      <SideDecor right />
    </div>
  );
}

const DELAY = 5000;

const PRODUCTS = [
  [Globe, "Celebration websites", "A page made for your day"],
  [Mail, "Digital invitations", "Send the date to everyone"],
  [Gamepad2, "Interactive games", "Get your guests playing"],
  [Gift, "Digital gifts", "A surprise they can open"],
] as const;

const STEPS = [
  ["Pick a theme", "Choose the look that suits your occasion."],
  ["Make it yours", "Add names, date, venue and your message."],
  ["Share it", "Send it to the people you want there."],
];

function HeroSlider({
  active,
  total,
  paused,
  onChange,
  children,
}: {
  active: number;
  total: number;
  paused: boolean;
  onChange: (i: number) => void;
  children: ReactNode;
}) {
  const [stopped, setStopped] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const startX = useRef<number | null>(null);
  const running = !stopped && !hover && !focus && !paused;

  const go = (i: number, d: "next" | "prev") => {
    setDir(d);
    onChange((i + total) % total);
  };

  useEffect(() => {
    if (
      !running ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const t = setTimeout(() => go(active + 1, "next"), DELAY);
    return () => clearTimeout(t);
  }, [active, running]);

  const swipeEnd = (e: PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 50)
      go(active + (dx < 0 ? 1 : -1), dx < 0 ? "next" : "prev");
  };

  return (
    <div
      className={styles.slider}
      role="region"
      aria-roledescription="carousel"
      aria-label="Invitation themes"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
      }}
    >
      <div
        className={`${styles.viewport} ${styles[dir]}`}
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={swipeEnd}
        onPointerCancel={() => (startX.current = null)}
      >
        {children}
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          aria-label="Previous theme"
          onClick={() => go(active - 1, "prev")}
        >
          <ChevronLeft size={18} />
        </button>
        {Array.from({ length: total }, (_, i) => (
          <button
            key={i}
            type="button"
            className={styles.dot}
            aria-label={`Show theme ${i + 1} of ${total}`}
            aria-current={i === active}
            onClick={() => go(i, i > active ? "next" : "prev")}
          >
            <span
              className={i === active && running ? styles.filling : undefined}
            />
          </button>
        ))}
        <button
          type="button"
          aria-label="Next theme"
          onClick={() => go(active + 1, "next")}
        >
          <ChevronRight size={18} />
        </button>
        <button
          type="button"
          aria-label={stopped ? "Play slideshow" : "Pause slideshow"}
          onClick={() => setStopped(!stopped)}
        >
          {stopped ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>

      <ul className={styles.products}>
        {PRODUCTS.map(([Icon, name, text]) => (
          <li key={name}>
            <Icon size={20} aria-hidden="true" />
            <span>
              <b>{name}</b>
              {text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HeroSteps() {
  return (
    <ol className={styles.steps}>
      {STEPS.map(([title, text]) => (
        <li key={title}>
          <b>{title}</b>
          {text}
        </li>
      ))}
    </ol>
  );
}

function Firework({
  x,
  y,
  r,
  color,
}: {
  x: number;
  y: number;
  r: number;
  color: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        className={styles.burst}
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
      >
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${-r * 0.4}V${-r}`}
            transform={`rotate(${i * 30})`}
          />
        ))}
      </g>
    </g>
  );
}

function PartyBand() {
  return (
    <svg
      className={styles.band}
      viewBox="0 0 1200 360"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
    >
      <Firework x={300} y={80} r={52} color="#e8a3c0" />
      <Firework x={905} y={70} r={60} color="#c3a9e8" />
      <Firework x={1090} y={50} r={34} color="#f4c46c" />
      <Firework x={110} y={60} r={36} color="#c3a9e8" />

      <Balloon x={90} y={130} fill={P[0]} />
      <Balloon x={155} y={95} fill={P[2]} />
      <Balloon x={1040} y={130} fill={P[1]} />
      <Balloon x={1115} y={165} fill={P[0]} />

      {/* three-tier cake */}
      <g transform="translate(600 0)">
        <ellipse cy="322" rx="175" ry="15" fill="#c3a9e8" />
        <rect x="-140" y="238" width="280" height="82" rx="14" fill="#eb8fab" />
        <rect x="-103" y="170" width="206" height="72" rx="14" fill="#f4c46c" />
        <rect x="-66" y="112" width="132" height="62" rx="14" fill="#c3a9e8" />
        {[
          [-140, 250, 280],
          [-103, 182, 206],
          [-66, 124, 132],
        ].map(([x, y, w]) => (
          <path
            key={y}
            d={`M${x} ${y}q${w / 16} 24 ${w / 8} 0${`t${w / 8} 0`.repeat(7)}`}
            fill="none"
            stroke="#fff6fa"
            strokeWidth="10"
            strokeLinecap="round"
          />
        ))}
        {[-36, 0, 36].map((x) => (
          <g key={x}>
            <path d={`M${x} 112V78`} stroke="#8d6ac8" strokeWidth="8" />
            <ellipse
              className={styles.twinkle}
              cx={x}
              cy="62"
              rx="7"
              ry="13"
              fill="#f4a23f"
            />
          </g>
        ))}
      </g>

      <Present x={165} y={230} s={1.35} fill="#c3a9e8" />
      <Present x={265} y={262} s={0.9} fill="#eeb0c9" />
      <Present x={885} y={262} s={0.9} fill="#f4c46c" />
      <Present x={960} y={230} s={1.35} fill="#eeb0c9" />

      {/* clinking glasses */}
      <g
        transform="translate(-55 0)"
        fill="#fdf0d5"
        stroke="#d9a441"
        strokeWidth="5"
        strokeLinejoin="round"
      >
        <path
          d="M385 190h46q0 55-23 55t-23-55ZM408 245v65M388 312h40"
          transform="rotate(12 408 250)"
        />
        <path
          d="M445 190h46q0 55-23 55t-23-55ZM468 245v65M448 312h40"
          transform="rotate(-12 468 250)"
        />
      </g>

      {/* party popper */}
      <g transform="translate(795 300)">
        <path d="M0 0L22-75 62-35Z" fill="#8d6ac8" />
        <path
          d="M45-65q5-45 35-55M60-50q35-25 62-8M30-82q-18-35 0-62"
          fill="none"
          stroke="#e8a3c0"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {[
          [52, -100],
          [92, -82],
          [15, -125],
          [105, -128],
          [70, -150],
        ].map(([x, y], i) => (
          <circle
            key={x}
            className={styles.twinkle}
            cx={x}
            cy={y}
            r="6"
            fill={P[i % 3]}
          />
        ))}
      </g>
    </svg>
  );
}

function PartyHat({
  x,
  y,
  turn,
  fill,
}: {
  x: number;
  y: number;
  turn: number;
  fill: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M0-48L34 34H-34Z" fill={fill} />
      <path d="M-17-7L22 6M-28 20L17 34" stroke="#fff" strokeWidth="7" />
      <circle cy="-52" r="10" fill="#f4c46c" />
    </g>
  );
}

function SideDecor({ right = false }: { right?: boolean }) {
  const c = right ? [P[1], P[0], P[2]] : [P[0], P[2], P[1]];
  return (
    <svg
      className={right ? styles.sideRight : styles.sideLeft}
      viewBox="0 0 200 700"
    >
      <Balloon x={55} y={150} fill={c[0]} />
      <Balloon x={125} y={105} fill={c[1]} />
      <Balloon x={105} y={185} fill={c[2]} />
      <Firework x={right ? 70 : 140} y={350} r={38} color={c[1]} />
      <PartyHat
        x={right ? 130 : 65}
        y={420}
        turn={right ? 18 : -18}
        fill={c[2]}
      />
      <path
        d="M30 330q45 20 5 45t10 50M175 440q-40 20-5 45t-10 45"
        fill="none"
        stroke={c[0]}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        className={styles.twinkle}
        d="M150 270l7 17 18 3-13 12 3 18-15-9-16 9 4-18-13-12 18-3ZM40 480l6 14 15 2-11 10 3 15-13-8-13 8 3-15-11-10 15-2Z"
        fill="#f4c46c"
      />
      <Present x={15} y={592} s={1.45} fill={c[2]} />
      <Present x={110} y={620} s={1.1} fill={c[0]} />
      <Present x={45} y={530} s={0.9} fill={c[1]} />
    </svg>
  );
}

function HeroStage() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const theme = THEMES[active];
  const choose = (i: number) => {
    setActive(i);
    setOpen(false);
  };

  return (
    <div className={styles.stage}>
      <Scene />
      <div className={`ct-container ${styles.grid}`}>
        <div>
          <p className={styles.eyebrow}>Made for your special moments</p>
          <h1 id="hero-title" className={styles.headline}>
            Make memories.
            <em>
              Make magic.
              <svg
                viewBox="0 0 220 14"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M3 11Q100 1 217 4" />
              </svg>
            </em>
          </h1>
          <p className={styles.subtitle}>
            Turn life&apos;s happiest moments into beautiful personalized
            celebration websites. Invite, share, and treasure every little
            memory.
          </p>
          <div
            className={styles.chips}
            role="group"
            aria-label="Choose a theme"
          >
            {THEMES.map(({ slug, label, Icon }, i) => (
              <button
                key={slug}
                type="button"
                className={styles.chip}
                aria-pressed={i === active}
                onClick={() => choose(i)}
              >
                <Icon size={16} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <Link
            href={`/explore?occasion=${theme.slug}`}
            className={styles.primary}
          >
            Preview this theme <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className={styles.another}
            onClick={() => choose((active + 1) % THEMES.length)}
          >
            Try another theme <RotateCw size={15} aria-hidden="true" />
          </button>
          <HeroSteps />
        </div>

        <HeroSlider
          active={active}
          total={THEMES.length}
          paused={open}
          onChange={choose}
        >
          <div className={styles.visual}>
            <svg
              className={styles.cardBalloons}
              viewBox="0 0 120 110"
              aria-hidden="true"
            >
              <Balloon x={36} y={58} fill={P[0]} />
              <Balloon x={82} y={46} fill={P[1]} />
            </svg>
            <div className={styles.backCard} aria-hidden="true">
              {theme.back}
            </div>
            <div key={theme.slug} data-card className={styles.card}>
              <p className={styles.invited}>You&apos;re invited to</p>
              <strong>{theme.title}</strong>
              <p className={styles.line}>{theme.line}</p>
              <CakeArt slug={theme.slug} />
              <p className={styles.date} aria-live="polite">
                {open ? theme.venue : theme.date}
              </p>
              <button
                type="button"
                className={styles.open}
                aria-pressed={open}
                onClick={() => setOpen(!open)}
              >
                {open ? "Close invitation" : "Open invitation"}
              </button>
            </div>
            <span className={styles.badge} aria-hidden="true">
              <Heart fill="currentColor" />
            </span>
            <div className={styles.wishes}>
              <span aria-hidden="true">
                <Heart size={16} fill="currentColor" />
              </span>
              <p>
                <b>Guest wishes</b>Collect heartfelt messages
              </p>
            </div>
          </div>
        </HeroSlider>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: schema }}
      />
      <HeroStage />
      <div className={`ct-container ${styles.more}`}>
        <nav aria-label="Shop by occasion" className={styles.links}>
          {OCCASIONS.map(([label, slug]) => (
            <Link key={slug} href={`/explore?occasion=${slug}`}>
              {label}
            </Link>
          ))}
          <Link href="/explore?category=digital-gifts">Digital gifts</Link>
        </nav>
        {FAQS.map(({ question, answer }) => (
          <details key={question} name="hero-faq" className={styles.faq}>
            <summary>
              <h2>{question}</h2>
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
