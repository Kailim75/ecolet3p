import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { campaign, withCampaign } from "@/components/formations/courseLinks";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown, Camera, Car, Check, CheckCircle2, Clock, ExternalLink, FileText, HeartPulse, Home, IdCard,
  KeyRound, LifeBuoy, Mail, PartyPopper, Phone, PenLine, ShieldCheck, UserRound, type LucideIcon,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import { demarches, piecesFor, type Metier } from "@/lib/cartePro";

const icons: Record<string, LucideIcon> = {
  identite: IdCard, permis: Car, domicile: Home, "hebergeant-identite": IdCard, "hebergeant-attestation": PenLine,
  "hebergeant-domicile": Home, photo: Camera, signature: PenLine, medical: HeartPulse, psc1: LifeBuoy, attestation: FileText,
};

// Cases cochées : gardées sur l'appareil seulement, aucune information personnelle.
const STORAGE_KEY = "t3p-carte-pro";
interface Saved { hosted: boolean; done: Record<Metier, string[]> }
const empty: Saved = { hosted: false, done: { vtc: [], taxi: [] } };
const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);
const load = (): Saved => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return raw ? { hosted: raw.hosted === true, done: { vtc: list(raw.done?.vtc), taxi: list(raw.done?.taxi) } } : empty;
  } catch {
    return empty;
  }
};

const connexions = {
  franceconnect: {
    tab: "Avec FranceConnect",
    hint: "Le plus simple si vous avez déjà un compte impots.gouv.fr ou ameli.fr.",
    steps: [
      { title: "Ouvrez la démarche officielle", text: "Avec le bouton de l'étape 3, tout en bas de cette page." },
      { title: "Cliquez sur « S'identifier avec FranceConnect »", text: "C'est le bouton bleu, à côté de « Vous êtes un particulier ? »." },
      { title: "Choisissez un compte que vous avez déjà", text: "Impots.gouv, Ameli (Assurance Maladie) ou L'Identité Numérique La Poste, par exemple." },
      { title: "Entrez vos identifiants habituels", text: "Vous revenez ensuite sur la démarche, déjà connecté." },
    ],
  },
  compte: {
    tab: "En créant un compte",
    hint: "Il vous faut seulement une adresse e-mail que vous consultez souvent.",
    steps: [
      { title: "Ouvrez la démarche officielle", text: "Avec le bouton de l'étape 3, tout en bas de cette page." },
      { title: "Cliquez sur « Créer un compte »", text: "Si vous en avez déjà un, cliquez sur « J'ai déjà un compte »." },
      { title: "Entrez votre e-mail et un mot de passe", text: "Le site conseille une phrase facile à retenir. Notez-la." },
      { title: "Ouvrez l'e-mail reçu et confirmez avec le lien", text: "Rien reçu ? Regardez dans les courriers indésirables." },
    ],
  },
} as const;
type Connexion = keyof typeof connexions;

const StepTitle = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <div className="flex items-start gap-4">
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#123a2c] text-xl font-bold text-[#f4d28a]" aria-hidden>{n}</span>
    <div>
      <h2 className="text-2xl font-bold text-foreground md:text-3xl"><span className="sr-only">Étape {n} : </span>{title}</h2>
      <p className="mt-1 text-base text-muted-foreground">{children}</p>
    </div>
  </div>
);

