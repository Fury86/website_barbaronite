/** Често задавани въпроси – от текстовите блокове „Въпроси“ в панела; дава и FAQPage структурирани данни. */
export function faqPairs(t: Record<string, string>): Array<{ q: string; a: string }> {
  const out: Array<{ q: string; a: string }> = [];
  for (let i = 1; i <= 12; i++) {
    const q = (t[`faq.${i}.q`] || "").trim();
    const a = (t[`faq.${i}.a`] || "").trim();
    if (q && a) out.push({ q, a });
  }
  return out;
}

export function Faq({ t }: { t: Record<string, string> }) {
  const pairs = faqPairs(t);
  if (pairs.length === 0) return null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: pairs.map((p) => ({ "@type": "Question", name: p.q, acceptedAnswer: { "@type": "Answer", text: p.a } })),
  };
  return (
    <section className="bb-section" aria-labelledby="faq-title">
      <div className="bb-container max-w-[820px]">
        <h2 id="faq-title" className="text-center mb-6">{t["faq.title"] || "Често задавани въпроси"}</h2>
        <div className="bb-faq">
          {pairs.map((p, i) => (
            <details key={i} open={i === 0}>
              <summary>{p.q}</summary>
              <p>{p.a}</p>
            </details>
          ))}
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </section>
  );
}
