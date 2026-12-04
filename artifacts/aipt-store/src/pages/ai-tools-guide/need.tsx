import { useParams } from "wouter";
import { GuideListPage } from "@/components/ai-tools-guide/list-page";

export default function AiToolsGuideNeed() {
  const { key = "" } = useParams<{ key: string }>();
  return <GuideListPage key={`need-${key}`} kind="need" slug={key} />;
}
