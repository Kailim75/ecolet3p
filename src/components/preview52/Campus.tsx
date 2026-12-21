import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Award, BatteryFull, BookOpen, Check, Clock, Signal, Wifi } from "lucide-react";
import catalog from "@/data/t3pCampus.json";
import type { Job } from "./types";
import "./Campus.css";

interface Props {
  job: Job;
  onOffer: (job: Job) => void;
  onQuote: (job: Job) => void;
  onGuarantee: () => void;
  onRevision: () => void;
}

type Question = [text: string, choices: string[], correct: number, explanation: string];
type Exercise = [topic: string, ...question: Question];
interface Lesson {
  name: string;
  practice: Question[];
  guide: [string, string, string];
  timed: Question[];
}

// Exercices de démonstration du site vitrine, indépendants du compte Campus.
const lessons: Record<Job, Lesson> = {
  vtc: {
    name: "VTC",
    practice: [
      [
        "Course de 40 €, commission de 20 %. Combien reste-t-il avant les autres frais ?",
        ["28 €", "32 €", "36 €"],
        1,
        "20 % de 40 € représentent 8 €. Après la commission, il reste 40 − 8 = 32 €.",
      ],
      [
        "Vous parcourez 150 km avec une berline qui consomme 6 litres aux 100 km. Combien de litres avez-vous utilisés ?",
        ["6 L", "12 L", "9 L"],
        2,
        "150 km représentent 1,5 fois 100 km. La consommation est de 1,5 × 6 = 9 litres.",
      ],
      [
        "Vos trois réservations du matin rapportent 20 €, 25 € et 45 €. Quel est le montant moyen par course ?",
        ["30 €", "35 €", "45 €"],
        0,
        "Le total est de 90 €. Pour trois courses, la moyenne est de 90 ÷ 3 = 30 €.",
      ],
    ],
    guide: [
      "Calculer une commission",
      "Multipliez le montant de la course par le pourcentage prélevé, puis divisez par 100.",
      "Pour 50 € facturés à 20 %, la commission vaut 50 × 20 ÷ 100 = 10 €. Vous gardez 40 € avant vos autres frais.",
    ],
    timed: [
      [
        "Une plateforme retient 15 % sur une course de 60 €. Quel est le montant de sa commission ?",
        ["6 €", "12 €", "9 €"],
        2,
        "La plateforme retient 60 × 15 ÷ 100 = 9 €.",
      ],
      [
        "Vous devez arriver à 8 h 45 pour une réservation. Prévoyez 25 min de trajet et 10 min de marge. Quand partir au plus tard ?",
        ["8 h 10", "8 h 20", "8 h 30"],
        0,
        "Il faut prévoir 35 min en tout. En retirant 35 min à 8 h 45, on obtient 8 h 10.",
      ],
    ],
  },
  taxi: {
    name: "Taxi",
    practice: [
      [
        "Le compteur indique 34,50 €. Le client vous donne 50 €. Combien lui rendez-vous ?",
        ["14,50 €", "16,50 €", "15,50 €"],
        2,
        "Il faut retrancher le montant de la course du billet reçu. Vous rendez 50 − 34,50 = 15,50 €.",
      ],
      [
        "Vous encaissez 120 € par carte et 80 € en espèces. Quelle part des recettes a été payée par carte ?",
        ["60 %", "40 %", "80 %"],
        0,
        "Les recettes totalisent 200 €. La part des paiements par carte est de 120 ÷ 200 × 100 = 60 %.",
      ],
      [
        "Vous réalisez six courses pour 150 € de recettes. Combien avez-vous encaissé en moyenne par course ?",
        ["20 €", "25 €", "30 €"],
        1,
        "Divisez les 150 € encaissés par le nombre de courses. La moyenne est de 150 ÷ 6 = 25 €.",
      ],
    ],
    guide: [
      "Contrôler sa recette du jour",
      "Séparez les paiements par carte et les espèces. Pour les espèces, retirez le fonds de caisse que vous aviez au départ.",
      "Avec 30 € au départ et 110 € en caisse à la fin, vous avez encaissé 80 € en espèces. Ajoutez 90 € par carte pour obtenir 170 € de recettes.",
    ],
    timed: [
      [
        "Votre caisse contient 45 € au départ et 140 € à la fin du service. Sans autre mouvement, combien avez-vous encaissé en espèces ?",
        ["85 €", "95 €", "140 €"],
        1,
        "Les 45 € du départ sont à retirer des 140 €. Les courses réglées en espèces ont rapporté 95 €.",
      ],
      [
        "Vous récupérez un client à 17 h 20. Le trajet dure 45 minutes. À quelle heure arrivez-vous ?",
        ["17 h 55", "18 h 15", "18 h 05"],
        2,
        "Après 40 min, il est 18 h. Il reste 5 min de trajet. Vous arrivez à 18 h 05.",
      ],
    ],
  },
  vmdtr: {
    name: "Moto-taxi",
    practice: [
      [
        "À moto, vous parcourez 80 km à 5 litres aux 100 km. Combien de carburant avez-vous consommé ?",
        ["4 L", "5 L", "6 L"],
        0,
        "Multipliez les 80 km par 5, puis divisez par 100. Vous obtenez 4 litres.",
      ],
      [
        "Une course à moto rapporte 65 €. Le carburant coûte 5 € et le stationnement 3 €. Que reste-t-il avant vos autres frais ?",
        ["60 €", "62 €", "57 €"],
        2,
        "Ces deux frais coûtent 8 € au total. Il reste 65 − 8 = 57 €.",
      ],
      [
        "Vous roulez 12 km pour rejoindre votre client, puis 28 km avec lui. Quelle part du trajet est effectuée sans passager ?",
        ["20 %", "30 %", "40 %"],
        1,
        "La distance totale est de 40 km. La part sans passager vaut 12 ÷ 40 × 100 = 30 %.",
      ],
    ],
    guide: [
      "Estimer le coût du carburant",
      "Comptez les kilomètres pour rejoindre le passager et ceux de la course. Calculez le volume consommé puis multipliez-le par le prix au litre.",
      "Sur 100 km à 5 litres aux 100 km, vous utilisez 5 litres. Si le litre coûte 1,80 €, le carburant revient à 5 × 1,80 = 9 €.",
    ],
    timed: [
      [
        "Pour vos courses à moto, vous consommez 6 litres à 1,80 € le litre. Combien cela coûte-t-il ?",
        ["10,80 €", "9,80 €", "11,80 €"],
        0,
        "Il faut multiplier le volume par le prix du litre. Vous dépensez 6 × 1,80 = 10,80 €.",
      ],
      [
        "Vous partez à 9 h 35. Vous roulez 15 min à vide puis 25 min avec le client. À quelle heure terminez-vous ?",
        ["10 h 00", "10 h 15", "10 h 25"],
        1,
        "Les deux trajets durent 40 min en tout. En ajoutant 40 min à 9 h 35, vous terminez à 10 h 15.",
      ],
    ],
  },
};

