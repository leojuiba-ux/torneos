"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code" | "done">("email");
  const [message, setMessage] = useState("");
  useEffect(() => {
  supabase.auth.getUser().then(({ data }) => {
    if (data.user) {
      setStep("done");
      setMessage(`Has entrado como ${data.user.email}`);
    }
  });
}, []);
  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithOtp({
  email,
  options: { emailRedirectTo: `${window.location.origin}/login` },
});
    if (error) {
      setMessage(error.message);
    } else {
      setStep("code");
      setMessage("Te hemos enviado un correo.");
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: "email",
    });
    if (error) {
      setMessage(error.message);
    } else {
      setStep("done");
      setMessage("¡Has entrado correctamente!");
    }
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="titulo-1 mb-4">Entrar</h1>

      {step === "email" && (
        <form onSubmit={sendCode} className="flex flex-col gap-3">
          <input
            type="email"
            required
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="campo"
          />
          <button className="btn-primario">
            Enviar código
          </button>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={verifyCode} className="flex flex-col gap-3">
          <input
            required
            placeholder="Código del correo"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="campo"
          />
          <button className="btn-primario">Entrar</button>
        </form>
      )}

      {message && <p className="mt-4 text-sm">{message}</p>}

      {step === "done" && (
        <Link href="/" className="btn-primario mt-4">
          Ir a mis torneos
        </Link>
      )}
    </main>
  );
}