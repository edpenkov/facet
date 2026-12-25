import DesignSystem from "@/facet/DesignSystem";

export default async function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  return <DesignSystem only={(await searchParams).c} />;
}
