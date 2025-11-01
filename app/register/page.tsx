"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import bcrypt from "bcryptjs";

export default function RegisterPage() {
  // Local UI state for registration form
  const [isMounted, setIsMounted] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [gender, setGender] = useState("");
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | ArrayBuffer | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    if (id === "fullName") setFullName(value);
    if (id === "email") setEmail(value);
    if (id === "password") setPassword(value);
  };

  const handleGenderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setGender(e.target.value);
  };

  // File selection updates preview and stores file for upload.
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteImage = () => {
    setProfileImage(null);
    setPreviewImage(null);
    const input = document.getElementById("profileImage") as HTMLInputElement;
    if (input) input.value = "";
  };

  // Reset form to empty state (UI only).
  const handleReset = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setGender("");
    setProfileImage(null);
    setPreviewImage(null);
    const fileInput = document.getElementById(
      "profileImage"
    ) as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  // handleSubmit: validate, check duplicates, hash password, upload image (optional),
  // then insert into Supabase table.
  const handleSubmit = async () => {
    if (!fullName || !email || !password || !gender) {
      alert("กรุณากรอกข้อมูลให้ครบถ้วน");
      return;
    }

    setLoading(true);
    try {
      const { data: existingUser, error: checkError } = await supabase
        .from("user_tb")
        .select("user_id")
        .eq("email", email)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingUser) {
        alert("อีเมลนี้ถูกใช้งานแล้ว");
        setLoading(false);
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      let imageUrl = null;
      if (profileImage) {
        const fileName = `${Date.now()}_${profileImage.name}`;
        const { error: imageError } = await supabase.storage
          .from("user_bk")
          .upload(fileName, profileImage);
        if (imageError) throw imageError;

        const { data: publicUrl } = supabase.storage
          .from("user_bk")
          .getPublicUrl(fileName);
        imageUrl = publicUrl.publicUrl;
      }

      const { error: insertError } = await supabase.from("user_tb").insert([
        {
          fullname: fullName,
          email,
          password: hashedPassword,
          gender,
          user_image_url: imageUrl,
          create_at: new Date().toISOString(),
        },
      ]);

      if (insertError) throw insertError;

      alert("ลงทะเบียนสำเร็จ");
      window.location.href = "/";
    } catch (error: unknown) {
      console.error(error);
      alert("ไม่สามารถบันทึกได้");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-sky-600 mb-2">ลงทะเบียน</h1>
        <p className="text-sm text-slate-500 mb-6">
          สร้างบัญชีเพื่อเริ่มติดตามมื้ออาหาร
        </p>

        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label htmlFor="fullName" className="block text-sm text-slate-600">
              ชื่อ-นามสกุล
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm text-slate-600">
              อีเมล
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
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
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPassword ? "ซ่อน" : "แสดง"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-600 mb-2">เพศ</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="gender"
                  value="ชาย"
                  checked={gender === "ชาย"}
                  onChange={handleGenderChange}
                />{" "}
                <span className="text-sm">ชาย</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="gender"
                  value="หญิง"
                  checked={gender === "หญิง"}
                  onChange={handleGenderChange}
                />{" "}
                <span className="text-sm">หญิง</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="gender"
                  value="อื่นๆ"
                  checked={gender === "อื่นๆ"}
                  onChange={handleGenderChange}
                />{" "}
                <span className="text-sm">อื่นๆ</span>
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="profileImage"
              className="block text-sm text-slate-600 mb-2"
            >
              รูปโปรไฟล์ (ไม่บังคับ)
            </label>
            <input
              id="profileImage"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="text-sm"
            />
            {previewImage && (
              <div className="mt-3">
                <img
                  src={previewImage as string}
                  alt="Preview"
                  className="w-24 h-24 rounded-full object-cover border"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteImage}
                    className="rounded-lg bg-red-50 px-3 py-1 text-red-600"
                  >
                    ลบ
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white"
            >
              ลงทะเบียน
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 rounded-lg border border-slate-200 py-2"
            >
              รีเซ็ต
            </button>
          </div>
        </form>

        <p className="mt-4 text-sm text-slate-500">
          มีบัญชีแล้ว?{" "}
          <Link href="/login" className="text-sky-600 font-medium">
            เข้าสู่ระบบ
          </Link>
        </p>
      </div>
    </div>
  );
}
