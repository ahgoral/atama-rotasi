"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const router=useRouter();
  const [profile,setProfile]=useState({phone:"",first_name:"",last_name:"",email:"",branch:"",gender:"male"});
  const [branches,setBranches]=useState<string[]>([]);
  const [initialBranch,setInitialBranch]=useState("");
  const [initialGender,setInitialGender]=useState("male");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    let active=true;
    async function load(){
      try{
        const supabase=await getSupabaseBrowserClient();
        const {data:{user},error:authError}=await supabase.auth.getUser();
        if(authError) throw authError;
        if(!user){ router.replace("/giris"); return; }

        // Profil kaydını bağımsız yükle; branş listesi hatası profili engellemesin.
        const {data:p,error:pe}=await supabase
          .from("candidate_profiles")
          .select("phone,first_name,last_name,email,branch,gender")
          .eq("id",user.id)
          .maybeSingle();
        if(pe) throw pe;
        if(!p) throw new Error("Bu oturum için kayıtlı profil bulunamadı. Lütfen giriş işlemini yeniden yapın.");
        if(active) { setInitialBranch(p.branch); setInitialGender(p.gender); setProfile({
          phone:p.phone,
          first_name:p.first_name,
          last_name:p.last_name,
          email:p.email,
          branch:p.branch,
          gender:p.gender
        }); }

        try{
          const {data:period}=await supabase
            .from("appointment_periods")
            .select("id")
            .eq("appointment_type","dhy")
            .eq("status","published")
            .order("created_at",{ascending:false})
            .limit(1)
            .maybeSingle();
          if(period){
            const branchRows:{branch:string|null}[]=[];
            const pageSize=1000;
            for(let offset=0;;offset+=pageSize){
              const {data:b,error:branchError}=await supabase
                .from("positions")
                .select("branch")
                .eq("period_id",period.id)
                .order("id",{ascending:true})
                .range(offset,offset+pageSize-1);
              if(branchError) throw branchError;
              branchRows.push(...(b??[]));
              if(!b||b.length<pageSize) break;
            }
            const options=[...new Set(branchRows.map(x=>x.branch).filter((x):x is string=>Boolean(x?.trim())))].sort((a,c)=>a.localeCompare(c,"tr"));
            if(active) setBranches(options);
          }
        }catch{
          // Branş seçenekleri yüklenemese de profil görüntülenebilir.
        }
      }catch(e){
        if(active) setError(e instanceof Error?e.message:"Profil yüklenemedi.");
      }finally{
        if(active) setLoading(false);
      }
    }
    void load();return()=>{active=false;};
  },[]);
  async function save(e:FormEvent){
    e.preventDefault();setSaving(true);setError("");setNotice("");
    try{
      const supabase=await getSupabaseBrowserClient();
      const {data:{user}}=await supabase.auth.getUser();
      if(!user) throw new Error("Oturum bulunamadı.");
      if(!profile.branch.trim()) throw new Error("Geçerli bir branş seçin.");
      const {data:period}=await supabase.from("appointment_periods").select("id").eq("appointment_type","dhy").eq("status","published").order("created_at",{ascending:false}).limit(1).maybeSingle();
      if(period){
        const {count,error:preferencesError}=await supabase.from("candidate_preferences").select("id",{count:"exact",head:true}).eq("candidate_id",user.id).eq("period_id",period.id);
        if(preferencesError) throw preferencesError;
        const branchOrGenderChanged = profile.branch !== initialBranch || profile.gender !== initialGender;
        if(branchOrGenderChanged && (count ?? 0) > 0) throw new Error("Kayıtlı tercihleriniz bulunduğu için branş veya cinsiyet bilgisini değiştiremezsiniz. Önce tercih listenizi temizleyin.");
      }
      const {error:e}=await supabase.from("candidate_profiles").update({
        first_name:profile.first_name.trim(),last_name:profile.last_name.trim(),
        email:profile.email.trim().toLowerCase(),branch:profile.branch,gender:profile.gender,
        updated_at:new Date().toISOString()
      }).eq("id",user.id);
      if(e) throw e;
      setInitialBranch(profile.branch);
      setInitialGender(profile.gender);
      setNotice("Profil bilgileriniz güncellendi.");
    }catch(e){setError(e instanceof Error?e.message:"Profil kaydedilemedi.");}
    finally{setSaving(false);}
  }
  async function logout(){
    const supabase=await getSupabaseBrowserClient();await supabase.auth.signOut();window.location.href="/";
  }
  const input={width:"100%",padding:13,border:"1px solid #dce5df",borderRadius:9,background:"white",color:"#142b3b"};
  const label={display:"grid",gap:7,color:"#344b55",fontSize:13,fontWeight:700 as const};
  return <main className="container" style={{maxWidth:620,paddingTop:40,paddingBottom:80}}>
    <Link href="/" className="text-link">← Ana sayfa</Link>
    <nav className="profile-subnav" aria-label="Profil menüsü">
      <Link href="/tercihlerim">Tercihlerim <span aria-hidden="true">→</span></Link>
      <Link href="/profil" className="active" aria-current="page">Üyelik Bilgilerim <span aria-hidden="true">✓</span></Link>
    </nav>
    <section className="panel" style={{marginTop:22,padding:28}}>
      <span className="eyebrow"><span className="eyebrow-dot"/> Aday hesabı</span>
      <h1 style={{fontFamily:"Manrope, sans-serif",fontSize:32,margin:"16px 0"}}>Profilim</h1>
      {loading?<p>Profil yükleniyor…</p>:error?<p role="alert" style={{color:"#b42318"}}>{error}</p>:
      <form onSubmit={save} style={{display:"grid",gap:14}}>
        <label style={label}>Telefon numarası<input value={profile.phone} readOnly style={{...input,background:"#f5f7f5"}}/></label>
        <label style={label}>Ad<input required value={profile.first_name} onChange={e=>setProfile({...profile,first_name:e.target.value})} style={input}/></label>
        <label style={label}>Soyad<input required value={profile.last_name} onChange={e=>setProfile({...profile,last_name:e.target.value})} style={input}/></label>
        <label style={label}>E-posta<input required type="email" value={profile.email} onChange={e=>setProfile({...profile,email:e.target.value})} style={input}/></label>
        <label style={label}>Branş<select required value={profile.branch} onChange={e=>setProfile({...profile,branch:e.target.value})} style={input}><option value="">Branş seçin</option>{branches.map(b=><option key={b} value={b}>{b}</option>)}</select></label>
        <label style={label}>Cinsiyet<select value={profile.gender} onChange={e=>setProfile({...profile,gender:e.target.value})} style={input}><option value="male">Erkek</option><option value="female">Kadın</option></select></label>
        <button disabled={saving} className="header-cta" style={{border:0,padding:14,cursor:"pointer"}}>{saving?"Kaydediliyor…":"Değişiklikleri kaydet"}</button>
        {notice&&<p style={{color:"#246b45",fontWeight:700}}>{notice}</p>}
      </form>}
      <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:18}}>
        <button type="button" onClick={logout} style={{padding:"9px 13px",border:"1px solid #dce5df",borderRadius:8,background:"white",cursor:"pointer"}}>Çıkış yap</button>
      </div>
    </section>
  </main>;
}
