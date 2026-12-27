"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { EnquiryForm, type SubmittedEnquiryInfo } from "./EnquiryForm";
import styles from "./EnquiryPopup.module.css";

const EXCLUDED_PATH_PREFIXES = [
  "/admin",
  "/login",
  "/register",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/checkout",
  "/payment",
  "/payments",
  "/enquiry",
];

function isExcludedPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return EXCLUDED_PATH_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(`${prefix}/`)
  );
}

interface EnquiryPopupContextValue {
  isOpen: boolean;
  openPopup: () => void;
  closePopup: () => void;
}

const EnquiryPopupContext = createContext<EnquiryPopupContextValue>({
  isOpen: false,
  openPopup: () => {},
  closePopup: () => {},
});

export function useEnquiryPopup() {
  return useContext(EnquiryPopupContext);
}

interface EnquiryPopupProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: (info: SubmittedEnquiryInfo) => void;
}

export function EnquiryPopup({ open, onClose, onSubmitted }: EnquiryPopupProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Enquiry Form"
            className={styles.dialog}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.topBar}>
              <div className={styles.topBarLeft}>
                <span className={styles.sparkleBadge} aria-hidden="true">
                  <AutoAwesomeRoundedIcon fontSize="small" />
                </span>
                <span className={styles.topBarText}>Enquiry Form</span>
              </div>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={onClose}
                aria-label="Close enquiry popup"
              >
                <CloseRoundedIcon fontSize="small" />
              </button>
            </div>

            <div className={styles.scrollBody}>
              <EnquiryForm onSubmitted={onSubmitted} hideInlineSuccess />
            </div>

            <div className={styles.bottomBar}>
              <button
                type="button"
                className={styles.bottomLaterBtn}
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ProviderProps {
  children: React.ReactNode;
}

export function EnquiryPopupProvider({ children }: ProviderProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [thankYou, setThankYou] = useState<SubmittedEnquiryInfo | null>(null);

  const openPopup = useCallback(() => {
    if (pathname === "/enquiry") {
      const formEl = document.getElementById("enquiry-form");
      if (formEl) {
        formEl.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    setThankYou(null);
    setIsOpen(true);
  }, [pathname]);

  const closePopup = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSubmitted = useCallback((info: SubmittedEnquiryInfo) => {
    setIsOpen(false);
    setThankYou(info);
  }, []);

  // Open immediately on public routes; intentionally do not persist dismissal.
  useEffect(() => {
    if (isExcludedPath(pathname)) {
      setIsOpen(false);
      return;
    }

    setIsOpen(true);
  }, [pathname]);

  return (
    <EnquiryPopupContext.Provider value={{ isOpen, openPopup, closePopup }}>
      {children}

      <EnquiryPopup
        open={isOpen}
        onClose={closePopup}
        onSubmitted={handleSubmitted}
      />

      <AnimatePresence>
        {thankYou && (
          <motion.div
            className={styles.thankYouBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setThankYou(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Enquiry submitted confirmation"
              className={styles.thankYouCard}
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.thankYouIcon}>
                <CheckCircleRoundedIcon fontSize="large" />
              </div>
              <h2 className={styles.thankYouTitle}>Thank You!</h2>
              <p className={styles.thankYouText}>
                We&apos;ve received your enquiry for{" "}
                <strong>{thankYou.occasion}</strong> and sent a confirmation email to{" "}
                <strong>{thankYou.email}</strong>. Our team will get back to you
                shortly!
              </p>
              <div className={styles.thankYouRef}>{thankYou.enquiryNumber}</div>
              <button
                type="button"
                className={styles.thankYouBtn}
                onClick={() => setThankYou(null)}
              >
                Continue Exploring
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </EnquiryPopupContext.Provider>
  );
}
