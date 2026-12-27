"use client";

import React, { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import {
  ENQUIRY_OCCASIONS,
  enquirySubmissionSchema,
  type EnquirySubmissionValues,
} from "@/lib/enquiry/validators";
import styles from "./EnquiryForm.module.css";

export interface SubmittedEnquiryInfo {
  enquiryNumber: string;
  email: string;
  occasion: string;
}

interface EnquiryFormProps {
  /** Optional callback triggered immediately after a successful submission (e.g. closing the popup). */
  onSubmitted?: (info: SubmittedEnquiryInfo) => void;
  /** When true, hides the inline success view because the parent handles confirmation display. */
  hideInlineSuccess?: boolean;
}

export function EnquiryForm({
  onSubmitted,
  hideInlineSuccess = false,
}: EnquiryFormProps) {
  const uid = useId();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedEnquiryInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquirySubmissionValues>({
    resolver: zodResolver(enquirySubmissionSchema),
    defaultValues: {
      name: "",
      email: "",
      number: "",
      occasion: ENQUIRY_OCCASIONS[0],
    },
  });

  async function onSubmit(values: EnquirySubmissionValues) {
    setServerError(null);
    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as {
        enquiryNumber?: string;
        error?: string;
      };

      if (!response.ok || !payload.enquiryNumber) {
        setServerError(
          payload.error ?? "Unable to submit your enquiry right now. Please try again."
        );
        return;
      }

      const info: SubmittedEnquiryInfo = {
        enquiryNumber: payload.enquiryNumber,
        email: values.email,
        occasion: values.occasion,
      };
      setCopied(false);
      if (hideInlineSuccess) {
        reset();
      } else {
        setSubmitted(info);
      }
      onSubmitted?.(info);
    } catch {
      setServerError("Network error while submitting your enquiry. Please try again.");
    }
  }

  async function copyEnquiryNumber() {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(submitted.enquiryNumber);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function handleReset() {
    setSubmitted(null);
    setServerError(null);
    setCopied(false);
    reset({
      name: "",
      email: "",
      number: "",
      occasion: ENQUIRY_OCCASIONS[0],
    });
  }

  return (
    <AnimatePresence mode="wait">
      {submitted && !hideInlineSuccess ? (
        <motion.div
          key="submitted"
          className={styles.successCard}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.35 }}
        >
          <div className={styles.successIconWrap}>
            <CheckCircleRoundedIcon fontSize="large" />
          </div>
          <h3 className={styles.successTitle}>Enquiry Submitted!</h3>
          <p className={styles.successText}>
            Thank you for enquiring about <strong>{submitted.occasion}</strong>.
            We&apos;ve sent an acknowledgement email to <strong>{submitted.email}</strong>{" "}
            and our team is preparing your custom proposal.
          </p>
          <div className={styles.refBox}>
            <div>
              <div className={styles.refLabel}>Your Enquiry Number</div>
              <div className={styles.refValue}>{submitted.enquiryNumber}</div>
            </div>
            <button
              type="button"
              className={styles.copyBtn}
              onClick={() => void copyEnquiryNumber()}
            >
              <ContentCopyRoundedIcon fontSize="inherit" />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <button type="button" className={styles.resetBtn} onClick={handleReset}>
            Submit Another Enquiry
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          className={styles.form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {serverError && (
            <div className={styles.serverError} role="alert">
              {serverError}
            </div>
          )}

          <div className={styles.formRow}>
            <div className={styles.field}>
              <label htmlFor={`${uid}-name`} className={styles.label}>
                Name *
              </label>
              <input
                id={`${uid}-name`}
                type="text"
                placeholder="e.g. Ananya Verma"
                className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name && (
                <span className={styles.errorText}>{errors.name.message}</span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-number`} className={styles.label}>
                Number *
              </label>
              <input
                id={`${uid}-number`}
                type="tel"
                placeholder="+91 98765 43210"
                className={`${styles.input} ${errors.number ? styles.inputError : ""}`}
                aria-invalid={Boolean(errors.number)}
                {...register("number")}
              />
              {errors.number && (
                <span className={styles.errorText}>{errors.number.message}</span>
              )}
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.field}>
              <label htmlFor={`${uid}-email`} className={styles.label}>
                Email *
              </label>
              <input
                id={`${uid}-email`}
                type="email"
                placeholder="you@example.com"
                className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email && (
                <span className={styles.errorText}>{errors.email.message}</span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-occasion`} className={styles.label}>
                Occasion *
              </label>
              <select
                id={`${uid}-occasion`}
                className={`${styles.select} ${errors.occasion ? styles.inputError : ""}`}
                aria-invalid={Boolean(errors.occasion)}
                {...register("occasion")}
              >
                {ENQUIRY_OCCASIONS.map((occasion) => (
                  <option key={occasion} value={occasion}>
                    {occasion}
                  </option>
                ))}
              </select>
              {errors.occasion && (
                <span className={styles.errorText}>{errors.occasion.message}</span>
              )}
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
            <SendRoundedIcon fontSize="small" />
            {isSubmitting ? "Submitting Enquiry..." : "Submit Enquiry"}
          </button>

        </motion.form>
      )}
    </AnimatePresence>
  );
}
