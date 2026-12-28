"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function AdminTabRedirect({ tab }: { tab: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(tab === "whatsapp" ? "/whatsapp-sim/" : `/admin/?tab=${encodeURIComponent(tab)}`);
  }, [router, tab]);
  return (
    <div className="py-24 text-center text-sm text-[#525866]">
      Opening {tab} module…
    </div>
  );
}
