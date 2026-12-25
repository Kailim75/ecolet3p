import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/dom";
import { activeCities, getTestimonialForCity, RETIRED_CITY_SLUGS } from "@/data/localSeoData";
import { DEPARTEMENTS_IDF } from "@/data/departementsIdfData";
import { blogArticles } from "@/data/blogArticles";
import { pageInfo } from "./meta";
import { bindBlog } from "./blogControls";
import { bindLocal } from "./localControls";
import Local from "./Local";
import Blog from "./Blog";

const services = vi.hoisted(() => ({ insert: vi.fn(), invoke: vi.fn(), preview: vi.fn(() => true) }));
vi.mock("@/lib/sitePreview", () => ({ isSitePreview: services.preview }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: () => ({ insert: services.insert }), functions: { invoke: services.invoke },
} }));
afterEach(() => {
  vi.clearAllMocks();
  services.preview.mockReturnValue(true);
});

function render(path: string) {
  const Page = path.startsWith("/blog") ? Blog : Local;
  const title = pageInfo(path)!.h1;
  const root = document.createElement("main");
  root.innerHTML = renderToStaticMarkup(<Page path={path} title={title} />);
  expect(root.querySelectorAll("h1"), path).toHaveLength(1);
  expect(root.querySelector("h1")!.textContent).toBe(title);
  const ids = [...root.querySelectorAll("[id]")].map(node => node.id);
  expect(ids.length, path).toBe(new Set(ids).size);
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    expect(ids, path).toContain(decodeURIComponent(link.hash.slice(1)));
  }
  const graph = JSON.parse(root.querySelector('script[type="application/ld+json"]')!.textContent!);
  expect(graph["@graph"]).toContainEqual(expect.objectContaining({ "@type": "BreadcrumbList" }));
  expect(root.textContent).not.toMatch(/1 ?190 ?(?:€|euros)|2 heures de conduite|depuis 2014/i);
  return root;
}

describe("Pages locales", () => {
  it("affiche toutes les villes actives et permet une recherche par code postal ou sans accents", () => {
    const index = render("/formations/villes");
    const release = bindLocal(index);
    const input = index.querySelector("input")!;
    expect(index.querySelectorAll("[data-city]")).toHaveLength(activeCities.length);
    for (const slug of RETIRED_CITY_SLUGS) expect(index.querySelector('a[href="/formations/' + slug + '"]')).toBeNull();
    for (const [term, result] of [["chatillon", "Châtillon"], ["92220", "Bagneux"]]) {
      input.value = term;
      input.dispatchEvent(new Event("input"));
      expect(index.querySelector("li:not([hidden]) [data-city]")).toHaveTextContent(result);
    }
    release();
    expect(render("/formations/montrouge").querySelectorAll(".loc-photos img")).toHaveLength(3);
  });

  it.each(activeCities)("conserve le trajet et l’origine du témoignage $slug", city => {
    const root = render("/formations/" + city.slug);
    expect(root.querySelector("figcaption")!.textContent).toContain(getTestimonialForCity(city).city);
    expect(root.querySelector("#trajet")!.textContent).toContain(city.distanceFromCenter);
    expect(root.querySelectorAll("[data-city]")).toHaveLength(8);
    expect(root.querySelectorAll("details").length).toBeGreaterThan(0);
  });

  it.each(DEPARTEMENTS_IDF)("conserve les parcours des trois métiers en $code", dept => {
    for (const job of ["taxi", "vtc", "vmdtr"]) {
      const root = render("/formations/" + job + "/" + dept.code);
      const dates = root.querySelector<HTMLAnchorElement>(".ps-hero a")!;
      expect(dates.pathname).toBe("/formations/" + job);
      expect(dates.hash).toBe("#sessions");
      expect(root.querySelector("#demarches")!.textContent).toContain(dept.prefecture.nom);
      const urls = Array.from(root.querySelectorAll("a"), a => a.getAttribute("href"));
      expect(urls).toContain(dept.medecinsAgreesUrl);
      if (job === "vmdtr") expect(urls).not.toContain(dept.prefecture.urlVtc);
    }
  });
});

