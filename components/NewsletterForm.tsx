"use client";

import { useState } from "react";
import { Honeypot, Turnstile, turnstileEnabled } from "@/components/SpamGuard";

interface NewsletterFormProps {
  className?: string;
  firstNamePlaceholder?: string;
  emailPlaceholder?: string;
  buttonText?: string;
  /** "center" for the footer; "left" lines the form up with the text on /newsletter. */
  align?: "center" | "left";
}

/**
 * The newsletter sign-up form, used in the footer and on /newsletter.
 * First name is optional: when given, the welcome email greets them by name.
 * The wording comes from the admin (Site settings, and the Newsletter page).
 */
export default function NewsletterForm({
  className = "",
  firstNamePlaceholder = "First Name (optional)",
  emailPlaceholder = "Email Address",
  buttonText = "SUBSCRIBE",
  align = "center",
}: NewsletterFormProps) {
  const left = align === "left";
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [succeeded, setSucceeded] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [token, setToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      setMessage("Please enter your email address");
      return;
    }

    if (turnstileEnabled && !token) {
      setMessage("Just a moment, still checking you're not a bot. Please try again in a few seconds.");
      return;
    }

    setLoading(true);
    setMessage("");
    setSucceeded(false);

    try {
      const response = await fetch("/api/suscribe-newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, firstName, website, turnstileToken: token }),
      });

      const data = await response.json();

      if (data.success) {
        setSucceeded(true);
        setMessage(
          data.alreadySubscribed
            ? "You're already subscribed. Thank you!"
            : "Successfully subscribed! Thank you for joining our newsletter."
        );
        setEmail("");
        setFirstName("");
      } else {
        setMessage(data.error || "Failed to subscribe. Please try again.");
      }
    } catch {
      setMessage("An error occurred. Please try again.");
    } finally {
      setLoading(false);
      // Each token works once, so get a fresh one for the next attempt.
      setTurnstileKey((key) => key + 1);
    }
  };

  return (
    <div className={`flex flex-col ${left ? "items-stretch" : "items-center"} ${className}`}>
      <form
        onSubmit={handleSubmit}
        className={`flex w-full flex-col items-stretch gap-5 sm:flex-row sm:items-center ${left ? "" : "sm:w-auto"}`}
      >
        <input
          type="text"
          name="firstName"
          autoComplete="given-name"
          aria-label="First name (optional)"
          placeholder={firstNamePlaceholder}
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          disabled={loading}
          maxLength={50}
          className={`w-full bg-white p-2 focus:outline-none disabled:opacity-50 ${left ? "sm:min-w-0 sm:flex-1" : "sm:w-52"}`}
        />
        <input
          type="email"
          name="email"
          autoComplete="email"
          aria-label="Email address"
          placeholder={emailPlaceholder}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
          className={`w-full bg-white p-2 focus:outline-none disabled:opacity-50 ${left ? "sm:min-w-0 sm:flex-[1.4]" : "sm:w-72"}`}
        />
        <Honeypot value={website} onChange={setWebsite} />
        <button
          type="submit"
          disabled={loading}
          className="py-2 px-4 bg-primary text-background uppercase cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "SUBSCRIBING..." : buttonText}
        </button>
      </form>

      <Turnstile action="newsletter" resetKey={turnstileKey} onToken={setToken} className={`mt-6 ${left ? "!justify-start" : ""}`} />

      {message && (
        <p role="status" className={`mt-4 text-sm ${left ? "text-left" : "text-center"} ${succeeded ? "text-secondary" : "text-red-600"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
