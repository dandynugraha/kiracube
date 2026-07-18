// Quiz per level (static params untuk export).
import QuizClient from "./QuizClient";

export function generateStaticParams() {
  return ["1", "2", "3", "4", "5", "6"].map((level) => ({ level }));
}

export default async function QuizPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level } = await params;
  const lv = Math.min(6, Math.max(1, parseInt(level, 10) || 1));
  return <QuizClient level={lv} />;
}
