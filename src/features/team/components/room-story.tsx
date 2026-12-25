import { KeyRound } from "lucide-react";
import { MovingFigure } from "./moving-figure";
import styles from "./room-story.module.css";

/** Who has been in charge of the room, by year. The last one has the key today. */
const KEEPERS = [
  {
    year: 2023,
    name: "David Durán",
    text: "Coordinador general de @caefisica",
    href: "https://web.caefisica.workers.dev/personas/david-duran/",
  },
  {
    year: 2024,
    name: "Sergio Cordero",
    text: "Subcoordinador general de @caefisica",
    href: "https://web.caefisica.workers.dev/personas/sergio-cordero/",
  },
  {
    year: 2025,
    name: "Liuba Ramos",
    text: "Directora de comunicaciones de @caefisica",
    href: "https://web.caefisica.workers.dev/personas/liuba-ramos/",
  },
  {
    year: 2026,
    name: "Brayan Quispe",
    text: "Fue bibliotecario con Liuba y hoy tiene la llave",
  },
];

/** The page opens with the first row of readers, so these are the next ones. */
const FIRST_PLACE = 5;

/** A line of the people in charge, one for each year. The key is at its end. */
export function RoomStory() {
  return (
    <ol className={styles.story}>
      {KEEPERS.map(({ year, name, text, href }, turn) => (
        <li key={name} className={styles.keeper}>
          <MovingFigure figure={null} place={FIRST_PLACE + turn} className={styles.figure} />
          <span aria-hidden className={styles.stop}>
            {turn === KEEPERS.length - 1 && <KeyRound className="size-4" />}
          </span>
          <div className={styles.words}>
            <p className="text-sm text-muted-foreground tabular-nums">{year}</p>
            <h3 className="text-xl font-semibold">
              {href ? (
                <a href={href} className="underline decoration-1 underline-offset-4">
                  {name}
                </a>
              ) : (
                name
              )}
            </h3>
            <p className="mt-1 text-base text-pretty text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
