import React, { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { ArrowRight, ImagePlus, LogOut, Trash2, Upload } from "lucide-react";

export const OWNER_EMAIL = "evelynpartydecoration@gmail.com";
export const PHOTO_BUCKET = "evelyn-fotos";
const RECOVERY_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbw0lF7T2FiJMiwstrOOX6vs4Le_6avjAr9qIxO0Gdhtx03Q-2z3KZY6Yjxtty-ss6Ub9Q/exec";
export const supabase = createClient("https://mhdajubpmgfuyxstaxix.supabase.co", "sb_publishable_EgjCSlOumEqxrkEZXGPhQQ_Hv---WKS", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
});
const products = [
  {id:1,name:"Centro de mesa clásico"},{id:2,name:"Mantel blanco premium"},
  {id:3,name:"Forro de silla elegante"},{id:4,name:"Mesa rectangular"},
  {id:5,name:"Silla para evento"},{id:6,name:"Paquete celebración"}
];
const photoUrl = path => supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;

export function GalleryPhotos() {
  const [photos,setPhotos] = useState([]);
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    supabase.from("site_images").select("id,alt_text,storage_path,sort_order").eq("section","gallery").order("sort_order",{ascending:true})
      .then(({data}) => { if(active){setPhotos((data||[]).map(p=>({...p,url:photoUrl(p.storage_path)})));setLoading(false);} });
    return () => { active = false; };
  },[]);
  if(loading) return <section className="gallery-photo-section"><p className="gallery-loading">Cargando fotografías...</p></section>;
  if(!photos.length) return <section className="gallery-photo-section"><div className="gallery-empty"><ImagePlus size={25}/><p>Pronto compartiremos fotografías de nuestros eventos.</p></div></section>;
  return <section className="gallery-photo-section" aria-label="Fotografías de Evelyn Decoraciones"><div className="gallery-photo-grid">
    {photos.map(p=><figure className="gallery-photo-card" key={p.id}><img src={p.url} alt={p.alt_text||"Evento de Evelyn Decoraciones"} loading="lazy"/></figure>)}
  </div></section>;
}