const specialized: Record<Job, Exercise[]> = {
  vtc: [
    [
      "Gestion VTC",
      "Une plateforme retient 12 % sur une réservation de 50 €. Combien prélève-t-elle ?",
      ["5 €", "6 €", "12 €"],
      1,
      "12 % de 50 € valent 50 × 12 ÷ 100 = 6 €. Il reste 44 € avant les autres frais.",
    ],
    [
      "Réservation VTC",
      "Un client a réservé un trajet vers la gare. Il indique seulement « devant l’hôtel ». Quelle précision demander ?",
      ["Le nom et l’adresse de l’hôtel", "Le prix de sa chambre", "Le numéro de son siège dans le train"],
      0,
      "Le nom et l’adresse permettent d’identifier le bon établissement. On peut ensuite convenir de l’entrée où se retrouver.",
    ],
    [
      "Gestion VTC",
      "Vous facturez 180 € de réservations. Vos frais de plateforme sont de 27 € et votre carburant coûte 23 €. Que reste-t-il avant les autres dépenses ?",
      ["153 €", "157 €", "130 €"],
      2,
      "Les frais indiqués totalisent 27 + 23 = 50 €. Il reste 180 − 50 = 130 €.",
    ],
  ],
  taxi: [
    [
      "Encaissement Taxi",
      "Le compteur affiche 27,80 €. Le client vous tend 40 €. Quelle monnaie lui rendez-vous ?",
      ["12,20 €", "13,20 €", "12,80 €"],
      0,
      "Il faut rendre la différence entre le billet et le prix de la course, soit 40 − 27,80 = 12,20 €.",
    ],
    [
      "Accueil Taxi",
      "À la station de taxis, un client demande « la gare » dans une ville qui en possède plusieurs. Quelle question poser ?",
      [
        "« Vous voyagez souvent ? »",
        "« Vous avez déjà un billet ? »",
        "« Dans quelle gare prenez-vous votre train ? »",
      ],
      2,
      "Confirmer le nom de la gare évite d’emmener le passager à la mauvaise destination.",
    ],
    [
      "Gestion Taxi",
      "Votre caisse passe de 30 € à 115 € sans retrait ni apport. Vous avez aussi encaissé 60 € par carte. Quelle est la recette du service ?",
      ["175 €", "145 €", "85 €"],
      1,
      "Les courses en espèces ont rapporté 115 − 30 = 85 €. Ajoutez les 60 € par carte pour obtenir 145 €.",
    ],
  ],
  vmdtr: [
    [
      "Gestion Moto-taxi",
      "Votre moto consomme 4 litres aux 100 km. Quel volume avez-vous utilisé pour 150 km ?",
      ["4 L", "8 L", "6 L"],
      2,
      "La distance représente une fois et demie 100 km. La consommation est de 1,5 × 4 = 6 litres.",
    ],
    [
      "Réservation Moto-taxi",
      "Un passager veut emporter une valise sur votre moto. Que lui demandez-vous pour vérifier si vous pouvez la transporter ?",
      ["Ses dimensions et son poids", "Sa couleur", "Sa date d’achat"],
      0,
      "Les dimensions et le poids permettent de vérifier la compatibilité avec les capacités du véhicule avant de confirmer la course.",
    ],
    [
      "Gestion Moto-taxi",
      "Vous roulez 9 km pour rejoindre le passager, puis 27 km avec lui. Quelle part du trajet est effectuée sans passager ?",
      ["33 %", "25 %", "75 %"],
      1,
      "Le trajet complet est de 9 + 27 = 36 km. La part sans passager est de 9 ÷ 36 × 100 = 25 %.",
    ],
  ],
};
const common: Exercise[] = [
  [
    "Organisation",
    "Votre passager souhaite arriver à 10 h. Le trajet prend 35 minutes. Avec 10 minutes de marge, quand partir au plus tard ?",
    ["9 h 15", "9 h 25", "9 h 35"],
    0,
    "Il faut prévoir 35 + 10 = 45 minutes. En retirant 45 minutes à 10 h, on obtient 9 h 15.",
  ],
  [
    "Anglais",
    "Le client dit « Could I have a receipt, please? ». Que souhaite-t-il ?",
    ["Modifier le trajet", "Ouvrir la fenêtre", "Obtenir un reçu"],
    2,
    "« A receipt » signifie « un reçu ». La formule « Could I have » introduit une demande polie.",
  ],
  [
    "Gestion",
    "Trois courses vous ont rapporté 18 €, 24 € et 30 €. Quel est le montant moyen par course ?",
    ["22 €", "24 €", "26 €"],
    1,
    "Additionnez les trois montants, puis divisez par trois. Vous obtenez 72 ÷ 3 = 24 €.",
  ],
  [
    "Français",
    "Quel message est correctement rédigé ?",
    ["Je vous attends à l’entrée.", "Je vous attendez à l’entrée.", "Je vous attendent à l’entrée."],
    0,
    "Le sujet est « je ». Le verbe « attendre » au présent s’écrit donc « j’attends », même si « vous » se trouve devant le verbe.",
  ],
  [
    "Organisation",
    "Vous rejoignez un client en 18 minutes puis réalisez une course de 47 minutes. Quelle est la durée totale ?",
    ["55 minutes", "1 h 15", "1 h 05"],
    2,
    "18 + 47 = 65 minutes. Les 60 premières minutes forment une heure et il reste 5 minutes.",
  ],
  [
    "Anglais",
    "Comment demandez-vous poliment au passager où il souhaite descendre ?",
    ["Where did you arrive from?", "Where would you like to get off?", "Would you like to pay by card?"],
    1,
    "« To get off » veut dire « descendre ». Les deux autres phrases concernent la provenance et le paiement.",
  ],
  [
    "Gestion",
    "Une dépense mensuelle de 120 € est répartie sur 20 journées de travail. À combien revient-elle par journée ?",
    ["6 €", "12 €", "24 €"],
    0,
    "Le coût par journée se calcule en divisant 120 € par 20, soit 6 €.",
  ],
];

