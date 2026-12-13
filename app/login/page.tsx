"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CLAVE_POLITICA, registrarAceptacion } from "@/lib/politica";
import Turnstile from "@/app/components/turnstile";

const CLAVE_TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code" | "done">("email");
  const [message, setMessage] = useState("");
  const [acepto, setAcepto] = useState(false);
  // Anti-spam: campo trampa que solo rellenan los robots, y tiempo mínimo desde que se abre la pantalla.
  const [trampa, setTrampa] = useState("");
  const [abierta] = useState(() => Date.now());
  const [ultimoEnvio, setUltimoEnvio] = useState(0);
  const [captcha, setCaptcha] = useState("");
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
    if (trampa) return; // un robot rellenó el campo oculto: se ignora sin avisar
    if (Date.now() - abierta < 1500) {
      setMessage("Un momento… inténtalo de nuevo.");
      return;
    }
    if (Date.now() - ultimoEnvio < 30_000) {
      setMessage("Espera unos segundos antes de pedir otro código.");
      return;
    }
    if (CLAVE_TURNSTILE && !captcha) {
      setMessage("Confirma que no eres un robot.");
      return;
    }
    setUltimoEnvio(Date.now());
    try {
      localStorage.setItem(CLAVE_POLITICA, "1");
    } catch {}
    const { error } = await supabase.auth.signInWithOtp({
  email: email.trim().toLowerCase(),
  options: { emailRedirectTo: `${window.location.origin}/login`, ...(captcha ? { captchaToken: captcha } : {}) },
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
      email: email.trim().toLowerCase(),
      token: code.trim(),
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
              maxLength={254}
              autoComplete="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="campo"
            />
          </label>
          {/* Campo trampa anti-spam: invisible para las personas. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              No rellenar
              <input tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} name="sitio_web" />
            </label>
          </div>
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
               y tengo 14 años o más (o mi madre, padre o tutor ha autorizado mi cuenta).
            </span>
          </label>
          {CLAVE_TURNSTILE && <Turnstile claveSitio={CLAVE_TURNSTILE} alResolver={setCaptcha} />}
          <button className="btn-primario">Enviar código</button>
          <p className="text-xs text-suave">Para tener cuenta hay que tener 14 años. Con menos, hace falta autorización previa de tu madre, padre o tutor (info@gorondia.com).</p>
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
              pattern="[0-9]{6,8}"
              maxLength={8}
              title="El código tiene entre 6 y 8 números"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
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
