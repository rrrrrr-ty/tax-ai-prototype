"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Auth from "../components/Auth";
import Chat from "../components/Chat";

export default function Page() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setLoggedIn(!!data.user);
      setReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setLoggedIn(!!session?.user);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) return null;
  if (!loggedIn) return <Auth />;

  return <Chat />;
}
