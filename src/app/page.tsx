"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Force redirect to login page - this will work even if middleware fails
    console.log("Root page: Redirecting to /login");
    router.push("/login");
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#22d3ee]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-foreground mx-auto mb-4" />
        <p className="text-sm text-black">Redirecting to login...</p>
      </div>
    </div>
  );
}
