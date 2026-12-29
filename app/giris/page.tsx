"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import TurnstileWidget from "@/components/turnstile-widget";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type CandidateProfile = {
  first_name: string;
  last_name: string;
  email: string;
  branch: string;
  gender: "male" | "female";
};

type Step = "phone" | "choose" | "otp" | "login" | "profile" | "done";

const emptyProfile: CandidateProfile = {
  first_name: "",
  last_name: "",
  email: "",
  branch: "",
  gender: "male",
};

export default function LoginPage() {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profile, setProfile] = useState<CandidateProfile>(emptyProfile);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [branches, setBranches] = useState<string[]>([]);
  const [turnstileToken, setTurnstileToken] = useState("");
  const handleCaptchaVerify = useCallback((token: string) => setTurnstileToken(token), []);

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
        // Oturum bulunmaması giriş ekranında normaldir.
      }
    }
    void checkExistingSession();
    return () => { active = false; };
  }, []);

  function normalizePhone(value: string) {
    return value.replace(/\D/g, "");
  }

  function toE164(value: string) {
    if (value.startsWith("90") && value.length === 12) return `+${value}`;
    if (value.startsWith("0") && value.length === 11) return `+90${value.slice(1)}`;
    if (value.length === 10) return `+90${value}`;
    return value;
  }

  async function submitPhone(event: FormEvent) {
    event.preventDefault();
    setError("");
    const normalized = normalizePhone(phone);
    if (!/^\d{10,15}$/.test(normalized)) {
      setError("Geçerli bir telefon numarası girin. Örnek: 05XX XXX XX XX");
      return;
    }
    setLoading(true);
    try {
      if (!turnstileToken) {
        setError("Lütfen bot doğrulamasını tamamlayın.");
        return;
      }
      const response = await fetch("/api/auth/phone-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalized, turnstileToken }),
      });
      const result = await response.json() as { exists?: boolean; error?: string; missingSettings?: string[] };
      if (!response.ok) {
        const details = result.missingSettings?.length ? ` Eksik Cloudflare ayarı: ${result.missingSettings.join(", ")}.` : "";
        throw new Error((result.error || "Telefon numarası kontrol edilemedi.") + details);
      }
      setPhone(normalized);
      setTurnstileToken("");
      setStep(result.exists ? "login" : "otp");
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
    setStep("profile");
  }

  async function submitProfile(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Şifreniz en az 8 karakter olmalıdır.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Şifreler birbiriyle eşleşmiyor.");
      return;
    }
    setLoading(true);
    try {
      const supabase = await getSupabaseBrowserClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        phone: toE164(phone),
        password,
        options: {
          data: {
            first_name: profile.first_name.trim(),
            last_name: profile.last_name.trim(),
          },
        },
      });
      if (signUpError) throw new Error("Kayıt başlatılamadı. Bilgilerinizi kontrol edin veya mevcut hesabınızla giriş yapmayı deneyin.");
      if (!data.user || !data.session) {
        throw new Error("Test kaydı için Supabase Dashboard > Authentication > Providers > Phone bölümünde telefon doğrulamasını (Confirm phone) kapatın. Test OTP kontrolü bu uygulamada 123456 ile yapılıyor.");
      }

      const { error: saveError } = await supabase.from("candidate_profiles").insert({
        id: data.user.id,
        phone,
        first_name: profile.first_name.trim(),
        last_name: profile.last_name.trim(),
        email: profile.email.trim().toLowerCase(),
        branch: profile.branch.trim(),
        gender: profile.gender,
      });
      if (saveError) throw saveError;

      setMessage("Hesabınız oluşturuldu. Bundan sonraki girişlerinizde telefon numaranız ve şifrenizi kullanabilirsiniz.");
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kayıt tamamlanamadı.");
    } finally {
      setLoading(false);
    }
  }

  async function submitLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = await getSupabaseBrowserClient();
      const { data, error: loginError } = await supabase.auth.signInWithPassword({ phone: toE164(phone), password });
      if (loginError) throw new Error("Telefon numarası veya şifre hatalı. Bilgilerinizi kontrol edip tekrar deneyin.");
      if (!data.user) throw new Error("Giriş yapılamadı.");
      const { data: savedProfile, error: profileError } = await supabase
        .from("candidate_profiles")
        .select("first_name,last_name,email,branch,gender")
        .eq("id", data.user.id)
        .single();
      if (profileError) throw profileError;
      setProfile(savedProfile);
      setMessage("Giriş başarılı. Kayıtlı bilgileriniz yüklendi.");
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Telefon numarası veya şifre hatalı.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    const supabase = await getSupabaseBrowserClient();
    await supabase.auth.signOut();
    setPhone("");
    setCode("");
    setPassword("");
    setConfirmPassword("");
    setProfile(emptyProfile);
    setStep("phone");
    setMessage("");
    setError("");
  }

  const inputStyle = { width: "100%", padding: 13, border: "1px solid #dce5df", borderRadius: 9, background: "white", color: "#142b3b" };
  const labelStyle = { display: "grid", gap: 7, color: "#344b55", fontSize: 13, fontWeight: 700 as const };

  return (
    <main className="container" style={{ maxWidth: 560, paddingTop: 48, paddingBottom: 80 }}>
      <Link href="/rehberler/dhy-tercih" className="text-link">← DHY tercih ekranına dön</Link>
      <section className="panel" style={{ marginTop: 22, padding: 28 }}>
        <span className="eyebrow"><span className="eyebrow-dot" /> Aday hesabı</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 30, margin: "18px 0 8px" }}>
          {step === "done" ? "Hesabınız hazır" : step === "login" ? "Tekrar hoş geldiniz" : "Tercihlerinizi kaydedin"}
        </h1>
        <p style={{ color: "var(--muted)", lineHeight: 1.6, marginTop: 0 }}>
          Tercihlerinizi saklamak ve daha sonra düzenlemek için aday hesabınızı kullanın.
        </p>

        {step === "phone" && (
          <form onSubmit={submitPhone} style={{ display: "grid", gap: 16, marginTop: 24 }}>
            <label style={labelStyle}>Cep telefonu
              <input required autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05XX XXX XX XX" style={inputStyle} />
            </label>
            <TurnstileWidget onVerify={handleCaptchaVerify} />
            <button disabled={loading || !turnstileToken} className="header-cta" type="submit" style={{ border: 0, cursor: loading || !turnstileToken ? "not-allowed" : "pointer", padding: 14 }}>{loading ? "Kontrol ediliyor…" : "Devam et"}</button>
          </form>
        )}

        {step === "choose" && (
          <div style={{ display: "grid", gap: 14, marginTop: 24 }}>
            <p style={{ color: "var(--muted)", margin: 0 }}>Bu telefon numarasıyla ne yapmak istiyorsunuz?</p>
            <button type="button" className="header-cta" onClick={() => { setStep("login"); setError(""); }} style={{ border: 0, cursor: "pointer", padding: 14 }}>Mevcut hesabımla giriş yap</button>
            <button type="button" onClick={() => { setStep("otp"); setError(""); }} style={{ padding: 13, border: "1px solid #dce5df", borderRadius: 9, background: "white", cursor: "pointer" }}>Yeni hesap oluştur</button>
            <button type="button" onClick={() => setStep("phone")} style={{ border: 0, background: "transparent", color: "var(--green-dark)", cursor: "pointer" }}>Telefon numarasını değiştir</button>
          </div>
        )}

        {step === "otp" && (
          <form onSubmit={submitOtp} style={{ display: "grid", gap: 16, marginTop: 24 }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>{phone} numarası için test doğrulama kodunu girin.</p>
            <label style={labelStyle}>Doğrulama kodu
              <input required autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6 haneli kod" style={inputStyle} />
            </label>
            <button disabled={loading} className="header-cta" type="submit" style={{ border: 0, cursor: "pointer", padding: 14 }}>Kodu doğrula</button>
            <button type="button" onClick={() => { setStep("phone"); setCode(""); setTurnstileToken(""); }} style={{ border: 0, background: "transparent", color: "var(--green-dark)", cursor: "pointer" }}>Telefon numarasını değiştir</button>
          </form>
        )}

        {step === "login" && (
          <form onSubmit={submitLogin} style={{ display: "grid", gap: 16, marginTop: 24 }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>Kayıtlı telefon: <strong>{phone}</strong></p>
            <label style={labelStyle}>Şifre
              <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
            </label>
            <button disabled={loading} className="header-cta" type="submit" style={{ border: 0, cursor: "pointer", padding: 14 }}>{loading ? "Giriş yapılıyor…" : "Giriş yap"}</button>
            <button type="button" onClick={() => { setStep("phone"); setPassword(""); setTurnstileToken(""); }} style={{ border: 0, background: "transparent", color: "var(--green-dark)", cursor: "pointer" }}>Farklı numara kullan</button>
            <p style={{ color: "var(--muted)", fontSize: 12, margin: 0 }}>Eski test kayıtlarında henüz şifre bulunmadığından bu hesaplar yeni giriş sistemine geçirilmelidir.</p>
          </form>
        )}

        {step === "profile" && (
          <form onSubmit={submitProfile} style={{ display: "grid", gap: 14, marginTop: 24 }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>Telefon: <strong>{phone}</strong></p>
            <label style={labelStyle}>Ad<input required value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} style={inputStyle} /></label>
            <label style={labelStyle}>Soyad<input required value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} style={inputStyle} /></label>
            <label style={labelStyle}>E-posta<input required type="email" autoComplete="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} style={inputStyle} /></label>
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
            <label style={labelStyle}>Şifre (en az 8 karakter)
              <input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>Şifre tekrarı
              <input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={inputStyle} />
            </label>
            <button disabled={loading} className="header-cta" type="submit" style={{ border: 0, cursor: "pointer", padding: 14 }}>{loading ? "Hesap oluşturuluyor…" : "Hesabımı oluştur"}</button>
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
        Test sürümü: SMS gönderilmez; yeni kayıt doğrulama kodu 123456'dır. Canlıya geçmeden önce gerçek SMS OTP entegrasyonu yapılacaktır.
      </p>
    </main>
  );
}
