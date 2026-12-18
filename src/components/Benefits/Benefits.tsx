import React from "react";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import BoltIcon from "@mui/icons-material/Bolt";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import styles from "./Benefits.module.css";

const BENEFIT_ITEMS = [
  {
    title: "Premium",
    subtitle: "Digital Products",
    icon: "crown",
  },
  {
    title: "Instant Access",
    subtitle: "After Purchase",
    icon: "bolt",
  },
  {
    title: "Secure & Reliable",
    subtitle: "Payments",
    icon: "shield",
  },
  {
    title: "Dedicated Support",
    subtitle: "Always Here",
    icon: "support",
  },
] as const;

export function Benefits() {
  return (
    <section className={styles.wrapper} aria-label="Platform benefits">
      <div className="ct-container">
        <div className={styles.bar}>
          {BENEFIT_ITEMS.map((item, idx) => (
            <React.Fragment key={item.title}>
              <div className={styles.item}>
                <span
                  className={`${styles.iconWrap} ${
                    item.icon === "crown" || item.icon === "bolt"
                      ? styles.iconGold
                      : styles.iconPurple
                  }`}
                >
                  {item.icon === "crown" && <WorkspacePremiumIcon />}
                  {item.icon === "bolt" && <BoltIcon />}
                  {item.icon === "shield" && <VerifiedUserIcon />}
                  {item.icon === "support" && <SupportAgentIcon />}
                </span>
                <div className={styles.textWrap}>
                  <span className={styles.title}>{item.title}</span>
                  <span className={styles.subtitle}>{item.subtitle}</span>
                </div>
              </div>
              {idx < BENEFIT_ITEMS.length - 1 && (
                <span className={styles.divider} aria-hidden="true" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
