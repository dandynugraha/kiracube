// Fun Fact + real-world use case per sisi (static params untuk export).
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import FunFactClient from "./FunFactClient";

export function generateStaticParams() {
  return LEVEL_ORDER.map((face) => ({ face }));
}

export default async function FunFactPage({
  params,
}: {
  params: Promise<{ face: string }>;
}) {
  const { face } = await params;
  const faceKey = (face in FACES ? face : "front") as FaceKey;
  return <FunFactClient face={faceKey} />;
}
