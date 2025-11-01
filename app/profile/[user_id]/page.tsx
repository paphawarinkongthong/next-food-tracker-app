"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

interface UserData {
  user_id: string;
  fullname: string | null;
  email: string | null;
  password: string | null;
  gender: string | null;
  user_image_url: string | null;
  create_at: string;
  update_at: string;
}

interface UpdateData {
  fullname: string;
  email: string;
  gender: string;
  user_image_url: string | null;
  update_at: string;
  password?: string;
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();

  // Local form state
  const [userId, setUserId] = useState<string>("");
  const [fullname, setFullname] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  // Load user data from Supabase using route param user_id.
  useEffect(() => {
    async function loadUserData(): Promise<void> {
      try {
        const user_id = params.user_id as string;
        setUserId(user_id);

        const { data, error } = await supabase
          .from("user_tb")
          .select("*")
          .eq("user_id", user_id)
          .single();

        if (error) {
          console.error("Error loading user data:", error);
          alert("ไม่สามารถโหลดข้อมูลได้");
          return;
        }

        if (data) {
          const userData = data as UserData;
          setFullname(userData.fullname || "");
          setEmail(userData.email || "");
          setGender(userData.gender || "");
          setImagePreview(userData.user_image_url || null);
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadUserData();
  }, [params.user_id, supabase]);

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ): void => {
    const { id, value } = event.target;
    if (id === "fullname") setFullname(value);
    else if (id === "email") setEmail(value);
    else if (id === "password") setPassword(value);
    else if (id === "gender") setGender(value);
  };

  // Handle local file selection and preview generation
  const handleImageChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = (): void => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  // Delete profile image (sets DB user_image_url to null)
  const handleDeleteImage = async (): Promise<void> => {
    if (window.confirm("คุณต้องการลบรูปโปรไฟล์ใช่หรือไม่?")) {
      setImagePreview(null);
      setImageFile(null);

      const { error } = await supabase
        .from("user_tb")
        .update({ user_image_url: null })
        .eq("user_id", userId);
      if (error) {
        console.error("Error deleting image:", error);
        alert("ไม่สามารถลบรูปได้");
      } else {
        alert("ลบรูปโปรไฟล์สำเร็จ");
      }
    }
  };

  // Reset UI to the current data from database (re-fetch)
  const handleReset = async (): Promise<void> => {
    if (window.confirm("คุณต้องการรีเซ็ตข้อมูลกลับไปเป็นค่าเดิมใช่หรือไม่?")) {
      setLoading(true);

      const { data, error } = await supabase
        .from("user_tb")
        .select("*")
        .eq("user_id", userId)
        .single();
      if (!error && data) {
        const userData = data as UserData;
        setFullname(userData.fullname || "");
        setEmail(userData.email || "");
        setGender(userData.gender || "");
        setImagePreview(userData.user_image_url || null);
        setPassword("");
        setImageFile(null);
      }

      setLoading(false);
    }
  };

  // handleSave: upload new image if present, prepare update object and call Supabase update.
  const handleSave = async (): Promise<void> => {
    try {
      setSaving(true);

      let imageUrl: string | null = imagePreview;

      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${userId}-${Date.now()}.${fileExt}`;
        const filePath = `profile-images/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("user_bk")
          .upload(filePath, imageFile);
        if (uploadError) {
          console.error("Error uploading image:", uploadError);
          alert("ไม่สามารถอัพโหลดรูปได้");
          setSaving(false);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("user-images")
          .getPublicUrl(filePath);
        imageUrl = urlData.publicUrl;
      }

      const updateData: UpdateData = {
        fullname,
        email,
        gender,
        user_image_url: imageUrl,
        update_at: new Date().toISOString(),
      };

      if (password) {
        updateData.password = password; // In production, hash the password before storing.
      }

      const { error } = await supabase
        .from("user_tb")
        .update(updateData)
        .eq("user_id", userId);

      if (error) {
        console.error("Error updating profile:", error);
        alert("ไม่สามารถบันทึกข้อมูลได้");
      } else {
        alert("บันทึกข้อมูลสำเร็จ");
        router.push(`/dashboard/${userId}`);
      }
    } catch (error) {
      console.error("Error:", error);
      alert("เกิดข้อผิดพลาด");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-slate-700">
        <div className="text-xl">กำลังโหลดข้อมูล...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-sky-600 mb-1">
          แก้ไขข้อมูลส่วนตัว
        </h1>
        <p className="text-sm text-slate-500 mb-4">ปรับปรุงข้อมูลบัญชีของคุณ</p>

        <div className="space-y-4">
          <div className="flex flex-col items-center">
            <div className="mb-3 h-28 w-28 overflow-hidden rounded-full border">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Profile Preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-slate-400">
                  ไม่มีรูป
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <label
                htmlFor="image"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm cursor-pointer"
              >
                เลือกรูปโปรไฟล์
                <input
                  type="file"
                  id="image"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />
              </label>
              {imagePreview && (
                <button
                  type="button"
                  onClick={handleDeleteImage}
                  className="rounded-lg border border-red-100 px-3 py-2 text-red-600"
                >
                  ลบรูป
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="fullname" className="block text-sm text-slate-600">
              ชื่อ-นามสกุล
            </label>
            <input
              id="fullname"
              value={fullname}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm text-slate-600">
              อีเมล
            </label>
            <input
              id="email"
              value={email}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="gender" className="block text-sm text-slate-600">
              เพศ
            </label>
            <select
              id="gender"
              value={gender}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            >
              <option value="">เลือกเพศ</option>
              <option value="male">ชาย</option>
              <option value="female">หญิง</option>
              <option value="other">อื่นๆ</option>
            </select>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm text-slate-600">
              รหัสผ่านใหม่
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
            <p className="text-xs text-slate-500 mt-1">
              เว้นไว้หากไม่ต้องการเปลี่ยนรหัสผ่าน
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white"
            >
              {saving ? "กำลังบันทึก..." : "บันทึก"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="flex-1 rounded-lg border border-slate-200 py-2"
            >
              รีเซ็ต
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