describe("Blog", () => {
  it("filtre les thèmes sur l’index", () => {
    const root = render("/blog");
    const release = bindBlog(root);
    const select = root.querySelector("select")!;
    expect(root.querySelectorAll("[data-topic]")).toHaveLength(blogArticles.length);
    select.value = blogArticles[0].category;
    select.dispatchEvent(new Event("change"));
    expect(root.querySelectorAll("[data-topic]:not([hidden])")).toHaveLength(blogArticles.filter(a => a.category === select.value).length);
    release();
  });

  it.each(blogArticles)("conserve toutes les sections et tous les liens de $slug", item => {
    const root = render("/blog/" + item.slug);
    const body = root.querySelector(".ps-paper")!;
    expect(body.querySelectorAll("h2")).toHaveLength(item.content.match(/^## /gm)?.length ?? 0);
    expect(body.querySelectorAll("a")).toHaveLength(item.content.match(/\]\(\//g)?.length ?? 0);
    expect(body.textContent?.match(/.{0,30}\*\*.{0,30}/g)).toBeNull();
    expect(root.querySelectorAll("form[data-subscription]")).toHaveLength(2);
  });

  it("valide les adresses et simule le guide et la newsletter, sans envoi", () => {
    const root = render("/blog/" + blogArticles[0].slug);
    const release = bindBlog(root);
    for (const form of root.querySelectorAll("form")) {
      const input = form.querySelector("input")!;
      input.value = "essai@test";
      form.dispatchEvent(new Event("submit", { cancelable: true }));
      expect(form).toHaveTextContent("adresse e-mail valide");
      input.value = "essai@example.com";
      form.dispatchEvent(new Event("submit", { cancelable: true }));
      expect(form).toHaveTextContent("simulée");
      expect(input.value).toBe("");
    }
    expect(services.insert).not.toHaveBeenCalled();
    expect(services.invoke).not.toHaveBeenCalled();
    release();
  });

  it.each([true, false])("verrouille le double clic et ne promet pas d’e-mail après échec du service (guide %s)", async guide => {
    services.preview.mockReturnValue(false);
    services.insert.mockResolvedValueOnce({ error: null });
    services.invoke.mockResolvedValueOnce({ data: { success: false } });
    const root = render("/blog/" + blogArticles[0].slug);
    const release = bindBlog(root);
    const form = root.querySelectorAll("form")[guide ? 0 : 1];
    const email = "essai@example.com";
    form.querySelector("input")!.value = email;
    for (let i = 0; i < 2; i++) form.dispatchEvent(new Event("submit", { cancelable: true }));
    await waitFor(() => expect(form).toHaveTextContent("n’a pas pu être envoyé"));
    const source = guide ? "blog-lead-magnet-" + blogArticles[0].slug : "blog-article";
    expect(services.insert).toHaveBeenCalledTimes(1);
    expect(services.insert).toHaveBeenCalledWith({ email, source });
    expect(services.invoke).toHaveBeenCalledTimes(1);
    expect(services.invoke).toHaveBeenCalledWith(guide ? "send-lead-magnet-guide" : "send-newsletter-confirmation", { body: { email, source } });
    expect(form.querySelector("button")).toBeEnabled();
    release();
  });

  it("n'envoie aucun guide si l’adresse est déjà inscrite", async () => {
    services.preview.mockReturnValue(false);
    services.insert.mockResolvedValueOnce({ error: { code: "23505" } });
    const root = render("/blog/" + blogArticles[0].slug);
    const release = bindBlog(root);
    const form = root.querySelector("form")!;
    form.querySelector("input")!.value = "essai@example.com";
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await waitFor(() => expect(form).toHaveTextContent("déjà inscrite"));
    expect(services.invoke).not.toHaveBeenCalled();
    release();
  });
});
