import type { ReactNode } from "react";
import { Hero } from "./Shared";
import { blogArticles, getArticleBySlug, getRelatedArticles, type BlogArticle } from "@/data/blogArticles";
import { getBlogImageSrcset } from "@/data/blogImageSrcsets";
import { getCanonicalUrl, SITE_URL } from "@/lib/siteConfig";
import rates from "@/data/tarifs.json";
import "./blog.css";

type Props = { path: string; title: string };
const articles = [...blogArticles].sort((a, b) => b.publishDate.localeCompare(a.publishDate));
const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const href = (item: BlogArticle) => "/blog/" + item.slug;

function Metadata({ item }: { item: BlogArticle }) {
  return <span className="pb-meta"><time dateTime={item.publishDate}>{dateFormat.format(new Date(item.publishDate))}</time> · {item.readTime} de lecture</span>;
}

function Photo({ item, hero = false }: { item: BlogArticle; hero?: boolean }) {
  const centre = item.slug === "qu-est-ce-que-le-t3p" ? "formation-whiteboard" :
    item.slug === "prix-formation-taxi-2026" ? "salle-formation-equipee" : undefined;
  const srcSet = centre ? "/images/ecole-" + centre + "-360.webp 360w, /images/ecole-" + centre + "-1024.webp 1024w" :
    getBlogImageSrcset(item.image)?.webpSrcSet;
  return <picture className="pb-image">
    {srcSet && <source type="image/webp" srcSet={srcSet} sizes={hero ? "(max-width: 880px) 90vw, 520px" : "(max-width: 640px) 90vw, 390px"} />}
    <img alt="" src={item.image} width="600" height="340" decoding="async" loading={hero ? "eager" : "lazy"} />
  </picture>;
}

function Schema({ item, title, text }: { item?: BlogArticle; title: string; text?: string }) {
  const org = { "@type": "Organization", name: "École T3P", url: SITE_URL,
    logo: { "@type": "ImageObject", url: SITE_URL + "/images/ecole-t3p-logo-color.png" } };
  const path = item ? href(item) : "/blog";
  const url = getCanonicalUrl(path);
  const links = [["Accueil", "/"], ["Blog", "/blog"]];
  if (item) links.push([title, path]);
  const subject = item ? {
    "@type": "Article", "@id": url + "#article", mainEntityOfPage: url, headline: title, description: item.metaDescription,
    author: org, publisher: org, image: new URL(item.image, SITE_URL).href,
    datePublished: item.publishDate, articleSection: item.category, wordCount: text?.split(/\s+/).length,
    isAccessibleForFree: true, inLanguage: "fr-FR",
  } : {
    "@type": "Blog", name: title, url, publisher: org, inLanguage: "fr-FR",
    blogPost: articles.map(post => ({
      "@type": "BlogPosting", headline: post.title, datePublished: post.publishDate, author: org,
      url: getCanonicalUrl(href(post)), description: post.excerpt,
    })),
  };
  const graph = [subject, { "@type": "BreadcrumbList", itemListElement: links.map(([name, path], i) => ({
    "@type": "ListItem", position: i + 1, name, item: getCanonicalUrl(path),
  })) }];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html:
    JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
  }} />;
}

function Signup({ guide, index = false }: { guide?: BlogArticle; index?: boolean }) {
  const id = guide ? "lead-email" : "newsletter-email";
  const source = guide ? "blog-lead-magnet-" + guide.slug : index ? "blog" : "blog-article";
  return <aside className="pb-signup ps-panel" aria-labelledby={id + "-title"}>
    <h2 id={id + "-title"}>{guide ? "Les 7 étapes pour devenir chauffeur Taxi ou VTC" : "La newsletter de l’école"}</h2>
    <p>{guide ? "Recevez le guide gratuit 2026 sur les démarches, l’examen, le financement et la création d’entreprise." :
      "Recevez nos prochains articles et conseils par e-mail."}</p>
    <form method="post" data-subscription={source} aria-labelledby={id + "-title"}>
      <label htmlFor={id}>Votre adresse e-mail</label>
      <div>
        <input id={id} type="email" name={id} autoComplete="email" placeholder="nom@exemple.fr" maxLength={255} required aria-describedby={id + "-info"} />
        <button className="ps-btn" type="submit" disabled>{guide ? "Recevoir le guide" : "M’inscrire"}</button>
      </div>
      <p id={id + "-info"} className="pb-legal">
        {guide && "La demande de guide vous inscrit aussi à la newsletter. "}
        Désinscription possible dans chaque e-mail. <a href="/politique-de-confidentialite">Confidentialité</a>
      </p>
      <p role="status" aria-live="polite" />
      <noscript>Activez JavaScript ou contactez l’école pour faire cette demande.</noscript>
    </form>
  </aside>;
}

