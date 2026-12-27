import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import wmRaw from "../assets/brand/skinorder-wordmark-nav.svg?raw";
import { HELP_HREF } from "../data/help";
import { EASE } from "../lib/Reveal";
import { useStore } from "../state/store";
import "./footer3.css";

/* The footer: white like the page, on the site's content width (1360px, the page margin either
   side) with one hairline across its top. Only what the footer already had: the letter sign-up,
   the three page links, the help line, photo credits, back to top and the legal line, plus the
   navbar's wordmark to close the page.
   One 12-column grid. Top band: the sign-up across columns 1-6; the links in 7-8 and the help
   line in 9-12. Bottom band: credits, back to top and the legal line on the left, the wordmark
   across the last two columns, its baseline on the legal line's baseline.
   "Ask the Skinorder team" opens the Skin Consult, the same one the header's button opens;
   "Ask a question" shows only once the team's contact exists (HELP_HREF): no placeholder. */

const CREDITS = [
  ["Front portrait", "Andrea Piacquadio"],
  ["Smiling portrait with freckles", "Andrea Piacquadio"],
  ["Profile in low sun", "Nikolina"],
  ["Skin close-up", "nana"],
  ["Water on forearms", "Victoria Rudik"],
  ["Portrait, cheekbone light", "Polina Kovaleva"],
  ["Cheek and jaw", "Valeria Boltneva"],
  ["Gel texture", "Allec Gomes"],
  ["Serum drop", "Jill Burrow"],
  ["Cream texture", "Jocelyn Morales"],
  ["Sunscreen on skin", "Anna Shvets"],
  ["Serum and dropper", "Olha Ruskykh"],
  ["From the counter portrait", "Ron Lach"],
];

const EXPLORE = [
  { href: "#shelf", label: "Shop" },
  { href: "#routine", label: "Routines" },
  { href: "#counter", label: "About" },
];

// the navbar's own wordmark (same drawing and stroke as the logo above), cropped to its letters:
// ascenders to -138, down to the round letters' overshoot (12 below the baseline at 0)
const WM_INNER = wmRaw.slice(
  wmRaw.indexOf(">", wmRaw.indexOf("<svg")) + 1,
  wmRaw.lastIndexOf("</svg>"),
);
const WM_BOX = "-3 -142 811.6 156";

function BigMark() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    // the observer watches the box, not the moving letters: the letters start clipped by it
    <motion.div
      className="sf-mark"
      aria-hidden="true"
      initial="down"
      whileInView="up"
      viewport={{ once: true, amount: 0.5 }}
    >
      <motion.svg
        viewBox={WM_BOX}
        preserveAspectRatio="xMinYMax meet"
        variants={{ down: { y: "62%" }, up: { y: "0%" } }}
        transition={{ duration: 1.4, ease: EASE }}
        dangerouslySetInnerHTML={{
          __html: WM_INNER.replaceAll("so-wm-", `so-wm-f${uid}-`),
        }}
      />
    </motion.div>
  );
}

export function Footer3() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "done">("idle");
  const [credits, setCredits] = useState(false);
  const { openConsult } = useStore();
  // after joining, keyboard focus moves to the thank-you line (the form it was on is gone)
  const doneRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state === "done") doneRef.current?.focus();
  }, [state]);

  return (
    <footer className="sf">
      <div className="sf-in">
        {/* top band: the sign-up in columns 1-6; the links in 7-8, the help line in 9-12 */}
        <div className="sf-top">
          <div className="sf-sign">
            <h2 className="sf-title">Letters, now and then</h2>
            {state === "done" ? (
              <p className="sf-done" role="status" tabIndex={-1} ref={doneRef}>
                Thank you. You're on the list (demo, nothing is sent).
              </p>
            ) : (
              <form
                className="sf-form"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  setState(
                    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "done" : "error",
                  );
                }}
              >
                <label className="sr-only" htmlFor="sf-email">
                  Email address
                </label>
                <div className="sf-field">
                  <input
                    id="sf-email"
                    type="email"
                    placeholder="Email address"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (state === "error") setState("idle");
                    }}
                    aria-invalid={state === "error"}
                    aria-describedby="sf-email-note"
                  />
                  <button className="sf-join" type="submit">
                    Join the list <span aria-hidden="true">→</span>
                  </button>
                </div>
                <p
                  id="sf-email-note"
                  className={"sf-note" + (state === "error" ? " is-err" : "")}
                >
                  {state === "error"
                    ? "Please enter an email address like name@example.com."
                    : ""}
                </p>
              </form>
            )}
          </div>

          <div className="sf-cols">
            <nav className="sf-col" aria-label="Footer">
              <ul>
                {EXPLORE.map((l) => (
                  <li key={l.href}>
                    <a href={l.href}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="sf-col sf-help" id="help">
              <p className="sf-ask">
                Not sure which routine is yours?{" "}
                <button
                  type="button"
                  className="sf-ask-go"
                  onClick={() => openConsult()}
                >
                  Ask the Skinorder team.
                </button>
              </p>
              {/* the way to ask appears once the team's contact is set (data/help.ts) */}
              {HELP_HREF && (
                <a className="sf-cta" href={HELP_HREF}>
                  Ask a question <span aria-hidden="true">→</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* the credits open into the quiet space between the two bands */}
        <AnimatePresence initial={false}>
          {credits && (
            <motion.div
              id="sf-credits"
              className="sf-credits"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <ul>
                {CREDITS.map(([w, who]) => (
                  <li key={w}>
                    {who} <span>· {w}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* bottom band: the legal line on the left; the wordmark across the last two columns */}
        <div className="sf-end">
          <div className="sf-legal">
            <p className="sf-small">
              <button
                type="button"
                aria-expanded={credits}
                aria-controls="sf-credits"
                onClick={() => setCredits((c) => !c)}
              >
                Photo credits
              </button>
              <a href="#top">Back to top ↑</a>
            </p>
            <p className="sf-copy">
              © Skinorder 2026 · A concept store. Nothing is for sale; reviews
              are illustrative.
            </p>
          </div>
          <BigMark />
        </div>
      </div>
    </footer>
  );
}
