/** Something the bot should say, named by what it is about so it is said once. */
export interface Notice {
  key: string;
  /** One of the two groups until the site answers the bot, or the address of a person. */
  to: "staff" | "public" | (string & {});
  text: string;
}
