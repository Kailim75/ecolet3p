import type { ReactNode } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";

type HeroProps = {
  title: string;
  eyebrow: string;
  intro: ReactNode;
  actions?: { href: string; label: string }[];
  aside?: ReactNode;
};

export function Hero({ title, eyebrow, intro, actions, aside }: HeroProps) {
  // Garder le texte du titre intact pour la lecture et la recherche.
  const cut = title.search(/ (?:Taxi,|à Montrouge|pour |en soirée|de votre|professionnelle|de formation|près de|dans |en Île-de-France|VTC,|en ligne|de confidentialité|de vente|à l’examen)/i);
  return <section className="ps-hero" aria-labelledby="titre">
    <div className="vr-wrap">
      <div>
        <p className="vr-eyebrow">{eyebrow}</p>
        <h1 id="titre">{cut > 8 ? <>{title.slice(0, cut)} <span>{title.slice(cut + 1)}</span></> : title}</h1>
        {intro && <div className="ps-intro">{intro}</div>}
        {actions?.length ? <div className="ps-actions">{actions.map(({ label, href }, i) =>
          <a key={href} href={href} className={i ? "ps-link" : "ps-btn"}>
            {label} {href.startsWith("#") ? <ArrowDown size={17} aria-hidden /> : <ArrowRight size={17} aria-hidden />}
          </a>)}</div> : null}
      </div>
      {aside && <div className="ps-aside">{aside}</div>}
    </div>
  </section>;
}

export function Choice({ items, label }: { items: [string, string, string?][]; label: string }) {
  return <nav className="ps-choice" aria-label={label}>
    <p className="vr-label">{label}</p>
    {items.map(([name, href, price]) => <a key={href} href={href}><span>{name}</span>
      {price && <strong>{price}</strong>} <ArrowRight size={18} aria-hidden /></a>)}
  </nav>;
}

export function Questions({ items }: { items: [string, string][] }) {
  return <section id="questions" className="ps-section ps-split">
    <h2>Questions fréquentes</h2>
    <div>{items.map(([q, a]) => <details className="ps-faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
  </section>;
}
