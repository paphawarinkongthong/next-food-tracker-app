"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import bcrypt from "bcryptjs";

export const dynamic = "force-static";

export default function LoginPage() {
  // Local UI state
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // alertStyled: creates a simple centered modal to display messages to users.
  // It does not change authentication logic — purely UI feedback.
  const alertStyled = (message: string, success: boolean) => {
    if (typeof window === "undefined") return;
    const color = success ? "bg-sky-600" : "bg-red-600";
    const div = document.createElement("div");
    div.className = `fixed inset-0 flex items-center justify-center z-50`;
    div.innerHTML = `
      <div class='${color} text-white px-8 py-5 rounded-lg shadow-lg text-center'>
        <p class='text-base font-medium'>${message}</p>
        <button id='okBtn' class='mt-3 bg-white text-black px-4 py-2 rounded'>OK</button>
      </div>
    `;
    document.body.appendChild(div);
    document
      .getElementById("okBtn")
      ?.addEventListener("click", () => div.remove());
  };

  // handleInputChange: synchronizes input fields to local state.
  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = event.target;
    if (id === "email") setEmail(value);
    if (id === "password") setPassword(value);
  };

  // handleLogin: performs lookup in Supabase, password check (bcrypt or plain),
  // saves user_id to localStorage and navigates to dashboard on success.
  const handleLogin = async () => {
    if (!email || !password) {
      alertStyled("กรุณากรอกอีเมลและรหัสผ่าน", false);
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("user_tb")
        .select("user_id, email, password")
        .eq("email", email)
        .maybeSingle();

      if (error || !data) {
        alertStyled("ไม่พบบัญชีนี้ในระบบ", false);
        return;
      }

      const stored = data.password as string;
      let isMatch = false;

      if (typeof stored === "string" && stored.startsWith("$2")) {
        isMatch = await bcrypt.compare(password, stored);
      } else {
        isMatch = password === stored;
        if (isMatch) {
          // Improve storage security: hash plain password after first successful login.
          const newHashed = await bcrypt.hash(password, 10);
          await supabase
            .from("user_tb")
            .update({ password: newHashed })
            .eq("user_id", data.user_id);
        }
      }

      if (!isMatch) {
        alertStyled("รหัสผ่านไม่ถูกต้อง", false);
        return;
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("user_id", data.user_id);
      }

      alertStyled("เข้าสู่ระบบสำเร็จ!", true);
      router.push(`/dashboard/${data.user_id}`);
    } catch {
      alertStyled("เกิดข้อผิดพลาดในการเข้าสู่ระบบ", false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-100 p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-sky-600 mb-2">
          เข้าสู่ระบบ
        </h1>
        <p className="text-sm text-slate-500 mb-6">
          กรุณาเข้าสู่ระบบเพื่อใช้งาน
        </p>

        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label htmlFor="email" className="block text-sm text-slate-600">
              อีเมล
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm text-slate-600">
              รหัสผ่าน
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={handleInputChange}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                aria-label="toggle password"
              >
                {showPassword ? "ซ่อน" : "แสดง"}
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white font-medium hover:brightness-95"
            >
              {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="flex-1 rounded-lg border border-slate-200 py-2 text-slate-700"
            >
              กลับหน้าแรก
            </button>
          </div>
        </form>

        <p className="mt-4 text-sm text-slate-500">
          ยังไม่มีบัญชี?{" "}
          <a href="/register" className="text-sky-600 font-medium">
            สมัครสมาชิก
          </a>
        </p>
      </div>
    </div>
  );
}
