import type { Metadata } from "next";
import { RfqEditor } from "@/components/rfq/rfq-editor";
import type { RawParams } from "@/lib/catalog-query";

export const metadata: Metadata = { title: "Заявка" };

export default async function RfqPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const code = [(await searchParams).code].flat()[0] ?? "";
  return <RfqEditor initialCode={code.slice(0, 200)} />;
}
