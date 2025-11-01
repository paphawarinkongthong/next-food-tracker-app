"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Home() {
  const [isMounted, setIsMounted] = useState(false);

  // Ensure component is mounted to avoid hydration mismatch when using browser-only APIs.
  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <main className="w-full max-w-3xl mx-auto flex flex-col items-center gap-8">
        <div className="rounded-2xl p-8 w-full shadow-sm bg-white">
          <div className="flex flex-col items-center text-center gap-6">
            <Image
              src="/food_tracker.png"
              alt="Food Tracker Logo"
              width={220}
              height={220}
              className="rounded-lg"
            />

            <h1 className="text-4xl font-semibold text-sky-600">
              Food Tracker
            </h1>
            <p className="text-slate-600">Track your meals effortlessly.</p>

            <div className="mt-4 flex w-full gap-4">
              <Link href="/login" className="flex-1">
                <button className="w-full rounded-lg border border-sky-100 bg-sky-600/10 py-3 text-sky-700 font-medium hover:bg-sky-50 transition">
                  Login
                </button>
              </Link>
              <Link href="/register" className="flex-1">
                <button className="w-full rounded-lg bg-sky-600 py-3 text-white font-medium hover:brightness-95 transition">
                  Register
                </button>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
