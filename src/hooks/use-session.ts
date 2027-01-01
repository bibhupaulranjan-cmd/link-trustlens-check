import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import type { FirebaseProfile } from "@/lib/firebase-service";

export function useSessionUser() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<FirebaseProfile | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    let profileRequest = 0;
    let unsubscribe: (() => void) | undefined;

    void import("@/lib/firebase-service")
      .then(({ ensureUserProfile, watchFirebaseAuth }) => {
        if (!active) return;
        unsubscribe = watchFirebaseAuth((nextUser) => {
          const currentRequest = ++profileRequest;
          setUser(nextUser);
          setReady(true);
          setProfile(null);
          if (!nextUser) {
            return;
          }
          void ensureUserProfile(nextUser)
            .then((nextProfile) => {
              if (active && currentRequest === profileRequest) setProfile(nextProfile);
            })
            .catch(() => {
              if (active && currentRequest === profileRequest) setProfile(null);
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
