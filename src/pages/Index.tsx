import { Suspense } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import Storefront from "@/components/preview52/Storefront";
import "@/publicSite/home.css";
import { educationalOrganizationSchema, coursesItemListSchema } from "@/data/homeSchema";

export default function Index() {
  const navigate = useNavigate();
  const { key } = useLocation();

  return (
    <>
      <DynamicSEOHead
          pageUrl="/"
          defaultTitle="Formation Taxi, VTC et Moto-taxi à Montrouge | École T3P"
          defaultDescription="Préparez votre examen Taxi, VTC ou VMDTR à Montrouge. Comparez les formules en salle et en ligne et consultez les prochaines sessions."
          ogImage="https://ecolet3p.fr/og-image.jpg"
        >
          <script type="application/ld+json">{JSON.stringify(educationalOrganizationSchema)}</script>
          <script type="application/ld+json">{JSON.stringify(coursesItemListSchema)}</script>
      </DynamicSEOHead>
      <Storefront
        navigationKey={key}
        onSection={(id, search, replace) => navigate({ search, hash: "#" + id }, { replace })}
        header={({ callback }) => (
          <>
            <Header onCallback={callback} />
            <div aria-hidden className="h-[72px] lg:h-20 bg-[#103628]" />
          </>
        )}
      />
      <div className="v52-official-footer">
        {/* Les liens sont déjà présents en HTML. React peut relier les menus
            du pied de page indépendamment des contrôles du premier écran. */}
        <Suspense fallback={null}><Footer home pilot /></Suspense>
      </div>
    </>
  );
}
