import { KeyRound } from "lucide-react";
import { MovingFigure } from "./moving-figure";
import styles from "./room-story.module.css";

/** Who has kept the key of the room, in turn. */
const KEEPERS = [
  {
    name: "David Durán",
    text: "Coordinador general de @caefisica",
    href: "https://web.caefisica.workers.dev/personas/david-duran/",
  },
  {
    name: "Sergio Cordero",
    text: "Subcoordinador general de @caefisica",
    href: "https://web.caefisica.workers.dev/personas/sergio-cordero/",
  },
  {
    name: "Liuba Ramos",
    text: "Directora de comunicaciones de @caefisica",
    href: "https://web.caefisica.workers.dev/personas/liuba-ramos/",
  },
  {
    name: "Brayan Quispe",
    text: "Fue bibliotecario con Liuba y luego quedó a cargo",
  },
];

/** The page opens with the first row of readers, so these are the next ones. */
const FIRST_PLACE = 5;

/** The key of the room, passed along a line from one person to the next. */
export function RoomStory() {
  return (
    <ol className={styles.story}>
      {KEEPERS.map(({ name, text, href }, turn) => (
        <li key={name} className={styles.keeper}>
          <MovingFigure figure={null} place={FIRST_PLACE + turn} className={styles.figure} />
          <span aria-hidden className={styles.stop}>
            {turn === 0 && <KeyRound className="size-4" />}
          </span>
          <div className={styles.words}>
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
