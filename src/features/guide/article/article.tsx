import styles from "./article.module.css";

export function Article({ children }: { children: React.ReactNode }) {
  return <div className={`${styles.article} max-w-measure`}>{children}</div>;
}
