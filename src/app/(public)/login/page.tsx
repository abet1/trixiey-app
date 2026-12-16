import { redirect } from "next/navigation";
import { principal } from "@/server/auth/session";
import { identityConfig } from "@/server/auth/policy";
import { Daisies } from "@/components/daisies";
import { Invitation } from "./invitation";

export default async function Login() {
  if (await principal()) redirect("/");
  const configured = !!identityConfig(process.env);
  return <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-6 py-12 text-center">
    <Daisies/>
    <h1 className="mt-3 font-display text-6xl">Bloom</h1>
    <p className="mt-3 text-lg">A little space to grow.</p>
    <div className="mt-10 w-full rounded-panel bg-vanilla px-5 py-7">
      <h2 className="section-title">Welcome back</h2>
      <div className="mt-4 text-meta"><Invitation enabled={configured}/></div>
    </div>
  </main>;
}