function Cards({ items }: { items: BlogArticle[] }) {
  return <div className="pb-grid">{items.map(item => <article key={item.slug} data-topic={item.category}>
    <a className="pb-card" href={href(item)}>
      <Photo item={item} />
      <span className="pb-topic">{item.category}</span>
      <h3>{item.title}</h3>
      <p>{item.excerpt}</p>
      <Metadata item={item} />
    </a>
  </article>)}</div>;
}

function Index({ title }: { title: string }) {
  const [first] = articles;
  return <>
    <Schema title={title} />
    <Hero title={title} eyebrow="Les guides de l’école" intro="Choisir son métier, préparer l’examen ou renouveler sa carte. Retrouvez les guides et conseils de l’équipe de Montrouge."
      actions={[{ href: "#articles", label: "Parcourir les articles" }, { href: "#newsletter", label: "Recevoir nos conseils" }]}
      aside={<a className="pb-feature" href={href(first)}>
        <Photo item={first} hero /><span>À la une · {first.category}</span><strong>{first.title}</strong>
        <Metadata item={first} /></a>} />
    <section className="ps-section" id="articles">
      <h2>Tous les articles</h2>
      <div className="pb-filter" hidden>
        <label htmlFor="pb-category">Thème</label>
        <select id="pb-category">
          <option value="">Tous les thèmes</option>
          {[...new Set(articles.map(item => item.category))].sort((a, b) => a.localeCompare(b, "fr")).map(name =>
            <option key={name}>{name}</option>)}
        </select>
        <span role="status" />
      </div>
      <Cards items={articles} />
    </section>
    <section className="ps-section ps-split" id="newsletter">
      <div><h2>Un projet de formation ?</h2>
        <p>Consultez les dates, les prix et les programmes ou demandez conseil à l’école.</p>
        <div className="ps-toolbar"><a className="ps-btn" href="/formations#sessions">Sessions et tarifs</a><a className="ps-link" href="/contact#formulaire">Écrire à l’équipe</a></div>
      </div>
      <Signup index />
    </section>
  </>;
}

// Les anciens articles restent accessibles à leur date de publication. Les
// conditions commerciales de l'école doivent correspondre aux fiches en cours.
function currentOffers(source: string) {
  return source.trim()
    .replace("Une formule **Premium à 1 190 euros** existe pour ceux qui veulent un accompagnement renforcé. Et les deux", "Les deux")
    .replace("Pour une formation à 1190€, vous payez 4x 297,50€.", "Pour une formation à " + rates.initiale + " €, vous payez 4 × " + rates.almaInitiale4x + " €, sous réserve d’acceptation par Alma.")
    .replace(/990€ - 1190€|990-1 190€/g, rates.initiale + " €")
    .replace(/665-1 190€/g, rates.passerelle + " € en passerelle ou " + rates.initiale + " € en initiale")
    .replace("21 490-52 690€", "21 490-52 490€").replace("67 990-240 190€", "67 990-239 990€").replace("10 165-24 190€", "10 165-23 990€")
    .replace("nous formons depuis plus de 10 ans", "nous formons")
    .replace("**2 heures de conduite** sont incluses dans la formation initiale et **le véhicule vous est fourni le jour de l'examen**", "la formule en salle comprend **la conduite et le véhicule d’examen**")
    .replace("2 heures de conduite, véhicule d'examen fourni", "conduite et véhicule d’examen inclus")
    .replace("2 heures de préparation pratique font partie du forfait", "la conduite est incluse en salle")
    .replace("| 2 heures de conduite |", "| Conduite en salle |")
    .replace("et une **épreuve spécifique** au métier choisi (taxi ou VTC)", "et deux **épreuves spécifiques** au métier choisi");
}

