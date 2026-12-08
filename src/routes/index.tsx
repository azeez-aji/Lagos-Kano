import { createFileRoute } from "@tanstack/react-router";
import { ClearwayApp } from "@/components/clearway/app";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <ClearwayApp />;
}
