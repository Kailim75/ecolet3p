import type { ReactNode } from "react";
import { Hero } from "./Shared";

export function Document({ title, intro, titles, children }: {
  title: string; intro: string; titles: string[]; children: ReactNode;
}) {
  return <>
    <Hero title={title} eyebrow="École T3P · Documents" intro={intro}
      actions={[{ label: "Lire le document", href: "#document" }, { label: "Sommaire", href: "#sommaire" }]} />
    <div className="ps-section ps-split">
      <aside className="ps-side" id="sommaire">
        <details open><summary>Sommaire</summary>
          <nav aria-label="Sommaire">{titles.map((title, i) =>
            <a key={title} href={"#rubrique-" + (i + 1)}>{title}</a>)}</nav>
        </details>
        <button type="button" className="ps-btn" data-print="">Imprimer ou enregistrer en PDF</button>
      </aside>
      <article className="ps-paper" id="document">{children}</article>
    </div>
  </>;
}
