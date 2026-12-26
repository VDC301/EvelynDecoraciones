import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, updatePassword as updateFirebasePassword, signOut } from "firebase/auth";
import { ArrowRight, ImagePlus, LogOut, Trash2, Upload } from "lucide-react";

export const OWNER_EMAIL = "evelynpartydecoration@gmail.com";
export const PHOTO_BUCKET = "evelyn-fotos";
const firebaseConfig = {
  apiKey: "AIzaSyCR8lVpyGnvfWw_E-phuNnMECAxhBtBE5M",
  authDomain: "evelyndecoraciones-admin.firebaseapp.com",
  projectId: "evelyndecoraciones-admin",
  storageBucket: "evelyndecoraciones-admin.firebasestorage.app",
  messagingSenderId: "230342069506",
  appId: "1:230342069506:web:de18295e9b7e7b9b30061b",
  measurementId: "G-ZZ35LGVQK0"
};
export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const supabase = createClient("https://mhdajubpmgfuyxstaxix.supabase.co", "sb_publishable_EgjCSlOumEqxrkEZXGPhQQ_Hv---WKS", {
  accessToken: async () => {
    const user = firebaseAuth.currentUser;
    return user ? user.getIdToken() : null;
  }
});
const products = [
  {id:1,name:"Centro de mesa clásico"},{id:2,name:"Mantel blanco premium"},
  {id:3,name:"Forro de silla elegante"},{id:4,name:"Mesa rectangular"},
  {id:5,name:"Silla para evento"},{id:6,name:"Paquete celebración"}
];
const photoUrl = path => supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
const formatPriceInput = value => { const cleaned=String(value).replace(/[^0-9.]/g,""); const parts=cleaned.split("."); const integer=parts.shift()||""; const decimals=parts.join("").slice(0,2); const grouped=integer.replace(/([0-9])(?=([0-9]{3})+$)/g,"$1,"); return cleaned.includes(".")?grouped+"."+decimals:grouped; };
const parsePriceInput = value => Number(String(value).replace(/,/g,""));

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
  const [showPasswordForm,setShowPasswordForm] = useState(false);
  const [loginPassword,setLoginPassword] = useState("");
  const [newPassword,setNewPassword] = useState(""), [confirmPassword,setConfirmPassword] = useState("");
  const [notice,setNotice] = useState(""), [section,setSection] = useState("product");
  const [productId,setProductId] = useState("1"), [description,setDescription] = useState("");
  const [files,setFiles] = useState([]), [photos,setPhotos] = useState([]), [busy,setBusy] = useState(false);
  const [packagePrice,setPackagePrice] = useState("");
  const [packageName,setPackageName] = useState("");
  const [packageDescription,setPackageDescription] = useState("");
  const [savedPackages,setSavedPackages] = useState([]);
  const [editingPackageId,setEditingPackageId] = useState(null);
  const [editingPackageName,setEditingPackageName] = useState("");
  const [editingPackagePrice,setEditingPackagePrice] = useState("");
  const [editingPackageDescription,setEditingPackageDescription] = useState("");
  const [editingPackageFiles,setEditingPackageFiles] = useState([]);
  async function loadPhotos(){
    const [{data,error},{data:packageData}] = await Promise.all([
      supabase.from("site_images").select("id,section,product_id,package_id,media_type,alt_text,storage_path,created_at").order("created_at",{ascending:false}),
      supabase.from("catalog_packages").select("id,name,price,description").order("created_at",{ascending:false})
    ]);
    if(error){setNotice("No se pudieron cargar las fotos: "+error.message);return;}
    setSavedPackages(packageData||[]);
    setPhotos((data||[]).map(p=>({...p,url:photoUrl(p.storage_path)})));
  }
  useEffect(()=>{
    let alive=true;
    const unsubscribe=onAuthStateChanged(firebaseAuth,async currentUser=>{
      if(!alive)return;
      if(currentUser?.email?.toLowerCase()===OWNER_EMAIL){
        try{await currentUser.reload();}catch{}
        const freshUser=firebaseAuth.currentUser;
        if(freshUser?.emailVerified){
          setSession(freshUser);
          await loadPhotos();
        }else{
          setSession(null);
          setNotice("Debes verificar el correo administrador. Revisa tu bandeja de entrada y abre el enlace de verificación.");
        }
      }else{
        setSession(null);
      }
      if(alive)setReady(true);
    });
    return()=>{alive=false;unsubscribe();};
  },[]);
  async function signIn(){
    if(!loginPassword){setNotice("Escribe la contraseña.");return;}
    setBusy(true);setNotice("");
    try{
      const credential=await signInWithEmailAndPassword(firebaseAuth,OWNER_EMAIL,loginPassword);
      if(credential.user.email?.toLowerCase()!==OWNER_EMAIL){
        await signOut(firebaseAuth);
        setNotice("Esta cuenta no tiene autorización para administrar fotografías.");
      }else if(!credential.user.emailVerified){
        await sendEmailVerification(credential.user);
        await signOut(firebaseAuth);
        setNotice("Enviamos un enlace para verificar el correo administrador. Ábrelo y después vuelve a iniciar sesión.");
      }else{
        setSession(credential.user);setLoginPassword("");await loadPhotos();
      }
    }catch(error){setNotice("No se pudo iniciar sesión: "+(error?.message||"Inténtalo de nuevo."));}
    finally{setBusy(false);}
  }
  async function requestPasswordReset(){
    setBusy(true);setNotice("");
    try{
      await sendPasswordResetEmail(firebaseAuth,OWNER_EMAIL,{
        url:window.location.origin+window.location.pathname+"#/admin",
        handleCodeInApp:false
      });
      setNotice("Enviamos un enlace seguro para crear o restablecer la contraseña. Revisa tu correo y sigue las instrucciones de Firebase.");
    }catch(error){setNotice("No se pudo enviar el enlace: "+(error?.message||"Inténtalo de nuevo."));}
    finally{setBusy(false);}
  }
  async function updatePassword(e){
    e.preventDefault();setNotice("");
    if(newPassword.length<8){setNotice("La contraseña debe tener al menos 8 caracteres.");return;}
    if(newPassword!==confirmPassword){setNotice("Las contraseñas no coinciden.");return;}
    if(!firebaseAuth.currentUser){setNotice("Tu sesión expiró. Inicia sesión nuevamente.");setShowPasswordForm(false);return;}
    setBusy(true);
    try{
      await updateFirebasePassword(firebaseAuth.currentUser,newPassword);
      setNewPassword("");setConfirmPassword("");setShowPasswordForm(false);
      setNotice("Contraseña actualizada correctamente.");
    }catch(error){setNotice("No se pudo cambiar la contraseña: "+(error?.message||"Vuelve a iniciar sesión e inténtalo de nuevo."));}
    finally{setBusy(false);}
  }
  async function uploadPhotos(e){
    e.preventDefault();
    if(!files.length){setNotice("Selecciona al menos una fotografía o video para el paquete.");return;}
    if(files.some(f=>{const video=f.type==="video/mp4";return video?f.size>50*1024*1024:(!f.type.startsWith("image/")||f.size>10*1024*1024)})){setNotice("Usa imágenes de hasta 10 MB y videos MP4 de hasta 50 MB cada uno.");return;} if(section!=="package"&&files.some(f=>!f.type.startsWith("image/"))){setNotice("En esta sección solo puedes subir imágenes.");return;}
    if(section==="package" && !packageName.trim()){setNotice("Escribe el nombre de este paquete.");return;}
    if(section==="package" && packagePrice.trim()!=="" && (!Number.isFinite(parsePriceInput(packagePrice)) || parsePriceInput(packagePrice)<0)){setNotice("Escribe un precio válido para el paquete o deja el campo vacío.");return;}
    setBusy(true);setNotice("Subiendo archivos del paquete...");
    let done=0, packageId=null;
    if(section==="package"){
      const {data:created,error:createError}=await supabase.from("catalog_packages").insert({name:packageName.trim(),description:packageDescription.trim(),price:packagePrice.trim()===""?null:parsePriceInput(packagePrice)}).select("id").single();
      if(createError){setNotice("No se pudo crear el paquete: "+createError.message);setBusy(false);return;}
      packageId=created.id;
    }
    for(const file of files){
      const safe=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g,"-").slice(-90);
      const folder=section==="gallery"?"gallery":section==="package"?"packages/"+packageId:"products/"+productId;
      const path=folder+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,9)+"-"+safe;
      const {error:upErr}=await supabase.storage.from(PHOTO_BUCKET).upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
      if(upErr){if(packageId)await supabase.from("catalog_packages").delete().eq("id",packageId);setNotice("No se pudo subir "+file.name+": "+upErr.message);setBusy(false);await loadPhotos();return;}
      const itemName=section==="package"?packageName.trim():products.find(p=>String(p.id)===productId)?.name||"Artículo de alquiler";
      const {error:rowErr}=await supabase.from("site_images").insert({section:section==="gallery"?"gallery":"product",product_id:section==="gallery"?null:(section==="package"?"6":productId),package_id:packageId,media_type:file.type==="video/mp4"?"video":"image",alt_text:description.trim()||(section==="gallery"?"Evento de Evelyn Decoraciones":itemName),storage_path:path});
      if(rowErr){await supabase.storage.from(PHOTO_BUCKET).remove([path]);if(packageId)await supabase.from("catalog_packages").delete().eq("id",packageId);setNotice("No se pudo registrar la fotografía: "+rowErr.message);setBusy(false);return;}
      done++;
    }
    setFiles([]);setDescription("");setPackageName("");setPackageDescription("");setPackagePrice("");e.target.reset();await loadPhotos();
    setNotice(section==="package"?"Paquete «"+packageName.trim()+"» publicado con "+done+" "+(done===1?"archivo multimedia.":"archivos multimedia.") : done+(done===1?" fotografía guardada.":" fotografías guardadas."));setBusy(false);
  }
  function startEditPackage(pkg){
    setEditingPackageId(pkg.id);setEditingPackageName(pkg.name);setEditingPackageDescription(pkg.description||"");setEditingPackagePrice(pkg.price==null?"":formatPriceInput(String(pkg.price)));setEditingPackageFiles([]);
    setNotice("");
  }
  async function savePackageChanges(id){
    if(!editingPackageName.trim()){setNotice("Escribe el nombre del paquete.");return;} if(editingPackageFiles.some(f=>{const video=f.type==="video/mp4";return video?f.size>50*1024*1024:(!f.type.startsWith("image/")||f.size>10*1024*1024)})){setNotice("Usa imágenes de hasta 10 MB y videos MP4 de hasta 50 MB cada uno.");return;}
    if(editingPackagePrice.trim()!==""&&(!Number.isFinite(parsePriceInput(editingPackagePrice))||parsePriceInput(editingPackagePrice)<0)){setNotice("Escribe un precio válido o deja el campo vacío.");return;}
    setBusy(true);setNotice("Guardando cambios del paquete...");
    const {error}=await supabase.from("catalog_packages").update({name:editingPackageName.trim(),description:editingPackageDescription.trim(),price:editingPackagePrice.trim()===""?null:parsePriceInput(editingPackagePrice)}).eq("id",id);
    if(error){setNotice("No se pudo actualizar el paquete: "+error.message);setBusy(false);return;}
    let uploaded=0;
    for(const file of editingPackageFiles){
      const safe=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g,"-").slice(-90);
      const path="packages/"+id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,9)+"-"+safe;
      const {error:upErr}=await supabase.storage.from(PHOTO_BUCKET).upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
      if(upErr){setNotice("El paquete se guardó, pero no se pudo agregar "+file.name+": "+upErr.message);setBusy(false);await loadPhotos();return;}
      const {error:rowErr}=await supabase.from("site_images").insert({section:"product",product_id:"6",package_id:id,media_type:file.type==="video/mp4"?"video":"image",alt_text:editingPackageName.trim(),storage_path:path});
      if(rowErr){await supabase.storage.from(PHOTO_BUCKET).remove([path]);setNotice("El paquete se guardó, pero no se pudo registrar "+file.name+": "+rowErr.message);setBusy(false);await loadPhotos();return;}
      uploaded++;
    }
    setEditingPackageId(null);setEditingPackageFiles([]);await loadPhotos();setNotice("Paquete actualizado"+(uploaded?" y "+uploaded+" archivo(s) multimedia agregado(s)":"")+". Los cambios se reflejarán en el catálogo público.");setBusy(false);
  }
  async function deletePackage(pkg){
    if(!window.confirm("¿Eliminar el paquete «"+pkg.name+"» del catálogo público y de Administración? También se eliminarán todas sus fotografías. Esta acción no se puede deshacer."))return;
    setBusy(true);setNotice("Eliminando paquete y fotografías...");
    const linked=photos.filter(photo=>String(photo.package_id)===String(pkg.id));
    const {error:rowsError}=await supabase.from("site_images").delete().eq("package_id",pkg.id);
    if(rowsError){setNotice("No se pudieron eliminar las fotografías del paquete: "+rowsError.message);setBusy(false);return;}
    const {error:packageError}=await supabase.from("catalog_packages").delete().eq("id",pkg.id);
    if(packageError){setNotice("No se pudo eliminar el paquete: "+packageError.message);setBusy(false);await loadPhotos();return;}
    let storageWarning="";
    if(linked.length){const {error:storageError}=await supabase.storage.from(PHOTO_BUCKET).remove(linked.map(photo=>photo.storage_path));if(storageError)storageWarning=" El paquete ya no aparece en el sitio, pero algunas imágenes podrían permanecer almacenadas.";}
    if(editingPackageId===pkg.id)setEditingPackageId(null);
    await loadPhotos();setNotice("Paquete eliminado de Administración y del catálogo público."+storageWarning);setBusy(false);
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
  if(showPasswordForm)return <div className="site-shell page-shell">
    <header className="header photo-admin-header"><a className="brand" href="#/"><span className="brand-mark">E<span>✦</span></span><span className="brand-name">EVELYN <b>DECORACIONES</b><small>ADMINISTRACIÓN DE FOTOGRAFÍAS</small></span></a><a className="text-button" href="#/admin">Volver al panel</a></header>
    <main className="photo-admin-wrap"><div className="eyebrow">SEGURIDAD DE LA CUENTA</div><h1>Cambiar contraseña</h1><p>Elige una contraseña nueva de al menos ocho caracteres.</p>
      <form className="photo-login-card" onSubmit={updatePassword}>
        <label>Nueva contraseña<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} required/></label>
        <label>Confirmar contraseña<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength={8} required/></label>
        <button className="primary-button" type="submit" disabled={busy}>{busy?"Guardando...":"Guardar nueva contraseña"} <ArrowRight size={16}/></button>
        <button className="text-button" type="button" onClick={()=>{setShowPasswordForm(false);setNotice("");}}>Cancelar</button>
        {notice&&<p className="notice">{notice}</p>}
      </form>
    </main></div>;
  if(!session)return <div className="site-shell page-shell">
    <header className="header photo-admin-header"><a className="brand" href="#/"><span className="brand-mark">E<span>✦</span></span><span className="brand-name">EVELYN <b>DECORACIONES</b><small>ADMINISTRACIÓN DE FOTOGRAFÍAS</small></span></a><a className="text-button" href="#/">Volver al sitio</a></header>
    <main className="photo-admin-wrap"><div className="eyebrow">ACCESO PRIVADO</div><h1>Administrar fotografías</h1><p>Inicia sesión con la contraseña de la cuenta autorizada. Si necesitas crear o recuperar tu contraseña, te enviaremos un enlace seguro al correo administrador.</p>
      <form className="photo-login-card" onSubmit={e=>{e.preventDefault();signIn();}}><div className="photo-login-icon"><ImagePlus size={26}/></div><b>{OWNER_EMAIL}</b><label>Contraseña<input type="password" autoComplete="current-password" value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} required/></label><button className="primary-button" type="submit" disabled={busy}>{busy?"Ingresando...":"Iniciar sesión"} <ArrowRight size={16}/></button><button className="text-button" type="button" onClick={requestPasswordReset} disabled={busy}>Enviar enlace para crear o recuperar contraseña</button>{notice&&<p className="notice">{notice}</p>}</form>
    </main></div>;
  return <div className="site-shell page-shell">
    <header className="header photo-admin-header"><a className="brand" href="#/"><span className="brand-mark">E<span>✦</span></span><span className="brand-name">EVELYN <b>DECORACIONES</b><small>ADMINISTRACIÓN DE FOTOGRAFÍAS</small></span></a><div className="photo-admin-head-actions"><span>{OWNER_EMAIL}</span><button className="text-button" onClick={()=>{setShowPasswordForm(true);setNewPassword("");setConfirmPassword("");setNotice("");}}>Cambiar contraseña</button><button className="icon-button" onClick={()=>signOut(firebaseAuth)} aria-label="Cerrar sesión"><LogOut size={18}/></button></div></header>
    <main className="photo-admin-wrap"><div className="eyebrow">PANEL PRIVADO</div><h1>Administrar fotografías</h1><p>Agrega imágenes a cada artículo o a la galería general. Puedes seleccionar varias a la vez.</p>
      <form className="photo-upload-card" onSubmit={uploadPhotos}>
        <div className="photo-section-switch"><button type="button" className={section==="product"?"active":""} onClick={()=>setSection("product")}>Artículos del catálogo</button><button type="button" className={section==="package"?"active":""} onClick={()=>setSection("package")}>Crear paquete</button><button type="button" className={section==="gallery"?"active":""} onClick={()=>setSection("gallery")}>Galería general</button></div>
        {section==="product"&&<label>Artículo<select value={productId} onChange={e=>setProductId(e.target.value)}>{products.filter(p=>p.id!==6).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        {section==="package"&&<><label>Nombre del paquete<input value={packageName} onChange={e=>setPackageName(e.target.value)} placeholder="Ej. Boda elegante" required/></label><label>Descripción del paquete (opcional)<textarea value={packageDescription} onChange={e=>setPackageDescription(e.target.value)} rows={3} placeholder="Explica qué incluye este paquete."/></label><label>Precio del paquete (USD)<input type="text" inputMode="decimal" value={packagePrice} onChange={e=>setPackagePrice(formatPriceInput(e.target.value))} placeholder="Ej. 1,350.00"/><small>Este precio corresponde únicamente a este paquete. Déjalo vacío para mostrar “A consultar”.</small></label></>}
        <label>Descripción de las fotografías (opcional)<input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Ej. Decoración para boda en tonos crema"/></label>
        <label className="photo-file-picker"><Upload size={20}/><b>{section==="package"?"Seleccionar fotos y videos":"Seleccionar fotografías"}</b><span>Paquetes: JPG, PNG, WebP o HEIC (10 MB) y MP4 (50 MB). Otras secciones: solo imágenes.</span><input type="file" accept={section==="package"?"image/*,video/mp4": "image/*"} multiple onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>
        {files.length>0&&<div className="photo-selected-list"><b>{files.length} {files.length===1?"archivo seleccionado":"archivos seleccionados"}</b>{files.map(f=><span key={f.name+f.lastModified}>{f.name}</span>)}</div>}
        <button className="primary-button" type="submit" disabled={busy||!files.length}>{busy?"Guardando...":"Subir fotografías"} <ArrowRight size={16}/></button>{notice&&<p className="notice">{notice}</p>}
      </form>
      <section className="photo-admin-library package-admin-library"><div className="photo-admin-library-head"><h2>Administrar paquetes</h2><span>{savedPackages.length} {savedPackages.length===1?"paquete":"paquetes"}</span></div>
        {!savedPackages.length?<p className="gallery-loading">No hay paquetes creados. Cuando publiques uno, aparecerá aquí y en el catálogo público.</p>:<div className="package-admin-list">{savedPackages.map(pkg=>{const photoCount=photos.filter(photo=>String(photo.package_id)===String(pkg.id)).length;return <article className="package-admin-row" key={pkg.id}>{editingPackageId===pkg.id?<div className="package-edit-form"><label>Nombre del paquete<input value={editingPackageName} onChange={e=>setEditingPackageName(e.target.value)}/></label><label>Descripción del paquete<textarea value={editingPackageDescription} onChange={e=>setEditingPackageDescription(e.target.value)} rows={3} placeholder="Describe qué incluye este paquete."/></label><label>Precio (USD)<input type="text" inputMode="decimal" value={editingPackagePrice} onChange={e=>setEditingPackagePrice(formatPriceInput(e.target.value))} placeholder="Vacío = A consultar"/></label><div className="package-edit-photos"><b>Fotos y videos de este paquete</b><div className="package-edit-photo-grid">{photos.filter(photo=>String(photo.package_id)===String(pkg.id)).map(photo=><div className="package-edit-photo" key={photo.id}>{photo.media_type==="video"?<video src={photo.url} preload="metadata" muted playsInline/>:<img src={photo.url} alt={photo.alt_text||pkg.name}/>}<button type="button" className="photo-delete-button" onClick={()=>deletePhoto(photo)} disabled={busy}><Trash2 size={13}/> Quitar</button></div>)}</div><label className="photo-file-picker"><ImagePlus size={18}/><b>Agregar fotos o videos</b><span>Fotos hasta 10 MB y videos MP4 hasta 50 MB. Se añadirán a este mismo paquete.</span><input type="file" accept="image/*,video/mp4" multiple onChange={e=>setEditingPackageFiles(Array.from(e.target.files||[]))}/></label>{editingPackageFiles.length>0&&<small>{editingPackageFiles.length} archivo(s) nuevo(s) seleccionado(s).</small>}</div><div className="package-admin-actions"><button type="button" className="package-save-button" onClick={()=>savePackageChanges(pkg.id)} disabled={busy}>Guardar cambios</button><button type="button" className="package-cancel-button" onClick={()=>{setEditingPackageId(null);setEditingPackageFiles([])}} disabled={busy}>Cancelar</button></div></div>:<><div className="package-admin-details"><b>{pkg.name}</b><span>{pkg.price==null?"A consultar":"$"+formatPriceInput(Number(pkg.price).toFixed(2))}</span><small>{photoCount} {photoCount===1?"archivo multimedia":"archivos multimedia"} · Este paquete se muestra por separado en el catálogo.</small></div><div className="package-admin-actions"><button type="button" className="package-edit-button" onClick={()=>startEditPackage(pkg)} disabled={busy}>Editar</button><button type="button" className="photo-delete-button" onClick={()=>deletePackage(pkg)} disabled={busy}><Trash2 size={14}/> Eliminar paquete</button></div></>}</article>;})}</div>}
      </section>
      <section className="photo-admin-library"><div className="photo-admin-library-head"><h2>Fotografías guardadas</h2><span>{photos.length} en total</span></div>
        {!photos.length?<p className="gallery-loading">Todavía no has agregado fotografías.</p>:<div className="photo-admin-grid">{photos.map(p=>{const product=products.find(x=>String(x.id)===String(p.product_id));const packageInfo=savedPackages.find(x=>String(x.id)===String(p.package_id));return <article className="photo-admin-item" key={p.id}>{p.media_type==="video"?<video src={p.url} preload="metadata" muted playsInline/>:<img src={p.url} alt={p.alt_text||"Fotografía guardada"}/>}<div><b>{p.section==="gallery"?"Galería general":packageInfo?.name||product?.name||"Artículo"}</b><small>{p.alt_text}</small><button type="button" className="photo-delete-button" onClick={()=>deletePhoto(p)} disabled={busy}><Trash2 size={14}/> Eliminar</button></div></article>;})}</div>}
      </section>
    </main></div>;
}
