"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AddFoodPage() {
  const router = useRouter();
  // Local form state
  const [foodName, setFoodName] = useState("");
  const [mealType, setMealType] = useState("");
  const [foodDate, setFoodDate] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generic handler for text/select inputs
  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { id, value } = event.target;
    if (id === "foodName") setFoodName(value);
    if (id === "mealType") setMealType(value);
    if (id === "foodDate") setFoodDate(value);
  };

  // Handle file selection and preview generation
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  // Reset form to initial state (UI only)
  const handleReset = () => {
    setFoodName("");
    setMealType("");
    setFoodDate("");
    setPreviewImage(null);
    setImageFile(null);
    setError(null);
  };

  // handleSave: validate, upload image (optional), insert row into 'food_tb', then redirect.
  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!foodName.trim()) {
      setError("กรุณากรอกชื่ออาหาร");
      return;
    }
    if (!mealType) {
      setError("กรุณาเลือกมื้ออาหาร");
      return;
    }
    if (!foodDate) {
      setError("กรุณาเลือกวันที่");
      return;
    }

    const user_id = localStorage.getItem("user_id");
    if (!user_id) {
      setError("ไม่พบข้อมูลผู้ใช้ กรุณาเข้าสู่ระบบใหม่");
      router.push("/login");
      return;
    }

    setLoading(true);

    try {
      let food_image_url: string | null = null;

      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${user_id}_${Date.now()}.${fileExt}`;
        const filePath = `food_bk/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("food_bk")
          .upload(filePath, imageFile);
        if (uploadError) throw new Error("ไม่สามารถอัพโหลดรูปภาพได้");

        const { data } = supabase.storage
          .from("food_images")
          .getPublicUrl(filePath);
        food_image_url = data.publicUrl;
      }

      const { error: insertError } = await supabase.from("food_tb").insert({
        user_id,
        foodname: foodName,
        meal: mealType,
        fooddate_at: foodDate,
        food_image_url,
      });

      if (insertError) throw new Error("ไม่สามารถบันทึกข้อมูลได้");

      router.push("/dashboard/" + user_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-sky-600 mb-1">เพิ่มอาหาร</h1>
        <p className="text-sm text-slate-500 mb-4">บันทึกมื้ออาหารของคุณ</p>

        {error && <div className="mb-3 text-sm text-red-600">{error}</div>}

        <form className="space-y-4" onSubmit={handleSave}>
          <div>
            <label htmlFor="foodName" className="block text-sm text-slate-600">
              ชื่ออาหาร
            </label>
            <input
              id="foodName"
              value={foodName}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="mealType" className="block text-sm text-slate-600">
              มื้ออาหาร
            </label>
            <select
              id="mealType"
              value={mealType}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            >
              <option value="">เลือกประเภทมื้ออาหาร</option>
              <option value="breakfast">อาหารเช้า</option>
              <option value="lunch">อาหารกลางวัน</option>
              <option value="dinner">อาหารเย็น</option>
              <option value="snack">ของว่าง</option>
            </select>
          </div>

          <div>
            <label htmlFor="foodImage" className="block text-sm text-slate-600">
              รูปภาพอาหาร
            </label>
            <input
              id="foodImage"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="mt-1 text-sm"
            />
            {previewImage && (
              <img
                src={previewImage}
                alt="Food Preview"
                className="mt-3 w-36 h-36 object-cover rounded-md border"
              />
            )}
          </div>

          <div>
            <label htmlFor="foodDate" className="block text-sm text-slate-600">
              วันที่
            </label>
            <input
              id="foodDate"
              type="date"
              value={foodDate}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white"
            >
              {loading ? "กำลังบันทึก..." : "บันทึก"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="flex-1 rounded-lg border border-slate-200 py-2"
            >
              รีเซ็ต
            </button>
          </div>

          <div className="text-sm text-slate-500 text-center">
            <Link href="/dashboard/{user_id}" className="text-sky-600">
              ← กลับไปหน้าแดชบอร์ด
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