export function PhotoAdminPage() {
  const [session,setSession] = useState(null), [ready,setReady] = useState(false);
  const [recoveryMode,setRecoveryMode] = useState(()=>window.location.hash.includes("type=recovery")||new URLSearchParams(window.location.search).get("type")==="recovery"), [showPasswordForm,setShowPasswordForm] = useState(false);
  const [loginPassword,setLoginPassword] = useState("");
  const [newPassword,setNewPassword] = useState(""), [confirmPassword,setConfirmPassword] = useState("");
  const [verificationCode,setVerificationCode] = useState("");
  const [recoveryStep,setRecoveryStep] = useState("request");
  const recoveryFrameRef = useRef(null);
  const recoveryNonceRef = useRef("");
  const recoveryActionRef = useRef("");
  const [notice,setNotice] = useState(""), [section,setSection] = useState("product");
  const [productId,setProductId] = useState("1"), [description,setDescription] = useState("");
  const [files,setFiles] = useState([]), [photos,setPhotos] = useState([]), [busy,setBusy] = useState(false);
  async function loadPhotos(){
    const {data,error}=await supabase.from("site_images").select("id,section,product_id,alt_text,storage_path,created_at").order("created_at",{ascending:false});
    if(error){setNotice("No se pudieron cargar las fotos: "+error.message);return;}
    setPhotos((data||[]).map(p=>({...p,url:photoUrl(p.storage_path)})));
  }
  useEffect(()=>{
    const frame=document.createElement("iframe");
    frame.name="evelyn-recovery-"+Math.random().toString(36).slice(2);
    frame.style.display="none";
    frame.setAttribute("aria-hidden","true");
    document.body.appendChild(frame);
    recoveryFrameRef.current=frame;
    const onRecoveryMessage=async event=>{
      if(event.source!==frame.contentWindow)return;
      const data=event.data;
      if(!data||data.nonce!==recoveryNonceRef.current||!data.result)return;
      const action=recoveryActionRef.current;
      recoveryNonceRef.current="";
      recoveryActionRef.current="";
      setBusy(false);
      if(!data.result.ok){setNotice(data.result.message||"No se pudo completar la solicitud.");return;}
      if(action==="requestCode"){
        setRecoveryStep("verify");
        setNotice(data.result.message||"Enviamos un código al correo administrador.");
        return;
      }
      if(action==="verifyAndReset"){
        setRecoveryMode(false);setShowPasswordForm(false);
        setLoginPassword("");setNewPassword("");setConfirmPassword("");setVerificationCode("");
        setNotice("Contraseña actualizada. Ya puedes iniciar sesión con tu nueva contraseña.");
      }
    };
    window.addEventListener("message",onRecoveryMessage);
    let alive=true;
    supabase.auth.getSession().then(({data})=>{
      if(!alive)return;
      const s=data.session;
      if(s?.user?.email?.toLowerCase()===OWNER_EMAIL){setSession(s);loadPhotos();}
      else if(s)supabase.auth.signOut();
      setReady(true);
    });
    const {data:listener}=supabase.auth.onAuthStateChange((event,s)=>{
      if(!alive)return;
      if(event==="PASSWORD_RECOVERY")setRecoveryMode(true);
      if(s?.user?.email?.toLowerCase()===OWNER_EMAIL){setSession(s);loadPhotos();}
      else setSession(null);
    });
    return()=>{alive=false;listener.subscription.unsubscribe();window.removeEventListener("message",onRecoveryMessage);frame.remove();recoveryFrameRef.current=null;};
  },[]);
  async function signIn(){
    if(!loginPassword){setNotice("Escribe la contraseña.");return;}
    setBusy(true);setNotice("");
    const {data,error}=await supabase.auth.signInWithPassword({email:OWNER_EMAIL,password:loginPassword});
    if(error)setNotice("No se pudo iniciar sesión: "+error.message);
    else if(data.user?.email?.toLowerCase()!==OWNER_EMAIL){await supabase.auth.signOut();setNotice("Esta cuenta no tiene autorización para administrar fotografías.");}
    else{setSession(data.session);setLoginPassword("");await loadPhotos();}
    setBusy(false);
  }
  function sendRecoveryRequest(action,fields={}){
    const frame=recoveryFrameRef.current;
    if(!frame){setNotice("No se pudo preparar la recuperación. Recarga la página e inténtalo de nuevo.");return;}
    const nonce=window.crypto?.randomUUID?window.crypto.randomUUID():String(Date.now())+"-"+Math.random().toString(36).slice(2);
    recoveryNonceRef.current=nonce;
    recoveryActionRef.current=action;
    const form=document.createElement("form");
    form.method="POST";form.action=RECOVERY_WEB_APP_URL;form.target=frame.name;form.style.display="none";
    Object.entries({action,nonce,...fields}).forEach(([name,value])=>{
      const input=document.createElement("input");input.type="hidden";input.name=name;input.value=String(value??"");form.appendChild(input);
    });
    document.body.appendChild(form);
    setBusy(action!=="requestCode");setNotice(action==="requestCode"?"Solicitud enviada. Revisa tu correo para obtener el código.":"Procesando solicitud segura...");
    if(action==="requestCode"){setRecoveryMode(true);setRecoveryStep("verify");}
    try{form.submit();}catch(error){recoveryNonceRef.current="";recoveryActionRef.current="";setBusy(false);setNotice("No se pudo enviar la solicitud. Inténtalo de nuevo.");form.remove();return;}
    window.setTimeout(()=>form.remove(),3000);
    window.setTimeout(()=>{if(recoveryNonceRef.current===nonce){recoveryNonceRef.current="";recoveryActionRef.current="";setBusy(false);setNotice("El servicio de recuperación no respondió. Puedes solicitar otro código e intentarlo nuevamente. Si ya enviaste el código y la contraseña, no repitas el proceso hasta comprobar si la contraseña nueva funciona.");}},45000);
  }
  function requestPasswordReset(){
    setRecoveryMode(true);setRecoveryStep("request");setNotice("");
    sendRecoveryRequest("requestCode");
  }
  function updatePassword(e){
    e.preventDefault();setNotice("");
    if(verificationCode.length!==6 || [...verificationCode].some(ch=>ch<"0"||ch>"9")){setNotice("Escribe el código de seis dígitos que recibiste por correo.");return;}
    if(newPassword.length<8){setNotice("La contraseña debe tener al menos 8 caracteres.");return;}
    if(newPassword!==confirmPassword){setNotice("Las contraseñas no coinciden.");return;}
    sendRecoveryRequest("verifyAndReset",{email:OWNER_EMAIL,code:verificationCode,password:newPassword});
  }
  async function uploadPhotos(e){
    e.preventDefault();
    if(!files.length){setNotice("Selecciona al menos una fotografía.");return;}
    if(files.some(f=>!f.type.startsWith("image/")||f.size>10*1024*1024)){setNotice("Usa imágenes de hasta 10 MB cada una.");return;}
    setBusy(true);setNotice("Subiendo fotografías...");
    let done=0;
    for(const file of files){
      const safe=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g,"-").slice(-90);
      const folder=section==="gallery"?"gallery":"products/"+productId;
      const path=folder+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,9)+"-"+safe;
      const {error:upErr}=await supabase.storage.from(PHOTO_BUCKET).upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
      if(upErr){setNotice("No se pudo subir "+file.name+": "+upErr.message);setBusy(false);await loadPhotos();return;}
      const {error:rowErr}=await supabase.from("site_images").insert({section,product_id:section==="product"?productId:null,alt_text:description.trim()||(section==="gallery"?"Evento de Evelyn Decoraciones":products.find(p=>String(p.id)===productId)?.name||"Artículo de alquiler"),storage_path:path});
      if(rowErr){await supabase.storage.from(PHOTO_BUCKET).remove([path]);setNotice("No se pudo registrar la fotografía: "+rowErr.message);setBusy(false);return;}
      done++;
    }
    setFiles([]);setDescription("");e.target.reset();await loadPhotos();
    setNotice(done+(done===1?" fotografía guardada.":" fotografías guardadas."));setBusy(false);
  }
  async function deletePhoto(p){
    if(!window.confirm("¿Quieres eliminar esta fotografía?"))return;
    setBusy(true);
    const {error:removeErr}=await supabase.storage.from(PHOTO_BUCKET).remove([p.storage_path]);
    if(removeErr){setNotice("No se pudo eliminar: "+removeErr.message);setBusy(false);return;}
    const {error}=await supabase.from("site_images").delete().eq("id",p.id);
    setNotice(error?"No se pudo actualizar el registro: "+error.message:"Fotografía eliminada.");
    await loadPhotos();setBusy(false);
  }
  if(!ready)return <div className="site-shell"><main className="photo-admin-wrap"><p>Preparando acceso seguro...</p></main></div>;
  if(recoveryMode||showPasswordForm)return <div className="site-shell page-shell">
    <header className="header photo-admin-header"><a className="brand" href="#/"><span className="brand-mark">E<span>✦</span></span><span className="brand-name">EVELYN <b>DECORACIONES</b><small>ADMINISTRACIÓN DE FOTOGRAFÍAS</small></span></a><a className="text-button" href="#/">Volver al sitio</a></header>
    <main className="photo-admin-wrap"><div className="eyebrow">RECUPERACIÓN SEGURA</div><h1>{recoveryStep==="request"?"Verificar correo":"Crear contraseña"}</h1><p>{recoveryStep==="request"?"Enviaremos un código de verificación al correo de la cuenta administradora.":"Escribe el código recibido y establece una contraseña nueva."}</p>
      {recoveryStep==="request"?<form className="photo-login-card" onSubmit={e=>{e.preventDefault();sendRecoveryRequest("requestCode");}}><b>{OWNER_EMAIL}</b><button className="primary-button" type="submit" disabled={busy}>{busy?"Enviando...":"Enviar código de verificación"} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}<button className="text-button" type="button" onClick={()=>{setRecoveryMode(false);setShowPasswordForm(false);setNotice("");}}>Volver al inicio de sesión</button></form>:<form className="photo-login-card" onSubmit={updatePassword}><label>Código de seis dígitos<input inputMode="numeric" autoComplete="one-time-code" value={verificationCode} onChange={e=>setVerificationCode(e.target.value.split("").filter(ch=>ch>="0"&&ch<="9").join("").slice(0,6))} maxLength={6} required/></label><label>Nueva contraseña<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} required/></label><label>Confirmar contraseña<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength={8} required/></label><button className="primary-button" type="submit" disabled={busy}>{busy?"Verificando...":"Verificar y guardar contraseña"} <ArrowRight size={16}/></button><button className="text-button" type="button" onClick={()=>{setRecoveryStep("request");setVerificationCode("");setNotice("");}} disabled={busy}>Solicitar otro código</button>{notice&&<p className="notice">{notice}</p>}</form>}
    </main></div>;
  if(!session)return <div className="site-shell page-shell">
    <header className="header photo-admin-header"><a className="brand" href="#/"><span className="brand-mark">E<span>✦</span></span><span className="brand-name">EVELYN <b>DECORACIONES</b><small>ADMINISTRACIÓN DE FOTOGRAFÍAS</small></span></a><a className="text-button" href="#/">Volver al sitio</a></header>
    <main className="photo-admin-wrap"><div className="eyebrow">ACCESO PRIVADO</div><h1>Administrar fotografías</h1><p>Inicia sesión con la contraseña de la cuenta autorizada. Si todavía no tienes una, puedes iniciar la recuperación desde aquí; verificaremos tu correo antes de permitirte crearla.</p>
      <form className="photo-login-card" onSubmit={e=>{e.preventDefault();signIn();}}><div className="photo-login-icon"><ImagePlus size={26}/></div><b>{OWNER_EMAIL}</b><label>Contraseña<input type="password" autoComplete="current-password" value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} required/></label><button className="primary-button" type="submit" disabled={busy}>{busy?"Ingresando...":"Iniciar sesión"} <ArrowRight size={16}/></button><button className="text-button" type="button" onClick={requestPasswordReset} disabled={busy}>Crear o recuperar contraseña</button>{notice&&<p className="notice">{notice}</p>}</form>
    </main></div>;
  return <div className="site-shell page-shell">
    <header className="header photo-admin-header"><a className="brand" href="#/"><span className="brand-mark">E<span>✦</span></span><span className="brand-name">EVELYN <b>DECORACIONES</b><small>ADMINISTRACIÓN DE FOTOGRAFÍAS</small></span></a><div className="photo-admin-head-actions"><span>{OWNER_EMAIL}</span><button className="text-button" onClick={()=>{setShowPasswordForm(true);setNotice("");}}>Cambiar contraseña</button><button className="icon-button" onClick={()=>supabase.auth.signOut()} aria-label="Cerrar sesión"><LogOut size={18}/></button></div></header>
    <main className="photo-admin-wrap"><div className="eyebrow">PANEL PRIVADO</div><h1>Administrar fotografías</h1><p>Agrega imágenes a cada artículo o a la galería general. Puedes seleccionar varias a la vez.</p>
      <form className="photo-upload-card" onSubmit={uploadPhotos}>
        <div className="photo-section-switch"><button type="button" className={section==="product"?"active":""} onClick={()=>setSection("product")}>Artículos del catálogo</button><button type="button" className={section==="gallery"?"active":""} onClick={()=>setSection("gallery")}>Galería general</button></div>
        {section==="product"&&<label>Artículo<select value={productId} onChange={e=>setProductId(e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        <label>Descripción de las fotografías (opcional)<input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Ej. Decoración para boda en tonos crema"/></label>
        <label className="photo-file-picker"><Upload size={20}/><b>Seleccionar fotografías</b><span>iPhone, iPad o computadora · JPG, PNG, WebP o HEIC · Máximo 10 MB por imagen</span><input type="file" accept="image/*" multiple onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>
        {files.length>0&&<div className="photo-selected-list"><b>{files.length} {files.length===1?"fotografía seleccionada":"fotografías seleccionadas"}</b>{files.map(f=><span key={f.name+f.lastModified}>{f.name}</span>)}</div>}
        <button className="primary-button" type="submit" disabled={busy||!files.length}>{busy?"Guardando...":"Subir fotografías"} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}
      </form>
      <section className="photo-admin-library"><div className="photo-admin-library-head"><h2>Fotografías guardadas</h2><span>{photos.length} en total</span></div>
        {!photos.length?<p className="gallery-loading">Todavía no has agregado fotografías.</p>:<div className="photo-admin-grid">{photos.map(p=>{const product=products.find(x=>String(x.id)===String(p.product_id));return <article className="photo-admin-item" key={p.id}><img src={p.url} alt={p.alt_text||"Fotografía guardada"}/><div><b>{p.section==="gallery"?"Galería general":product?.name||"Artículo"}</b><small>{p.alt_text}</small><button type="button" className="photo-delete-button" onClick={()=>deletePhoto(p)} disabled={busy}><Trash2 size={14}/> Eliminar</button></div></article>;})}</div>}
      </section>
    </main></div>;
}
