"use client";

import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import FavoriteIcon from "@mui/icons-material/Favorite";
import EventIcon from "@mui/icons-material/Event";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import QuizOutlinedIcon from "@mui/icons-material/QuizOutlined";
import CelebrationIcon from "@mui/icons-material/Celebration";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { CELEBRATION_THEMES } from "@/config/catalog-data";
import type { CelebrationCustomData } from "@/types";
import styles from "./CelebrationExperienceRenderer.module.css";

export interface RenderedWish {
  id: string;
  authorName: string;
  message: string;
  cardTheme?: string | null;
  createdAt?: string;
}

export interface RenderedMedia {
  id: string;
  type: "IMAGE" | "VIDEO" | "AUDIO";
  url: string;
  caption?: string | null;
}

export interface RenderedLeaderboardEntry {
  name: string;
  score: number;
}

interface Props {
  celebrationId: string;
  title: string;
  occasionType: string;
  themeKey: string;
  eventDate?: string | null;
  venue?: string | null;
  passcode?: string | null;
  customData: CelebrationCustomData;
  initialWishes?: RenderedWish[];
  initialMedia?: RenderedMedia[];
  initialLeaderboard?: RenderedLeaderboardEntry[];
  isDemoMode?: boolean;
}

export function CelebrationExperienceRenderer({
  celebrationId,
  title,
  occasionType,
  themeKey,
  eventDate,
  venue,
  passcode,
  customData,
  initialWishes = [],
  initialMedia = [],
  initialLeaderboard = [],
  isDemoMode = false,
}: Props) {
  const theme =
    CELEBRATION_THEMES.find((t) => t.key === themeKey) ?? CELEBRATION_THEMES[0];

  const [unlocked, setUnlocked] = useState(!passcode);
  const [passInput, setPassInput] = useState("");
  const [passError, setPassError] = useState("");

  // Countdown state
  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const targetStr = eventDate || customData.eventDate;
    if (!targetStr) return;
    const targetTime = new Date(targetStr).getTime();
    if (Number.isNaN(targetTime)) return;

    function tick() {
      const diff = Math.max(0, targetTime - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [eventDate, customData.eventDate]);

  // Wishes
  const [wishes, setWishes] = useState<RenderedWish[]>(initialWishes);
  const [wishName, setWishName] = useState("");
  const [wishMessage, setWishMessage] = useState("");
  const [wishStatus, setWishStatus] = useState("");

  // RSVP
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpEmail, setRsvpEmail] = useState("");
  const [rsvpStatusVal, setRsvpStatusVal] = useState<"ATTENDING" | "MAYBE" | "DECLINED">(
    "ATTENDING"
  );
  const [rsvpGuests, setRsvpGuests] = useState(1);
  const [rsvpFeedback, setRsvpFeedback] = useState("");

  // Media gallery
  const [mediaList, setMediaList] = useState<RenderedMedia[]>(initialMedia);
  const [uploading, setUploading] = useState(false);
  const [mediaCaption, setMediaCaption] = useState("");
  const [uploadFeedback, setUploadFeedback] = useState("");

  // Interactive Quiz
  const questions = customData.quizQuestions ?? [];
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [leaderboard, setLeaderboard] =
    useState<RenderedLeaderboardEntry[]>(initialLeaderboard);
  const [scoreSaved, setScoreSaved] = useState(false);

  // Registry claimed items
  const [claimedRegistry, setClaimedRegistry] = useState<string[]>([]);

  function launchConfetti() {
    try {
      confetti({
        particleCount: 65,
        spread: 70,
        origin: { y: 0.65 },
        colors: ["#5A126F", "#D84B8C", "#E5BC5B", "#FFFFFF"],
      });
    } catch {
      // ignore in headless
    }
  }

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (passInput.trim() === passcode) {
      setUnlocked(true);
      setPassError("");
      launchConfetti();
    } else {
      setPassError("Incorrect celebration passcode.");
    }
  }

  async function handleWishSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!wishName.trim() || !wishMessage.trim()) return;
    setWishStatus("Sending...");

    if (isDemoMode) {
      setWishes((prev) => [
        {
          id: `demo-w-${Date.now()}`,
          authorName: wishName.trim(),
          message: wishMessage.trim(),
          cardTheme: "blush-gold",
        },
        ...prev,
      ]);
      setWishName("");
      setWishMessage("");
      setWishStatus("Wish added to preview!");
      launchConfetti();
      return;
    }

    const res = await fetch(`/api/celebrations/${celebrationId}/wishes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorName: wishName.trim(),
        message: wishMessage.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok && data.wish) {
      setWishes((prev) => [data.wish, ...prev]);
      setWishName("");
      setWishMessage("");
      setWishStatus("Thank you! Your wish has been added.");
      launchConfetti();
    } else {
      setWishStatus(data.error ?? "Unable to send wish.");
    }
  }

  async function handleRsvpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpName.trim() || !rsvpEmail.trim()) return;
    setRsvpFeedback("Saving RSVP...");

    if (isDemoMode) {
      setRsvpFeedback(`Preview RSVP recorded for ${rsvpName} (${rsvpStatusVal}).`);
      launchConfetti();
      return;
    }

    const res = await fetch(`/api/celebrations/${celebrationId}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestName: rsvpName.trim(),
        guestEmail: rsvpEmail.trim(),
        attendingStatus: rsvpStatusVal,
        guestCount: rsvpGuests,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRsvpFeedback("RSVP confirmed! We cannot wait to celebrate with you.");
      setRsvpName("");
      setRsvpEmail("");
      launchConfetti();
    } else {
      setRsvpFeedback(data.error ?? "Unable to record RSVP.");
    }
  }

  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isDemoMode) {
      const localUrl = URL.createObjectURL(file);
      setMediaList((prev) => [
        {
          id: `demo-m-${Date.now()}`,
          type: file.type.startsWith("video/") ? "VIDEO" : "IMAGE",
          url: localUrl,
          caption: mediaCaption || file.name,
        },
        ...prev,
      ]);
      setUploadFeedback("Photo added to live preview!");
      return;
    }

    setUploading(true);
    setUploadFeedback("Uploading memory...");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("caption", mediaCaption);

    try {
      const res = await fetch(`/api/celebrations/${celebrationId}/media`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.media) {
        setMediaList((prev) => [data.media, ...prev]);
        setMediaCaption("");
        setUploadFeedback("Memory uploaded!");
        launchConfetti();
      } else {
        setUploadFeedback(data.error ?? "Upload failed");
      }
    } catch {
      setUploadFeedback("Upload error");
    } finally {
      setUploading(false);
    }
  }

  function handleAnswerQuiz(selectedIdx: number) {
    const current = questions[quizIdx];
    if (!current) return;
    const nextScore =
      selectedIdx === current.correctIndex ? quizScore + 100 : quizScore;
    setQuizScore(nextScore);

    if (quizIdx + 1 >= questions.length) {
      setQuizDone(true);
      if (nextScore > 0) launchConfetti();
    } else {
      setQuizIdx((prev) => prev + 1);
    }
  }

  async function handleSaveScore(e: React.FormEvent) {
    e.preventDefault();
    if (!playerName.trim()) return;
    if (isDemoMode) {
      setLeaderboard((prev) =>
        [...prev, { name: playerName.trim(), score: quizScore }].sort(
          (a, b) => b.score - a.score
        )
      );
      setScoreSaved(true);
      return;
    }

    const res = await fetch(`/api/celebrations/${celebrationId}/games`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerName: playerName.trim(), score: quizScore }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.leaderboard)) {
      setLeaderboard(data.leaderboard);
      setScoreSaved(true);
    }
  }

  if (!unlocked) {
    return (
      <div className={styles.lockBox}>
        <LockOutlinedIcon className={styles.lockIcon} />
        <h2 className={styles.lockTitle}>Private Celebration</h2>
        <p className={styles.lockDesc}>
          Enter the celebration passcode shared by your host to unlock this experience.
        </p>
        <form onSubmit={handleUnlock} className={styles.lockForm}>
          <input
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder="Enter passcode"
            className={styles.input}
          />
          <button type="submit" className={styles.primaryBtn}>
            Unlock Experience
          </button>
        </form>
        {passError && <p className={styles.errorText}>{passError}</p>}
      </div>
    );
  }

  const themeClass =
    theme.key === "blush-romance"
      ? styles.themeBlush
      : theme.key === "ivory-gold"
      ? styles.themeIvory
      : theme.key === "midnight-plum"
      ? styles.themeMidnight
      : styles.themeLavender;

  return (
    <div className={`${styles.root} ${themeClass}`}>
      {/* Celebration Hero Header */}
      <motion.div
        className={styles.heroCard}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <span className={styles.occasionPill}>
          <AutoAwesomeIcon fontSize="small" />
          <span>{occasionType}</span>
          {isDemoMode && <strong> · Interactive Preview</strong>}
        </span>

        <h1 className={styles.heroTitle}>{customData.headline || title}</h1>
        {customData.subheadline && (
          <p className={styles.heroSub}>{customData.subheadline}</p>
        )}

        <div className={styles.metaBar}>
          {(eventDate || customData.eventDate) && (
            <span className={styles.metaChip}>
              <EventIcon fontSize="small" />
              <span>
                {new Date(eventDate || customData.eventDate || "").toLocaleDateString(
                  "en-IN",
                  { day: "numeric", month: "long", year: "numeric" }
                )}
                {customData.eventTime ? ` · ${customData.eventTime}` : ""}
              </span>
            </span>
          )}
          {(venue || customData.venue) && (
            <span className={styles.metaChip}>
              <LocationOnOutlinedIcon fontSize="small" />
              <span>{venue || customData.venue}</span>
            </span>
          )}
        </div>

        {/* Live Countdown */}
        {customData.enableCountdown !== false && (eventDate || customData.eventDate) && (
          <div className={styles.countdownRow}>
            {[
              { label: "Days", value: countdown.days },
              { label: "Hours", value: countdown.hours },
              { label: "Mins", value: countdown.minutes },
              { label: "Secs", value: countdown.seconds },
            ].map((unit) => (
              <div key={unit.label} className={styles.countBox}>
                <span className={styles.countNum}>
                  {String(unit.value).padStart(2, "0")}
                </span>
                <span className={styles.countLabel}>{unit.label}</span>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={launchConfetti}
          className={styles.confettiBtn}
        >
          <CelebrationIcon fontSize="small" />
          <span>Send Celebration Sparkles</span>
        </button>
      </motion.div>

      {/* Heartfelt Welcome Note */}
      {customData.loveMessage && (
        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <FavoriteIcon className={styles.sectionIcon} />
            <h2 className={styles.sectionTitle}>A Note From Us</h2>
          </div>
          <p className={styles.loveMessage}>{customData.loveMessage}</p>
          {customData.senderName && (
            <p className={styles.signature}>— {customData.senderName}</p>
          )}
        </section>
      )}

      {/* Story Timeline */}
      {Array.isArray(customData.storyMilestones) &&
        customData.storyMilestones.length > 0 && (
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>Our Journey &amp; Milestones</h2>
            <div className={styles.timeline}>
              {customData.storyMilestones.map((m, idx) => (
                <div key={`${m.year}-${idx}`} className={styles.timelineItem}>
                  <span className={styles.timelineYear}>{m.year}</span>
                  <div>
                    <h3 className={styles.timelineTitle}>{m.title}</h3>
                    <p className={styles.timelineDesc}>{m.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

      {/* Shared Photo & Video Memory Gallery */}
      <section className={styles.sectionCard}>
        <div className={styles.sectionHead}>
          <PhotoLibraryOutlinedIcon className={styles.sectionIcon} />
          <h2 className={styles.sectionTitle}>Shared Photo &amp; Memory Vault</h2>
        </div>

        <div className={styles.uploadRow}>
          <input
            type="text"
            value={mediaCaption}
            onChange={(e) => setMediaCaption(e.target.value)}
            placeholder="Add a caption for your memory..."
            className={styles.input}
          />
          <label className={styles.uploadLabel}>
            <span>{uploading ? "Uploading..." : "Upload Photo / Video"}</span>
            <input
              type="file"
              accept="image/*,video/*"
              onChange={handleMediaUpload}
              disabled={uploading}
              className={styles.hiddenFile}
            />
          </label>
        </div>
        {uploadFeedback && <p className={styles.feedbackText}>{uploadFeedback}</p>}

        <div className={styles.mediaGrid}>
          {mediaList.length === 0 ? (
            <p className={styles.emptyNote}>
              Be the first guest to upload a favorite celebration snapshot!
            </p>
          ) : (
            mediaList.map((m) => (
              <figure key={m.id} className={styles.mediaTile}>
                {m.type === "VIDEO" ? (
                  <video src={m.url} controls className={styles.mediaEl} />
                ) : (
                  <img src={m.url} alt={m.caption || "Memory"} className={styles.mediaEl} />
                )}
                {m.caption && <figcaption className={styles.caption}>{m.caption}</figcaption>}
              </figure>
            ))
          )}
        </div>
      </section>

      {/* Interactive Quiz & Leaderboard */}
      {customData.enableQuiz !== false && questions.length > 0 && (
        <section className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <QuizOutlinedIcon className={styles.sectionIcon} />
            <h2 className={styles.sectionTitle}>Interactive Celebration Quiz</h2>
          </div>

          <div className={styles.quizLayout}>
            <div className={styles.quizBox}>
              {!quizDone ? (
                <>
                  <div className={styles.quizProgress}>
                    Question {quizIdx + 1} of {questions.length} · Score: {quizScore}
                  </div>
                  <h3 className={styles.quizQuestion}>
                    {questions[quizIdx]?.question}
                  </h3>
                  <div className={styles.quizOptions}>
                    {questions[quizIdx]?.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswerQuiz(idx)}
                        className={styles.quizOptionBtn}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className={styles.quizFinished}>
                  <h3>You Scored {quizScore} / {questions.length * 100}!</h3>
                  {!scoreSaved ? (
                    <form onSubmit={handleSaveScore} className={styles.scoreForm}>
                      <input
                        type="text"
                        required
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="Enter your name for the leaderboard"
                        className={styles.input}
                      />
                      <button type="submit" className={styles.primaryBtn}>
                        Save Score
                      </button>
                    </form>
                  ) : (
                    <p className={styles.feedbackText}>Score added to leaderboard!</p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setQuizIdx(0);
                      setQuizScore(0);
                      setQuizDone(false);
                      setScoreSaved(false);
                    }}
                    className={styles.secondaryBtn}
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>

            <div className={styles.leaderboardBox}>
              <h3 className={styles.subHeading}>Top Guest Scores</h3>
              {leaderboard.length === 0 ? (
                <p className={styles.emptyNote}>Play the quiz to claim #1!</p>
              ) : (
                <ul className={styles.boardList}>
                  {leaderboard.slice(0, 5).map((entry, idx) => (
                    <li key={`${entry.name}-${idx}`} className={styles.boardRow}>
                      <span>
                        #{idx + 1} {entry.name}
                      </span>
                      <strong>{entry.score} pts</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Digital Gift Registry */}
      {customData.enableRegistry &&
        Array.isArray(customData.registryItems) &&
        customData.registryItems.length > 0 && (
          <section className={styles.sectionCard}>
            <div className={styles.sectionHead}>
              <CardGiftcardIcon className={styles.sectionIcon} />
              <h2 className={styles.sectionTitle}>Celebration Gift Registry</h2>
            </div>
            <div className={styles.registryGrid}>
              {customData.registryItems.map((item) => {
                const isClaimed =
                  Boolean(item.claimedBy) || claimedRegistry.includes(item.id);
                return (
                  <div key={item.id} className={styles.registryCard}>
                    <div>
                      <h3 className={styles.registryTitle}>{item.title}</h3>
                      <span className={styles.registryPrice}>{item.price}</span>
                    </div>
                    <button
                      type="button"
                      disabled={isClaimed}
                      onClick={() => {
                        setClaimedRegistry((prev) => [...prev, item.id]);
                        launchConfetti();
                      }}
                      className={isClaimed ? styles.claimedBtn : styles.primaryBtn}
                    >
                      {isClaimed ? "Gifted ✓" : "Reserve Gift"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      {/* Two-Column Guestbook Wishes + RSVP */}
      <div className={styles.twoCol}>
        {customData.enableGuestbook !== false && (
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>Digital Guestbook &amp; Wishes</h2>
            <form onSubmit={handleWishSubmit} className={styles.stackForm}>
              <input
                type="text"
                required
                value={wishName}
                onChange={(e) => setWishName(e.target.value)}
                placeholder="Your Name"
                className={styles.input}
              />
              <textarea
                required
                rows={3}
                value={wishMessage}
                onChange={(e) => setWishMessage(e.target.value)}
                placeholder="Write a warm blessing or memory..."
                className={styles.textarea}
              />
              <button type="submit" className={styles.primaryBtn}>
                Post Wish
              </button>
              {wishStatus && <p className={styles.feedbackText}>{wishStatus}</p>}
            </form>

            <div className={styles.wishesList}>
              {wishes.map((w) => (
                <article key={w.id} className={styles.wishCard}>
                  <p className={styles.wishBody}>&ldquo;{w.message}&rdquo;</p>
                  <span className={styles.wishAuthor}>— {w.authorName}</span>
                </article>
              ))}
            </div>
          </section>
        )}

        {customData.enableRsvp !== false && (
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>Confirm Your RSVP</h2>
            <form onSubmit={handleRsvpSubmit} className={styles.stackForm}>
              <input
                type="text"
                required
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Guest Full Name"
                className={styles.input}
              />
              <input
                type="email"
                required
                value={rsvpEmail}
                onChange={(e) => setRsvpEmail(e.target.value)}
                placeholder="Email Address"
                className={styles.input}
              />
              <div className={styles.inlineRow}>
                <select
                  value={rsvpStatusVal}
                  onChange={(e) =>
                    setRsvpStatusVal(
                      e.target.value as "ATTENDING" | "MAYBE" | "DECLINED"
                    )
                  }
                  className={styles.input}
                >
                  <option value="ATTENDING">Joyfully Attending</option>
                  <option value="MAYBE">Tentative / Maybe</option>
                  <option value="DECLINED">Regretfully Decline</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={rsvpGuests}
                  onChange={(e) => setRsvpGuests(Number(e.target.value))}
                  aria-label="Number of guests"
                  className={styles.input}
                />
              </div>
              <button type="submit" className={styles.primaryBtn}>
                Confirm Attendance
              </button>
              {rsvpFeedback && (
                <p className={styles.feedbackText}>{rsvpFeedback}</p>
              )}
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
