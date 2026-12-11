import { redirect } from "next/navigation";

export default function SelfServiceIndexPage() {
  redirect("/me/dashboard");
}
