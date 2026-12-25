import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import program from "@/data/programmesInitiaux.json";
import { formationsContinues, formationRecupPoints, formationsComplementaires } from "@/data/offreCatalogueData";
import { pageInfo } from "./meta";
import { Service, Renewal } from "./Services";
import Guide from "./Guide";

function read(path: string, View: typeof Service) {
  const title = pageInfo(path).h1;
  const root = document.createElement("main");
  root.innerHTML = renderToStaticMarkup(<View title={title} path={path} />);
  expect(root.querySelectorAll("h1")).toHaveLength(1);
  expect(root.querySelector("h1")!.textContent).toBe(title);
  const ids = [...root.querySelectorAll("[id]")].map(node => node.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    if (link.hash !== "#acces") expect(ids).toContain(link.hash.slice(1));
  }
  expect(root.textContent).not.toMatch(/Qualiopi|depuis 2014|[Pp]remium/);
  return root;
}

describe("Du catalogue à la demande", () => {
  for (const offer of [formationRecupPoints, ...formationsComplementaires]) {
    it(offer.id + " conserve son prix et ouvre le bon formulaire", () => {
      const root = read(offer.link, Service);
      if (offer.id === "formation-admin") {
        expect(root.querySelector('a[href="/contact?projet=accompagnement-individuel#formulaire"]')).toHaveTextContent("Demande individuelle");
      }
      expect(root.querySelector(".ps-price")?.textContent).toContain(offer.price + " €");
      expect(root.querySelector("[data-register]")?.getAttribute("data-register")).toBe(offer.id);
      const data = JSON.parse(root.querySelector("script")!.textContent!);
      expect(data.offers.price).toBe(offer.price);
      expect(data.offers.url).toBe("https://ecolet3p.fr" + offer.link);
      const pay = root.querySelector("[data-pay]");
      if (offer.id === "recup-points") expect(pay).toBeNull();
      else {
        expect(pay?.getAttribute("data-pay")).toBe(offer.id);
        expect(pay?.textContent).toContain((offer.price / 4).toFixed(2).replace(".", ","));
      }
    });
  }
  for (const path of ["/formations/renouvellement", "/renouvellement-carte-professionnelle"]) {
    it(path + " propose les trois métiers et leurs sessions", () => {
      const root = read(path, Renewal);
      expect(root.querySelectorAll("#metiers a")).toHaveLength(3);
      for (const job of formationsContinues) {
        expect(root.querySelector('a[href="' + job.link + '#sessions"]')?.textContent).toContain(job.price + " €");
      }
      expect(root.textContent).toContain("veille du stage");
      expect(root.textContent).toContain("quiz");
    });
  }
});

describe("Même programme dans le guide et dans sa version imprimable", () => {
  for (const path of ["/guide-formation", "/guide-formation/pdf"]) {
    it(path + " distingue les cinq matières et les deux spécialités par métier", () => {
      const root = read(path, Guide);
      expect(root.querySelectorAll("#programme h3")).toHaveLength(5);
      expect(root.querySelectorAll("[data-print]")).toHaveLength(1);
      expect(root.querySelector("#choisir")?.textContent).toContain("Conduite et véhicule d’examen inclus");
      expect(root.querySelector("#choisir")?.textContent).toContain("premier passage sont sur devis");
      for (const job of ["vtc", "taxi", "vmdtr"] as const) {
        const section = root.querySelector("#" + job)!;
        const titles = [...section.querySelectorAll("h3")].map(node => node.textContent);
        expect(titles).toHaveLength(2);
        expect(titles).toEqual(program[job].modules.map(m => m.title));
        expect(section.querySelector("a")?.getAttribute("href")).toBe("/formations/" + job);
      }
    });
  }
});
