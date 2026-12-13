import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { getCurrentFirebaseUser } = await import("@/lib/firebase-service");
    if (!(await getCurrentFirebaseUser())) throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
