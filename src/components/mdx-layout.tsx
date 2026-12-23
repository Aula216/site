import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";

export default function MdxLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <PageHead title={title} />
      <Page width="prose" className="grid gap-3 [&>h2:first-child]:mt-0">
        {children}
      </Page>
    </>
  );
}
