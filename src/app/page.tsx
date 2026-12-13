import { redirect } from "next/navigation";

// pusatperizinan.web.id — root langsung ke dashboard admin
export default function Home() {
  redirect("/admin");
}