const jobs = Object.keys(lessons) as Job[];
const tabs = { practice: "Quiz", guide: "Fiche", timed: "Mini-examen" };
const benefits = [
  { icon: BookOpen, label: "Fiches de cours", body: "Une règle et son exemple." },
  { icon: Check, label: "Quiz corrigé", body: "3 questions expliquées." },
  { icon: Clock, label: "Mini-examen", body: "2 questions en une minute." },
  { icon: Award, label: "Résultats", body: "Votre score et les points à revoir." },
];

function trial(job: Job): Exercise[] {
  const [a, b, c] = specialized[job];
  return [a, ...common.slice(0, 3), b, ...common.slice(3, 6), c, common[6]];
}

type Mode = keyof typeof tabs | "trial";
interface Attempt {
  step: number;
  answers: number[];
  deadline?: number;
}

const blank: Attempt = { step: 0, answers: [] };

export default function Campus({ job, onOffer, onQuote, onGuarantee, onRevision }: Props) {
  // A test drive never writes to the visitor's application. Keep each attempt independent.
  const [subject, setSubject] = useState(job);
  const [mode, setMode] = useState<Mode>("practice");
  const [attempts, setAttempts] = useState<Record<string, Attempt>>({});
  const [now, setNow] = useState(Date.now);
  const panel = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    setSubject(job);
    setMode("practice");
  }, [job]);

  const lesson = lessons[subject];
  const timed = mode === "timed";
  const key = subject + "-" + mode;
  const { step, answers, deadline } = attempts[key] ?? blank;
  const exercises: Exercise[] =
    mode === "trial"
      ? trial(subject)
      : (timed ? lesson.timed : lesson.practice).map((q) => [lesson.name, ...q]);
  const count = exercises.length;
  const score = answers.filter((answer, i) => answer === exercises[i][3]).length;
  const seconds = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 60;
  const finished = step >= count || seconds === 0;
  const feedback = !timed && answers[step] !== undefined;
  const trialLabel = "Essayer " + catalog.questionsEssai + " questions";

  // Clock keeps running while the user visits another tab or exercise.
  useEffect(() => {
    if (!deadline || finished) return;
    function tick() {
      if (Date.now() >= deadline && panel.current?.contains(document.activeElement)) {
        moveFocus.current = true;
      }
      setNow(Date.now());
    }
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, finished]);

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const target = panel.current?.querySelector<HTMLElement>("[data-focus]");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: "nearest" });
  });

  function select(next: Mode, nextJob = subject) {
    moveFocus.current = true;
    setSubject(nextJob);
    setMode(next);
    setNow(Date.now());
  }

  function update(attempt: Attempt) {
    moveFocus.current = true;
    setAttempts((prev) => ({ ...prev, [key]: attempt }));
    setNow(Date.now());
  }

  function pick(choice: number) {
    if (feedback || finished) return;
    if (deadline && Date.now() >= deadline) {
      moveFocus.current = true;
      setNow(Date.now());
      return;
    }
    update({ answers: [...answers, choice], step: timed ? step + 1 : step, deadline });
  }

  function content() {
    if (mode === "guide") {
      const [title, rule, example] = lesson.guide;
      return (
        <>
          <h3 data-focus tabIndex={-1}>
            {title}
          </h3>
          <p>{rule}</p>
          <p className="cp-note">{example}</p>
          <button type="button" className="cp-next" onClick={() => select("practice")}>
            Revenir au quiz
          </button>
        </>
      );
    }
    if (timed && !deadline) {
      return (
        <>
          <h3 data-focus tabIndex={-1}>
            Deux questions en une minute
          </h3>
          <p>Les corrections s’affichent à la fin. Le chrono continue si vous changez d’onglet.</p>
          <button
            type="button"
            className="cp-next"
            onClick={() => update({ ...blank, deadline: Date.now() + 60_000 })}
          >
            Commencer
          </button>
        </>
      );
    }
    if (finished) {
      return (
        <>
          <h3 data-focus tabIndex={-1}>
            {seconds === 0 && "Temps écoulé. "}Votre résultat · {score}/{count}
          </h3>
          <p>Ouvrez une question pour revoir la réponse.</p>
          {exercises.map(([topic, text, options, correct, why], i) => (
            <details key={text}>
              <summary>
                {i + 1}. {topic} · {answers[i] === correct ? "Réussi" : "À revoir"}
              </summary>
              <p>{text}</p>
              <p>Votre réponse · {options[answers[i]] ?? "Sans réponse"}</p>
              <strong>Solution · {options[correct]}</strong>
              <p>{why}</p>
            </details>
          ))}
          <button type="button" className="cp-next" onClick={() => update(blank)}>
            Recommencer
          </button>
          {mode !== "trial" && (
            <button type="button" className="cp-link" onClick={() => select("trial")}>
              {trialLabel}
            </button>
          )}
        </>
      );
    }

    const [topic, text, options, correct, why] = exercises[step];
    return (
      <>
        <div className="cp-meta">
          <span>
            {mode === "practice" ? "Question" : timed ? "Mini-examen" : "Essai"} {step + 1} sur {count}
          </span>
          {timed && <span role="timer">{seconds} s</span>}
          {mode === "trial" && <span>{topic}</span>}
        </div>
        <h3 id="cp-question" data-focus={!feedback || undefined} tabIndex={-1}>
          {text}
        </h3>
        <div role="group" aria-labelledby="cp-question" className="cp-answers">
          {options.map((option, i) => (
            <button
              type="button"
              key={option}
              disabled={feedback}
              onClick={() => pick(i)}
              className={
                feedback ? (i === correct ? "cp-correct" : i === answers[step] ? "cp-miss" : "") : ""
              }
            >
              <span aria-hidden="true">{String.fromCharCode(i + 65)}</span>
              {option}
              {feedback && i === correct && <Check size={18} aria-label="Bonne réponse" />}
            </button>
          ))}
        </div>
        {feedback && (
          <>
            <div className="cp-note" data-focus tabIndex={-1}>
              <strong>
                {correct === answers[step]
                  ? "Bonne réponse !"
                  : "À revoir. Réponse attendue · " + options[correct]}
              </strong>
              <p>{why}</p>
            </div>
            <button type="button" className="cp-next" onClick={() => update({ answers, step: step + 1 })}>
              {step + 1 === count ? "Voir le résultat" : "Question suivante"}
            </button>
            {mode === "practice" && (
              <button type="button" className="cp-link" onClick={() => select("trial")}>
                {trialLabel}
              </button>
            )}
          </>
        )}
      </>
    );
  }

  return (
    <section className="v52-campus" id="campus" aria-labelledby="cp-title">
      <div className="cp-grid">
        <div className="cp-intro">
          <div className="cp-eyebrow">T3P Campus</div>
          <h2 id="cp-title">
            Révisez <span>à votre rythme</span>
          </h2>
          <p>Entraînez-vous sur votre téléphone et comprenez vos erreurs, une question à la fois.</p>
          <ul className="cp-benefits">
            {benefits.map(({ icon: Icon, label, body }) => (
              <li key={label}>
                <strong>
                  <Icon size={18} aria-hidden />
                  {label}
                </strong>
                {body}
              </li>
            ))}
          </ul>
          <strong>Quel métier voulez-vous essayer ?</strong>
          <div className="cp-jobs" role="group" aria-label="Métier de démonstration">
            {jobs.map((j) => (
              <button
                type="button"
                key={j}
                aria-pressed={subject === j}
                onClick={() => select("practice", j)}
              >
                {lessons[j].name}
              </button>
            ))}
          </div>
        </div>
        <div className="cp-art">
          <svg
            className="cp-map"
            aria-hidden="true"
            viewBox="0 0 480 640"
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d="M-20 312L524 38M-40 426L415 4M132 -10L477 584M-40 575L500 337M220 650L355 -20"
              stroke="#fff"
              opacity=".09"
              strokeWidth="8"
            />
            <path
              d="M-5 537Q107 500 122 345L391 198Q423 183 423 104L500 48"
              stroke="#e7c173"
              strokeWidth="2"
            />
            <circle cx="423" cy="104" r="7" stroke="#e7c173" strokeWidth="3" fill="#103628" />
          </svg>
          <div className="cp-phone">
            <div className="cp-status" aria-hidden="true">
              <strong>9:41</strong>
              <i />
              <span>
                <Signal />
                <Wifi />
                <BatteryFull />
              </span>
            </div>
            <div className="cp-bar">
              <strong>
                T3P <span>Campus</span>
              </strong>
              <small>
                {mode === "trial" ? "Essai" : "Aperçu"} · {lesson.name}
              </small>
            </div>
            <div className="cp-tabs" role="group" aria-label="Activité Campus">
              {(Object.keys(tabs) as (keyof typeof tabs)[]).map((tab) => (
                <button type="button" key={tab} aria-pressed={mode === tab} onClick={() => select(tab)}>
                  {tabs[tab]}
                </button>
              ))}
            </div>
            <div className="cp-panel" ref={panel}>
              {content()}
            </div>
            {mode !== "guide" && (
              <div className="cp-progress">
                <span>
                  {timed && !finished ? (
                    "Mini-examen"
                  ) : (
                    <>
                      Mon score{" "}
                      <b>
                        {score}/{count}
                      </b>
                    </>
                  )}
                </span>
                <span>
                  Questions · {answers.length}/{count}
                </span>
                <progress max={count} value={answers.length} aria-label="Questions traitées" />
              </div>
            )}
          </div>
        </div>
        <div className="cp-trial">
          <button
            type="button"
            className="cp-start"
            onClick={() => select(mode === "trial" ? "practice" : "trial")}
          >
            {mode === "trial" ? "Retour à l’aperçu" : trialLabel}
          </button>
          <span>Gratuit, sans inscription</span>
        </div>
        <div className="cp-offer">
          <strong>Première carte en ligne · {catalog.prixFormationEnLigne} €</strong>
          <p>
            Théorie, suivi jusqu’à l’examen et frais du premier passage inclus. Au premier passage, conduite
            et véhicule sur devis.
          </p>
          <div className="cp-links">
            <button type="button" onClick={() => onOffer(subject)}>
              Choisir la formation à {catalog.prixFormationEnLigne} €
            </button>
            <button type="button" onClick={() => onQuote(subject)}>
              Demander un devis pour la pratique
            </button>
            <button type="button" onClick={onRevision}>
              Révisions seules · {catalog.prixAcces} € pour {catalog.dureeAccesMois} mois
            </button>
            <button type="button" onClick={onGuarantee}>
              Garantie en cas d’échec
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
