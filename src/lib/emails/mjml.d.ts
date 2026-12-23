declare module "mjml" {
  interface Options {
    filePath?: string;
    ignoreIncludes?: boolean;
    keepComments?: boolean;
    validationLevel?: "strict" | "soft" | "skip";
  }
  export default function mjml2html(source: string, options?: Options): Promise<{ html: string }>;
}
