import { useNavigate } from "react-router-dom";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import Storefront from "@/components/preview52/Storefront";
import { leadMode } from "@/components/preview52/InquiryForm";
import tarifs from "@/data/tarifs.json";

const educationalOrganizationSchema = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "ECOLE T3P",
  alternateName: "École T3P Montrouge",
  url: "https://ecolet3p.fr",
  logo: "https://ecolet3p.fr/images/ecole-t3p-logo-color.svg",
  description:
    "Centre de formation agréé Préfecture pour les métiers Taxi, VTC et VMDTR (taxi moto) à Montrouge (92).",
  telephone: "+33188750555",
  email: "montrouge@ecolet3p.fr",
  address: {
    "@type": "PostalAddress",
    streetAddress: "3 rue Corneille",
    addressLocality: "Montrouge",
    postalCode: "92120",
    addressRegion: "Île-de-France",
    addressCountry: "FR",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 48.8155,
    longitude: 2.3137,
  },
  areaServed: [
    { "@type": "AdministrativeArea", name: "Paris" },
    { "@type": "AdministrativeArea", name: "Hauts-de-Seine" },
    { "@type": "AdministrativeArea", name: "Val-de-Marne" },
    { "@type": "AdministrativeArea", name: "Seine-Saint-Denis" },
    { "@type": "AdministrativeArea", name: "Île-de-France" },
  ],
};

const coursesItemListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: ["Taxi", "VTC", "VMDTR"].map((job, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "Course",
      name: "Formation initiale " + job,
      description: "Préparation à l’examen " + job + " à Montrouge.",
      url: "https://ecolet3p.fr/formations/" + job.toLowerCase(),
      provider: { "@type": "EducationalOrganization", name: "École T3P", url: "https://ecolet3p.fr" },
      offers: {
        "@type": "Offer",
        price: tarifs.initiale,
        priceCurrency: "EUR",
        category: "Formation professionnelle",
      },
    },
  })),
};

export default function Index() {
  const navigate = useNavigate();

  return (
    <>
      {leadMode() === "live" && (
        <DynamicSEOHead
          pageUrl="/"
          defaultTitle="Formation Taxi, VTC et Moto-taxi à Montrouge | École T3P"
          defaultDescription="Préparez votre examen Taxi, VTC ou VMDTR à Montrouge. Comparez les formules en salle et en ligne et consultez les prochaines sessions."
          ogImage="https://ecolet3p.fr/og-image.jpg"
        >
          <script type="application/ld+json">{JSON.stringify(educationalOrganizationSchema)}</script>
          <script type="application/ld+json">{JSON.stringify(coursesItemListSchema)}</script>
        </DynamicSEOHead>
      )}
      <Storefront
        onSection={(id, search, replace) => navigate({ search, hash: "#" + id }, { replace })}
        header={({ callback }) => (
          <>
            <Header onCallback={callback} />
            <div aria-hidden className="h-[72px] lg:h-20 bg-[#103628]" />
          </>
        )}
      />
      <div className="v52-official-footer">
        <Footer home />
      </div>
    </>
  );
}
