"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

// Devuelve el usuario que ha entrado (o null) y si todavía se está comprobando.
// Se actualiza solo cuando alguien entra o sale, sin recargar la página.
export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });
    const { data: suscripcion } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_IN" || evento === "SIGNED_OUT" || evento === "USER_UPDATED") {
        setUser(sesion?.user ?? null);
      }
    });
    return () => suscripcion.subscription.unsubscribe();
  }, []);

  return { user, loading };
}
