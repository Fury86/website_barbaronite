"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "bb_cookies";
const EVENT = "bb:cookies";
const MAX_AGE = 180 * 24 * 60 * 60 * 1000; // питаме отново след 6 месеца

type Choice = "granted" | "denied";
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };
type W = Window & { clarity?: ClarityFn };

function readChoice(): Choice | null {
  try {
    const { choice, at } = JSON.parse(localStorage.getItem(KEY) || "{}");
    if ((choice === "granted" || choice === "denied") && Date.now() - at < MAX_AGE) return choice;
  } catch { /* няма достъп до localStorage – питаме */ }
  return null;
}

/** Clarity се зарежда едва след „Приемам“. Рекламните бисквитки остават изключени. */
function loadClarity(id: string) {
  const w = window as W;
  if (w.clarity) return;
  const fn: ClarityFn = (...args) => { (fn.q = fn.q || []).push(args); };
  w.clarity = fn;
  fn("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${id}`;
  document.head.appendChild(s);
}

function clearClarityCookies() {
  const root = location.hostname.split(".").slice(-2).join(".");
  for (const name of ["_clck", "_clsk"]) {
    for (const domain of ["", `; domain=${location.hostname}`, `; domain=.${root}`]) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

export function CookieConsent({ clarityId }: { clarityId: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const choice = readChoice();
    if (choice === "granted") loadClarity(clarityId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- изборът е само в браузъра
    if (!choice) setOpen(true);
    const show = () => setOpen(true);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, [clarityId]);

  function decide(choice: Choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() })); } catch { /* без запис питаме пак следващия път */ }
    setOpen(false);
    const w = window as W;
    if (choice === "granted") return loadClarity(clarityId);
    if (w.clarity) {
      // оттеглено съгласие: спираме записа, чистим бисквитките и презареждаме без Clarity
      w.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
      clearClarityCookies();
      location.reload();
    }
  }

  if (!open) return null;
  return (
    <section className="bb-cookies" role="dialog" aria-label="Бисквитки">
      <p>
        С ваше съгласие ползваме Microsoft Clarity, за да виждаме кои страници се отварят и къде се кликва. Без съгласие сайтът работи по същия начин. <Link href="/poveritelnost">Научете повече</Link>
      </p>
      <div className="actions">
        <button type="button" onClick={() => decide("denied")}>Отказвам</button>
        <button type="button" onClick={() => decide("granted")}>Приемам</button>
      </div>
    </section>
  );
}

export function CookieSettingsButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(EVENT))}>Настройки за бисквитки</button>;
}

/** В панела има лични данни: ако посетителят е дошъл от сайта с включен Clarity, презареждаме без него. */
export function NoTracking() {
  useEffect(() => {
    if ((window as W).clarity) location.reload();
  }, []);
  return null;
}
