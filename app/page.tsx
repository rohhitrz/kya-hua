import { redirect } from "next/navigation";

/** The public link opens on the part anyone can try. */
export default function Page() {
  redirect("/sample");
}
