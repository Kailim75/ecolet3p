import { Play } from "lucide-react";
import { playClassFilm } from "./playClassFilm";

const films = {
  "cours-montrouge": {
    width: 864, height: 486, duration: 7, label: "Voir un extrait",
    description: "À Montrouge, un formateur explique une diapositive aux élèves assis face à l’écran.",
  },
  "immersion-ecole": {
    width: 576, height: 720, duration: 17, label: "Immersion en salle",
    description: "Depuis l’entrée, on découvre la salle de cours. Plusieurs intervenants se relaient devant les élèves.",
  },
};

export default function ClassFilm({ name }: { name: keyof typeof films }) {
  const { width, height, duration, label, description } = films[name];
  return <figure className="class-film">
    <a href={`/videos/${name}.mp4`} aria-label={`${label}, ${duration} secondes sans son. ${description}`}
      onClick={event => playClassFilm(event.nativeEvent, event.currentTarget)}>
      <img width={width} height={height} src={`/videos/${name}.webp`} loading="lazy" decoding="async" alt={description} />
      <span className="class-film-label">
        <Play size={19} fill="currentColor" aria-hidden />
        <span>{label}<small>{duration} s · Sans son</small></span>
      </span>
    </a>
    <figcaption><span role="status" /></figcaption>
  </figure>;
}
