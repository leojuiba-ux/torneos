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
      setMessage("");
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
    <main className="mx-auto max-w-md p-6">
      {step === "email" && (
        <form onSubmit={sendCode} className="flex flex-col gap-4">
          <h1 className="titulo-1">Entrar</h1>
          <p className="leading-relaxed text-suave">
            Escribe tu correo y te enviaremos un código. Sin contraseñas.
          </p>
          <label className="etiqueta">
            Correo
            <input
              type="email"
              required
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="campo"
            />
          </label>
          <button className="btn-primario">Enviar código</button>
          {message && <p className="text-sm text-arcilla-oscura">{message}</p>}
        </form>
      )}

      {step === "code" && (
        <form onSubmit={verifyCode} className="flex flex-col gap-4">
          <h1 className="titulo-1">Revisa tu correo</h1>
          <p className="leading-relaxed text-suave">
            Te hemos enviado un código a <strong className="text-tinta">{email}</strong>. Escríbelo aquí o
            pulsa el botón del correo.
          </p>
          <label className="etiqueta">
            Código
            <input
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="campo campo-codigo"
            />
          </label>
          <button className="btn-primario">Entrar</button>
          {message && <p className="text-sm text-arcilla-oscura">{message}</p>}
          <p className="text-sm text-suave">
            ¿No llega? Mira en spam o pide otro código al cabo de un minuto.
          </p>
        </form>
      )}

      {step === "done" && (
        <div className="flex flex-col gap-4">
          <h1 className="titulo-1">Ya estás dentro</h1>
          {message && <p className="leading-relaxed text-suave">{message}</p>}
          <Link href="/" className="btn-primario">
            Ir a mis torneos
          </Link>
        </div>
      )}
    </main>
  );
}
