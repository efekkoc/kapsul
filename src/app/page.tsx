import type { Metadata } from "next";
import { CreateCapsuleFlow } from "@/components/CreateCapsuleFlow";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return <CreateCapsuleFlow />;
}
