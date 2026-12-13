import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import type { FirebaseProfile } from "@/lib/firebase-service";

export function useSessionUser() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<FirebaseProfile | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void import("@/lib/firebase-service")
      .then(({ ensureUserProfile, watchFirebaseAuth }) => {
        if (!active) return;
        unsubscribe = watchFirebaseAuth((nextUser) => {
          setUser(nextUser);
          setReady(true);
          if (!nextUser) {
            setProfile(null);
            return;
          }
          void ensureUserProfile(nextUser)
            .then((nextProfile) => {
              if (active) setProfile(nextProfile);
            })
            .catch(() => {
              if (active) setProfile(null);
            });
        });
      })
      .catch(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);
  return { user, profile, ready };
}
