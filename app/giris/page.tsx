"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  phone: string;
  first_name: string;
  last_name: string;
  email: string;
  branch: string;
  gender: "male" | "female";
};

export default function LoginPage() {
  const [step, setStep] = useState<"phone" | "otp" | "profile" | "done">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [profile, setProfile] = useState({ first_name: "", last_name: "", email: "", branch: "", gender: "male" as "male" | "female" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [branches, setBranches] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    async function loadBranches() {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data: period, error: periodError } = await supabase
          .from("appointment_periods").select("id").eq("slug", "132-donem-dhy-2026").single();
        if (periodError) throw periodError;
        const { data, error: branchError } = await supabase
          .from("positions").select("branch").eq("period_id", period.id).limit(5000);
        if (branchError) throw branchError;
        const values = [...new Set((data ?? []).map((row) => row.branch).filter((value): value is string => Boolean(value?.trim())))];
        values.sort((a, b) => a.localeCompare(b, "tr"));
        if (active) setBranches(values);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Branş listesi yüklenemedi.");
      }
    }
    void loadBranches();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function checkExistingSession() {
      try {
        const supabase = await getSupabaseBrowserClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase.from("candidate_profiles").select("*").eq("id", user.id).maybeSingle();
        if (active && data) {
          setPhone(data.phone);
          setProfile({
            first_name: data.first_name,
            last_name: data.last_name,
            email: data.email,
            branch: data.branch,
            gender: data.gender,
          });
          setStep("done");
        }
      } catch {
        // İlk açılışta oturum bulunmaması normaldir.
      }
    }
    void checkExistingSession();
    return () => { active = false; };
  }, []);

  function normalizePhone(value: string) {
    return value.replace(/[^0-9+]/g, "");
  }

  async function submitPhone(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const normalized = normalizePhone(phone);
    if (!/^\+?\d{10,15}$/.test(normalized)) {
      setError("Geçerli bir telefon numarası girin. Örnek: 05XXXXXXXXX");
      return;
    }
    try {
      const supabase = await getSupabaseBrowserClient();
      const { data: alreadyRegistered, error: lookupError } = await supabase.rpc("candidate_phone_exists", { p_phone: normalized });
      if (lookupError) throw lookupError;
      if (alreadyRegistered) {
        window.location.href = "/";
        return;
      }
      setPhone(normalized);
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Telefon numarası kontrol edilemedi.");
    } finally {
      setLoading(false);
    }
  }

  async function submitOtp(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (code !== "123456") {
      setError("Doğrulama kodu hatalı. Test kodu: 123456");
      return;
    }
    setLoading(true);
    try {
      const supabase = await getSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInAnonymously();
      if (authError) throw authError;
      setStep("profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Geçici oturum oluşturulamadı.");
    } finally {
      setLoading(false);
    }
  }

  async function submitProfile(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = await getSupabaseBrowserClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Oturum bulunamadı. Lütfen yeniden giriş yapın.");
      const { error: saveError } = await supabase.from("candidate_profiles").upsert({
        id: user.id,
        phone,
        first_name: profile.first_name.trim(),
        last_name: profile.last_name.trim(),
        email: profile.email.trim().toLowerCase(),
        branch: profile.branch.trim(),
        gender: profile.gender,
        updated_at: new Date().toISOString(),
      });
      if (saveError) throw saveError;
      setStep("done");
      setMessage("Bilgileriniz kaydedildi.");
    } catch (err) {
      const detail = err && typeof err === "object" && "message" in err ? String((err as { message: unknown }).message) : err instanceof Error ? err.message : String(err);
      setError(detail || "Profil kaydedilemedi.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    const supabase = await getSupabaseBrowserClient();
    await supabase.auth.signOut();
    setPhone("");
    setCode("");
    setStep("phone");
    setMessage("");
  }

  const inputStyle = { width: "100%", padding: 13, border: "1px solid #dce5df", borderRadius: 9, background: "white", color: "#142b3b" };
  const labelStyle = { display: "grid", gap: 7, color: "#344b55", fontSize: 13, fontWeight: 700 as const };

  return (
    <main className="container" style={{ maxWidth: 560, paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/rehberler/dhy-tercih" className="text-link">← DHY tercih ekranına dön</Link>
      <section className="panel" style={{ marginTop: 22, padding: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Aday hesabı</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 30, margin: "18px 0 8px" }}>
          {step === "done" ? "Hesabınız hazır" : "Tercihlerinizi kaydedin"}
        </h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.6, marginTop: 0 }}>
          Tercihlerinizi saklamak ve daha sonra düzenlemek için aday bilgilerinizi kaydedin.
        </p>

        {step === "phone" && (
          <form onSubmit={submitPhone} style={{ display: "grid", gap: 16, marginTop: 24 }}>
            <label style={labelStyle}>Cep telefonu
              <input autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05XX XXX XX XX" style={inputStyle} />
            </label>
            <button disabled={loading} className="header-cta" type="submit" style={{ border: 0, cursor: "pointer", padding: 14 }}>{loading ? "Kontrol ediliyor…" : "Devam et"}</button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={submitOtp} style={{ display: "grid", gap: 16, marginTop: 24 }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>{phone} numarası için test doğrulama kodunu girin.</p>
            <label style={labelStyle}>Doğrulama kodu
              <input autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6 haneli kod" style={inputStyle} />
            </label>
            <button disabled={loading} className="header-cta" type="submit" style={{ border: 0, cursor: "pointer", padding: 14 }}>{loading ? "Kontrol ediliyor…" : "Kodu doğrula"}</button>
            <button type="button" onClick={() => { setStep("phone"); setCode(""); }} style={{ border: 0, background: "transparent", color: "var(--green-dark)", cursor: "pointer" }}>Telefon numarasını değiştir</button>
          </form>
        )}

        {step === "profile" && (
          <form onSubmit={submitProfile} style={{ display: "grid", gap: 14, marginTop: 24 }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>Telefon: <strong>{phone}</strong></p>
            <label style={labelStyle}>Ad<input required value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} style={inputStyle} /></label>
            <label style={labelStyle}>Soyad<input required value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} style={inputStyle} /></label>
            <label style={labelStyle}>E-posta (hesap kurtarma için)<input required type="email" autoComplete="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} style={inputStyle} /></label>
            <label style={labelStyle}>Branş
              <select required value={profile.branch} onChange={(e) => setProfile({ ...profile, branch: e.target.value })} style={inputStyle}>
                <option value="">Branşınızı seçin</option>
                {branches.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label style={labelStyle}>Cinsiyet
              <select value={profile.gender} onChange={(e) => setProfile({ ...profile, gender: e.target.value as "male" | "female" })} style={inputStyle}>
                <option value="male">Erkek</option>
                <option value="female">Kadın</option>
              </select>
            </label>
            <button disabled={loading} className="header-cta" type="submit" style={{ border: 0, cursor: "pointer", padding: 14 }}>{loading ? "Kaydediliyor…" : "Bilgilerimi kaydet"}</button>
          </form>
        )}

        {step === "done" && (
          <div style={{ marginTop: 24 }}>
            <p style={{ color: "var(--green-dark)", fontWeight: 700 }}>✓ {message || "Aday bilgileriniz kayıtlı."}</p>
            <p style={{ color: "var(--muted)", fontSize: 13 }}>DHY kadrolarından tercih listenizi oluşturabilirsiniz.</p>
            <Link href="/tercihlerim" className="header-cta" style={{ display: "inline-flex", padding: "12px 16px", marginBottom: 12 }}>Tercihlerimi oluştur</Link>
            <button type="button" onClick={signOut} style={{ padding: "10px 14px", border: "1px solid #dce5df", borderRadius: 8, background: "white", cursor: "pointer" }}>Çıkış yap</button>
          </div>
        )}

        {error && <p role="alert" style={{ color: "#b42318", background: "#fff1f0", borderRadius: 8, padding: 12, fontSize: 13 }}>{error}</p>}
      </section>
      <p style={{ color: "#8a999f", fontSize: 11, lineHeight: 1.6, marginTop: 14 }}>
        Test sürümü: SMS gönderilmez; doğrulama kodu 123456'dır. Bu yöntem gerçek kimlik doğrulaması değildir ve canlı kullanıma açılmadan önce SMS OTP ile değiştirilecektir.
      </p>
    </main>
  );
}
