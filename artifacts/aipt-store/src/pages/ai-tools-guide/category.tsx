import { useParams } from "wouter";
import { GuideListPage } from "@/components/ai-tools-guide/list-page";

export default function AiToolsGuideCategory() {
  const { key = "" } = useParams<{ key: string }>();
  return <GuideListPage key={`category-${key}`} kind="category" slug={key} />;
}
