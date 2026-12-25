import type { ReactNode } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { CourseAccess } from "@/components/formations/CourseShared";
import { Hero, Choice } from "./Shared";

export default function Frame({ path, children, contact, callback }: {
  path: string; children: ReactNode; contact?: ReactNode; callback?: ReactNode;
}) {
  return <>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <div className="vtc-renew public-site" data-page={path}>
      <main id="contenu" tabIndex={-1}>
        {children}
        <div className="vr-band">
          <div className="vr-wrap"><CourseAccess contact={contact} callBack={callback} /></div>
        </div>
      </main>
      <Footer home pilot />
    </div>
  </>;
}

export function Missing() {
  return <Hero title="Page introuvable" eyebrow="École T3P · Erreur 404"
    intro="Cette adresse a changé ou la page n’existe plus. Retrouvez votre formation ou demandez de l’aide à l’école."
    actions={[{ href: "/", label: "Retour à l’accueil" }, { href: "/contact", label: "Contacter l’école" }]}
    aside={<Choice label="Accès rapides" items={[
      ["Catalogue et tarifs", "/formations"], ["Prochaines sessions", "/formations#sessions"],
      ["Espace examen", "/resultats"], ["Préparation en ligne", "/preparation-examen-en-ligne"],
    ]} />} />;
}