const Segmented = <T extends string,>({ label, value, options, onChange, dark = false }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; dark?: boolean;
}) => (
  <div role="group" aria-label={label} className={`grid grid-cols-2 gap-1 rounded-2xl p-1 ${dark ? "bg-white/10" : "bg-[#123a2c]/[0.07]"}`}>
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        aria-pressed={value === o.value}
        onClick={() => onChange(o.value)}
        className={`min-h-12 rounded-xl px-3 py-2 text-base font-semibold transition-colors ${
          value === o.value
            ? dark ? "bg-[#f4d28a] text-[#123a2c]" : "bg-[#123a2c] text-white"
            : dark ? "text-white hover:bg-white/10" : "text-[#123a2c] hover:bg-[#123a2c]/10"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export function CardChecklist({ embedded = false }: { embedded?: boolean }) {
  const [params, setParams] = useSearchParams();
  const metier: Metier = params.get("metier") === "taxi" ? "taxi" : "vtc";
  const [saved, setSaved] = useState<Saved>(load);
  const [connexion, setConnexion] = useState<Connexion>("franceconnect");
  const reduced = useReducedMotion();
  const demarche = demarches[metier];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Navigation privée : la liste reste utilisable, sans être gardée.
    }
  }, [saved]);

  const pieces = useMemo(() => piecesFor(metier, saved.hosted), [metier, saved.hosted]);
  const done = pieces.filter((p) => saved.done[metier].includes(p.id)).length;
  const complete = done === pieces.length;
  const percent = Math.round((done / pieces.length) * 100);

  const toggle = (id: string) => setSaved((s) => {
    const current = s.done[metier];
    return { ...s, done: { ...s.done, [metier]: current.includes(id) ? current.filter((x) => x !== id) : [...current, id] } };
  });

  return (
    <>
      <section className={embedded ? "bg-[#123a2c] px-1 pb-20 pt-7 text-white" : "bg-[#123a2c] pb-24 pt-[120px] text-white md:pt-[144px]"}>
        <div className="container mx-auto grid max-w-5xl gap-10 px-4 md:grid-cols-[1fr_320px] md:items-end">
          <div>
            <p className="flex items-center gap-2 font-semibold text-[#f4d28a]"><PartyPopper className="h-5 w-5" aria-hidden /> Examen réussi, bravo !</p>
            {embedded ? <h2 className="mt-2 text-2xl font-bold text-white">Préparer ma demande</h2> :
              <h1 className="mt-3 text-4xl font-bold leading-tight text-white md:text-5xl">Demandez votre carte professionnelle</h1>}
            <p className="mt-4 max-w-xl text-lg text-white/85">Trois étapes, à faire sur votre téléphone ou votre ordinateur. Suivez-les dans l'ordre.</p>
          </div>
          <div>
            <p className="mb-2 font-semibold">Quel examen avez-vous réussi ?</p>
            <Segmented
              dark
              label="Votre examen"
              value={metier}
              options={[{ value: "vtc", label: "VTC" }, { value: "taxi", label: "Taxi" }]}
              onChange={(value) => {
                const next = new URLSearchParams(campaign(params.toString()));
                next.set("metier", value);
                setParams(next, { replace: true });
              }}
            />
          </div>
        </div>
      </section>

      <div className="flow-root bg-[#FBF8EE] pb-20">
        <div className="container mx-auto max-w-5xl px-4">
          <div className="sticky top-[76px] z-20 -mt-10 mb-10 rounded-2xl md:top-[88px] border bg-white p-4 shadow-lg md:p-5">
            <div className="flex items-center justify-between gap-4">
              <p className="font-bold text-foreground" aria-live="polite">
                {complete ? "Documents prêts !" : <><span className="text-2xl">{done}</span> / {pieces.length} <span className="font-semibold">documents prêts</span></>}
              </p>
              <a href={complete ? "#deposer" : "#connexion"} className="inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap font-semibold text-[#123a2c] underline-offset-4 hover:underline">
                {complete ? "Envoyer" : "Suite"} <ArrowDown className="h-4 w-4" aria-hidden />
              </a>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-[#123a2c]/10" role="progressbar" aria-label="Documents prêts" aria-valuemin={0} aria-valuemax={pieces.length} aria-valuenow={done}>
              <motion.div
                className={`h-full rounded-full ${complete ? "bg-green-600" : "bg-[#D4A843]"}`}
                initial={false}
                animate={{ width: `${percent}%` }}
                transition={{ duration: reduced ? 0 : 0.4, ease: "easeOut" }}
              />
            </div>
          </div>

          <section id="documents" className="scroll-mt-52">
            <StepTitle n={1} title="Préparez vos documents">
              Touchez une carte quand le document est prêt. Votre liste reste enregistrée sur cet appareil.
            </StepTitle>

            <label className="mt-6 flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4">
              <input
                type="checkbox"
                className="h-6 w-6 shrink-0 accent-[#123a2c]"
                checked={saved.hosted}
                onChange={(e) => setSaved((s) => ({ ...s, hosted: e.target.checked }))}
              />
              <span><strong>J'habite chez quelqu'un</strong> (famille, ami…). Trois documents s'ajoutent à la liste.</span>
            </label>

            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              <AnimatePresence initial={false}>
                {pieces.map((piece) => {
                  const checked = saved.done[metier].includes(piece.id);
                  const Icon = icons[piece.id] ?? FileText;
                  return (
                    <motion.li
                      key={piece.id}
                      layout={!reduced}
                      initial={reduced ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: reduced ? 0 : 0.2 }}
                      className={`flex flex-col rounded-2xl border-2 transition-colors ${checked ? "border-green-600 bg-green-50" : "border-transparent bg-white shadow-sm"}`}
                    >
                      <button type="button" aria-pressed={checked} onClick={() => toggle(piece.id)} className="flex w-full flex-1 items-start gap-4 rounded-2xl p-4 text-left">
                        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${checked ? "bg-green-600 text-white" : "bg-[#f4d28a]/50 text-[#123a2c]"}`}>
                          {checked ? <Check className="h-6 w-6" aria-hidden /> : <Icon className="h-6 w-6" aria-hidden />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-lg font-bold text-foreground">{piece.title}</span>
                          <span className="mt-0.5 block text-base text-muted-foreground">{piece.detail}</span>
                          {piece.twoSides && <span className="mt-1 block text-base font-semibold text-[#123a2c]">2 photos : devant et derrière</span>}
                        </span>
                      </button>
                      {piece.link && (
                        <a href={withCampaign(piece.link.to, params.toString())} className="mx-4 mb-3 inline-flex min-h-11 items-center font-semibold text-[#123a2c] underline underline-offset-4">{piece.link.label}</a>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            <p className="mt-4 flex items-start gap-3 rounded-2xl bg-[#f4d28a]/40 p-4 text-foreground">
              <Camera className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <span><strong>Pour de bonnes photos :</strong> posez le document à plat, en pleine lumière. On doit voir les quatre coins et pouvoir tout lire.</span>
            </p>
          </section>

          <section id="connexion" className="mt-16 scroll-mt-52">
            <StepTitle n={2} title="Connectez-vous au site officiel">Il y a deux façons de faire. Choisissez la vôtre.</StepTitle>
            <div className="mt-6 rounded-3xl bg-white p-4 shadow-sm md:p-6">
              <Segmented<Connexion>
                label="Façon de se connecter"
                value={connexion}
                options={(Object.keys(connexions) as Connexion[]).map((value) => ({ value, label: connexions[value].tab }))}
                onChange={(value) => setConnexion(value)}
              />
              <p className="mt-4 flex items-center gap-2 font-semibold text-foreground">
                {connexion === "franceconnect" ? <UserRound className="h-5 w-5 shrink-0 text-[#123a2c]" aria-hidden /> : <Mail className="h-5 w-5 shrink-0 text-[#123a2c]" aria-hidden />}
                {connexions[connexion].hint}
              </p>
              <motion.ol
                key={connexion}
                initial={reduced ? false : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: reduced ? 0 : 0.25 }}
                className="mt-5"
              >
                {connexions[connexion].steps.map((step, i, all) => (
                  <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < all.length - 1 && <span className="absolute bottom-0 left-[19px] top-10 w-0.5 bg-[#123a2c]/15" aria-hidden />}
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-[#123a2c] font-bold text-[#123a2c]" aria-hidden>{i + 1}</span>
                    <span className="pt-1.5">
                      <span className="block text-lg font-bold text-foreground">{step.title}</span>
                      <span className="block text-base text-muted-foreground">{step.text}</span>
                    </span>
                  </li>
                ))}
              </motion.ol>
            </div>
            <p className="mt-4 flex items-start gap-3 rounded-2xl border bg-white p-4">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[#123a2c]" aria-hidden />
              <span>Ne donnez vos mots de passe à personne, même à l'école.</span>
            </p>
          </section>

          <section id="deposer" className="mt-16 scroll-mt-52">
            <StepTitle n={3} title="Remplissez et envoyez votre demande">Comptez environ {demarche.minutes} minutes, avec vos documents à côté de vous.</StepTitle>
            <div className="mt-6 rounded-3xl bg-[#123a2c] p-5 text-white md:p-8">
              <ul className="space-y-3 text-lg">
                {["Répondez aux questions du formulaire.", "Ajoutez chaque document à l'endroit demandé.", "Relisez, puis envoyez votre dossier.", "Surveillez vos e-mails : la préfecture peut vous poser une question."].map((text) => (
                  <li key={text} className="flex items-start gap-3"><CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#f4d28a]" aria-hidden />{text}</li>
                ))}
              </ul>
              <a
                href={demarche.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#f4d28a] px-6 py-3 text-center text-lg font-bold text-[#123a2c] transition-colors hover:bg-[#ffdfa0] sm:w-auto"
              >
                Ouvrir la démarche carte {demarche.label} <ExternalLink className="h-5 w-5 shrink-0" aria-hidden />
                <span className="sr-only">(nouvel onglet)</span>
              </a>
              {!complete && <p className="mt-3 text-white/85">Il vous manque encore {pieces.length - done} document{pieces.length - done > 1 ? "s" : ""}. Vous pouvez déjà ouvrir le site pour créer votre accès.</p>}
              <p className="mt-4 flex items-start gap-2 text-white/85">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                <span>Le vrai site finit par <strong className="text-white">.gouv.fr</strong>. Il s'appelait avant demarches-simplifiees.fr.</span>
              </p>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border bg-white p-5">
                <p className="flex items-center gap-2 text-lg font-bold"><Clock className="h-5 w-5 text-[#123a2c]" aria-hidden /> Combien de temps attendre ?</p>
                <p className="mt-2 text-muted-foreground">
                  Environ <strong className="text-foreground">{demarche.best}</strong> dans le meilleur des cas, et environ <strong className="text-foreground">{demarche.exchanges}</strong> si
                  la préfecture vous pose des questions. Un dossier incomplet prend beaucoup plus longtemps.
                </p>
                <p className="mt-2 text-sm text-muted-foreground">Estimations du site officiel au 23/12/2026. Elles peuvent changer.</p>
              </div>
              <div className="rounded-2xl border bg-white p-5">
                <p className="flex items-center gap-2 text-lg font-bold"><Phone className="h-5 w-5 text-[#123a2c]" aria-hidden /> Besoin d'aide ?</p>
                <p className="mt-2 text-muted-foreground">Un document manque ou vous êtes bloqué ? Appelez l'école, nous vous aidons.</p>
                <a href="tel:+33188750555" className="mt-2 inline-flex min-h-11 items-center text-lg font-bold text-[#123a2c] underline underline-offset-4">01 88 75 05 55</a>
              </div>
            </div>
            <p className="mt-4 rounded-2xl bg-[#f4d28a]/40 p-4"><strong>Important :</strong> attendez d'avoir reçu votre carte professionnelle avant de commencer à transporter des clients.</p>
          </section>
        </div>
      </div>
    </>
  );
}

const MaCarteProfessionnelle = () => {
  return (
    <Layout>
      <Helmet>
        <title>Ma carte professionnelle, étape par étape | ECOLE T3P</title>
        <meta name="description" content="Examen réussi : les documents à préparer et la démarche en ligne pour demander votre carte professionnelle VTC ou taxi." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

     <CardChecklist />
    </Layout>
  );
};

export default MaCarteProfessionnelle;
