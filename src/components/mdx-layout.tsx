import { ReaderPage } from "@/components/layout/reader-page";

export default function MdxLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <ReaderPage title={title}>
      <div className="grid max-w-measure gap-3 [&>h2:first-child]:mt-0">{children}</div>
    </ReaderPage>
  );
}
