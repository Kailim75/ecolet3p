import { useEffect, useRef } from "react";
import { Play } from "lucide-react";
import { loadFilmPoster, playClassFilm } from "./playClassFilm";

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
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => loadFilmPoster(link.current!), [name]);
  const poster = `/videos/${name}.webp`;
  return <figure className="class-film">
    <a ref={link} data-poster={poster} style={{ aspectRatio: `${width} / ${height}` }}
      href={`/videos/${name}.mp4`} aria-describedby={`description-${name}`}
      onClick={event => playClassFilm(event.nativeEvent, event.currentTarget)}>
      <noscript><img width={width} height={height} src={poster} loading="lazy" alt="" /></noscript>
      <span className="class-film-label">
        <Play size={19} fill="currentColor" aria-hidden />
        <span>{label} <small>{duration} s · Sans son</small></span>
      </span>
    </a>
    <figcaption>
      <span hidden id={`description-${name}`}>{description}</span>
      <span role="status" />
    </figcaption>
  </figure>;
}
