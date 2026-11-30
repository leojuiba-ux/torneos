"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { VERSION_POLITICA } from "@/lib/perfil";

const CLAVE_POLITICA = "rondia_politica_ok";

// Si la persona marcó la casilla antes de pedir el código, registramos la aceptación en cuanto ya ha entrado
// (también cuando entra pulsando el enlace del correo, que recarga la página).
async function registrarAceptacion() {
  try {
    if (localStorage.getItem(CLAVE_POLITICA)) {
      const { error } = await supabase.rpc("aceptar_politica", { p_version: VERSION_POLITICA });
      if (!error) localStorage.removeItem(CLAVE_POLITICA);
    }
  } catch {}
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code" | "done">("email");
  const [message, setMessage] = useState("");
  const [acepto, setAcepto] = useState(false);
  useEffect(() => {
  supabase.auth.getUser().then(({ data }) => {
    if (data.user) {
      registrarAceptacion();
      setStep("done");
      setMessage(`Has entrado como ${data.user.email}`);
    }
  });
}, []);
  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    try {
      localStorage.setItem(CLAVE_POLITICA, "1");
    } catch {}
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
      await registrarAceptacion();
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
          <label className="flex items-start gap-2.5 text-sm leading-relaxed">
            <input
              type="checkbox"
              required
              checked={acepto}
              onChange={(e) => setAcepto(e.target.checked)}
              className="mt-1 h-5 w-5 flex-none accent-[#14532D]"
            />
            <span>
              He leído y acepto la{" "}
              <Link href="/politica" target="_blank" className="font-semibold text-bosque underline">
                política de privacidad
              </Link>
              . Mi perfil es privado por defecto y puedo cambiarlo cuando quiera.
            </span>
          </label>
          <button className="btn-primario">Enviar código</button>
          <p className="text-xs text-suave">Si eres menor de edad, pide permiso a tu madre, padre o tutor.</p>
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