// Rendu du sous-ensemble Markdown des articles sans interpréter de HTML libre.
// Seuls des liens internes relatifs sont autorisés dans le corps du texte.
function inline(text: string): ReactNode {
  // Les notes des tableaux sont marquées d'un ou deux astérisques isolés.
  if (/^[^*]+\*{1,2}$/.test(text)) return <>{text.replace(/\*+$/, "")}<sup>{text.match(/\*+$/)?.[0].length}</sup></>;
  if (/^\*{1,2}[^*]+$/.test(text)) return <><sup>{text.match(/^\*+/)?.[0].length}</sup> {text.replace(/^\*+/, "")}</>;
  return text.split(/(\*\*[^*\n]+\*\*|\*(?!\s)[^*\n]+\*|\[[^\]]+\]\(\/(?!\/)[a-z0-9/#?=_-]+\))/gi).map((token, i) => {
    if (i % 2 === 0) return token;
    if (token.startsWith("**")) return <strong key={i}>{inline(token.slice(2, -2))}</strong>;
    if (token.startsWith("*")) return <em key={i}>{inline(token.slice(1, -1))}</em>;
    const split = token.indexOf("](");
    return <a key={i} href={token.slice(split + 2, -1)}>{token.slice(1, split)}</a>;
  });
}

function body(text: string) {
  const lines = text.split("\n").map(line => line.trim());
  const blocks: ReactNode[] = [];
  const sections: { id: string; label: string }[] = [];
  const list = /^(?:- |[✅❌📄] )/u;
  const numbered = /^\d+\. /;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    if (line.startsWith("## ")) {
      const label = line.slice(3).replace(/^📚\s*/, "");
      const base = label.toLowerCase().replace(/[^a-zà-ÿ0-9]+/g, "-").replace(/^-|-$/g, "");
      const id = sections.some(s => s.id === base) ? base + "-" + i : base;
      sections.push({ id, label });
      blocks.push(<h2 id={id} key={i}>{inline(label)}</h2>);
    } else if (line.startsWith("### ")) blocks.push(<h3 key={i}>{inline(line.slice(4))}</h3>);
    else if (line.startsWith("#### ")) blocks.push(<h4 key={i}>{inline(line.slice(5))}</h4>);
    else if (line === "---") blocks.push(<hr key={i} />);
    else if (line.startsWith("> ")) blocks.push(<blockquote key={i}>{inline(line.slice(2))}</blockquote>);
    else if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (lines[i]?.startsWith("|")) {
        const row = lines[i++].replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
        if (!row.every(cell => /^:?-+:?$/.test(cell))) rows.push(row);
      }
      i--;
      const [head, ...data] = rows;
      if (!head) continue;
      const label = sections[sections.length - 1]?.label || "Tableau comparatif";
      blocks.push(<div className="pb-table" key={i} role="region" aria-label={label} tabIndex={0}>
        <table aria-label={label}>
          <thead><tr>{head.map((cell, j) => <th scope="col" key={j}>{inline(cell)}</th>)}</tr></thead>
          <tbody>{data.map((row, j) => <tr key={j}>{row.map((cell, k) => k === 0 ?
            <th key={k} scope="row">{inline(cell)}</th> : <td key={k}>{inline(cell)}</td>)}</tr>)}</tbody>
        </table>
      </div>);
    } else if (list.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const pattern = ordered ? numbered : list;
      const items: ReactNode[] = [];
      while (i < lines.length && pattern.test(lines[i])) {
        items.push(<li key={i}>{inline(lines[i++].replace(/^(?:- |\d+\. )/, "").replace(/^[✅📄]\s*/u, "").replace(/^❌\s*/, "− "))}</li>);
      }
      i--;
      blocks.push(ordered ? <ol key={i} start={Number.parseInt(line)}>{items}</ol> : <ul key={i}>{items}</ul>);
    } else blocks.push(<p key={i}>{inline(line)}</p>);
  }
  return { sections, blocks };
}

export default function Blog({ path, title }: Props) {
  const item = getArticleBySlug(path.slice("/blog/".length));
  if (!item) return <Index title={title} />;
  const text = currentOffers(item.content);
  const { sections, blocks } = body(text);
  return <>
    <Schema item={item} title={title} text={text} />
    <div className="pb-progress" aria-hidden="true" />
    <Hero title={title} eyebrow={item.category} intro={item.excerpt}
      actions={[{ href: "#article", label: "Lire l’article" }, { href: "/blog", label: "Retour au blog" }]}
      aside={<div className="pb-cover"><Photo item={item} hero /><p>{item.author} · <Metadata item={item} /></p></div>} />
    <section className="ps-section pb-reading" id="article">
      <aside className="ps-side">
        <details open><summary>Sommaire</summary>
          <nav aria-label="Sommaire">{sections.map(section => <a key={section.id} href={"#" + section.id}>{inline(section.label)}</a>)}</nav>
        </details>
        <button className="ps-link" data-share={getCanonicalUrl(path)} type="button" hidden>Partager cet article</button>
        <p role="status" />
      </aside>
      <article className="ps-paper">{blocks}</article>
    </section>
    <section className="ps-section ps-grid" aria-label="Ressources de l’école"><Signup guide={item} /><Signup /></section>
    <section className="ps-section"><h2>À lire aussi</h2><Cards items={getRelatedArticles(item.slug, 3)} />
      <div className="ps-toolbar"><a className="ps-btn" href="/contact#formulaire">Demander un rendez-vous</a>
        <a className="ps-link" href="/blog">Tous les articles</a></div>
    </section>
  </>;
}
