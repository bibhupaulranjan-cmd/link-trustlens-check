import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { getCurrentFirebaseUser } = await import("@/lib/firebase-service");
    if (!(await getCurrentFirebaseUser())) throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
