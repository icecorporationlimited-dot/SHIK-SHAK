"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
const subjects=["Physics","Organic Chemistry","Physical Chemistry","Inorganic Chemistry","Botany","Zoology","Maths"];
const exams=["JEE","NEET","JEE + NEET"];
export default function AddTeacherPage(){
 const {status}=useSession();const router=useRouter();
 const [form,setForm]=useState({name:"",subject:"Physics",exam:"NEET",institute:"",bio:"",qualification:"",experienceYears:"0",city:"",state:"",achievements:"",batchInfo:"",feeInfo:"",demoUrl:"",teachingMode:"Both"});
 const [photo,setPhoto]=useState("");const [specializations,setSpecializations]=useState("");const [languages,setLanguages]=useState("");const [classLevels,setClassLevels]=useState("");const [previousInstitutes,setPreviousInstitutes]=useState("");const [airProduced,setAirProduced]=useState("");
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 function change(k:string,v:string){setForm(old=>({...old,[k]:v}));}
 function readPhoto(file?:File){if(!file)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>600000){setMessage("Choose JPG, PNG or WebP up to 600 KB.");return;}const reader=new FileReader();reader.onload=()=>setPhoto(String(reader.result||""));reader.onerror=()=>setMessage("Could not read photo.");reader.readAsDataURL(file);}
 async function submit(e:React.FormEvent){e.preventDefault();if(status!=="authenticated"){router.push("/login");return;}setBusy(true);setMessage("");
 try{
  const parseJson=(value:string,label:string)=>{if(!value.trim())return [];try{const parsed=JSON.parse(value);if(!Array.isArray(parsed))throw new Error();return parsed;}catch{throw new Error(label+" must be a valid JSON array.");}};
  const payload={...form,experienceYears:Number(form.experienceYears),photoUrl:photo,specializations:specializations.split("\n").map(x=>x.trim()).filter(Boolean),languages:languages.split("\n").map(x=>x.trim()).filter(Boolean),classLevels:classLevels.split("\n").map(x=>x.trim()).filter(Boolean),previousInstitutes:parseJson(previousInstitutes,"Previous institutes"),airProduced:parseJson(airProduced,"AIR achievements")};
  const r=await fetch("/api/teacher-submissions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Submission failed.");
  setMessage("Submitted! Community moderators will review it before publication.");
  setForm({name:"",subject:"Physics",exam:"NEET",institute:"",bio:"",qualification:"",experienceYears:"0",city:"",state:"",achievements:"",batchInfo:"",feeInfo:"",demoUrl:"",teachingMode:"Both"});setPhoto("");setSpecializations("");setLanguages("");setClassLevels("");setPreviousInstitutes("");setAirProduced("");
 }catch(err){setMessage(err instanceof Error?err.message:"Network error.");}finally{setBusy(false);}}
 if(status==="loading")return <main className="panel">Loading...</main>;
 return <main className="panel" style={{maxWidth:900,margin:"32px auto",padding:24}}>
 <span className="eyebrow">COMMUNITY CONTRIBUTION</span><h1>Add a teacher to SHIK-SHAK</h1>
 <p className="note">Know a great teacher? Share their profile. It stays private until a moderator reviews and approves it. Submit only accurate, publicly shareable information and a photo you have permission to use. Unknown details can be left blank.</p>
 <form onSubmit={submit} className="suggest-form">
 <div className="form-grid">
 <label>Teacher full name *<input required maxLength={60} value={form.name} onChange={e=>change("name",e.target.value)}/></label>
 <label>Subject *<select value={form.subject} onChange={e=>change("subject",e.target.value)}>{subjects.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Exam focus *<select value={form.exam} onChange={e=>change("exam",e.target.value)}>{exams.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Current institute *<input required maxLength={80} value={form.institute} onChange={e=>change("institute",e.target.value)}/></label>
 <label>Qualification<input maxLength={300} value={form.qualification} onChange={e=>change("qualification",e.target.value)} placeholder="Degrees, certifications (if known)"/></label>
 <label>Experience in years<input type="number" min="0" max="60" value={form.experienceYears} onChange={e=>change("experienceYears",e.target.value)}/></label>
 <label>City<input maxLength={60} value={form.city} onChange={e=>change("city",e.target.value)}/></label><label>State<input maxLength={60} value={form.state} onChange={e=>change("state",e.target.value)}/></label>
 <label>Teaching mode<select value={form.teachingMode} onChange={e=>change("teachingMode",e.target.value)}><option>Both</option><option>Online</option><option>Offline</option></select></label>
 <label>Batch / class details<input maxLength={300} value={form.batchInfo} onChange={e=>change("batchInfo",e.target.value)}/></label>
 <label>Fee information (optional)<input maxLength={120} value={form.feeInfo} onChange={e=>change("feeInfo",e.target.value)}/></label>
 <label>Demo lecture URL<input type="url" maxLength={300} value={form.demoUrl} onChange={e=>change("demoUrl",e.target.value)}/></label>
 </div>
 <label>Teacher photo (JPG, PNG, WebP; max 600 KB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>readPhoto(e.target.files?.[0])}/></label>
 {photo&&<img src={photo} alt="Teacher preview" style={{width:112,height:112,objectFit:"cover",borderRadius:16}}/>}
 <label>Introduction / bio<textarea rows={4} maxLength={500} value={form.bio} onChange={e=>change("bio",e.target.value)}/></label>
 <label>Achievements (only if known and verifiable)<textarea rows={3} maxLength={600} value={form.achievements} onChange={e=>change("achievements",e.target.value)}/></label>
 <label>Specializations (one per line)<textarea rows={2} value={specializations} onChange={e=>setSpecializations(e.target.value)}/></label>
 <label>Languages taught (one per line)<textarea rows={2} value={languages} onChange={e=>setLanguages(e.target.value)}/></label>
 <label>Classes / levels (one per line)<textarea rows={2} value={classLevels} onChange={e=>setClassLevels(e.target.value)}/></label>
 <label>Previous institutes (optional JSON array)<textarea rows={4} value={previousInstitutes} onChange={e=>setPreviousInstitutes(e.target.value)} placeholder={'[{"name":"Institute name","designation":"Faculty","subject":"Physics","fromYear":2018,"toYear":2022,"currentlyWorking":false}]'}/></label>
 <label>Student AIR achievements (optional JSON array)<textarea rows={4} value={airProduced} onChange={e=>setAirProduced(e.target.value)} placeholder={'[{"exam":"NEET","rank":120,"year":2024,"studentName":"Student name","note":"If publicly verifiable"}]'}/></label>
 <div className="form-actions"><button className="btn" disabled={busy||status!=="authenticated"}>{busy?"Sending...":"Submit for community review"}</button><button type="button" className="btn ghost" onClick={()=>router.back()}>Cancel</button></div>
 </form>{status==="unauthenticated"&&<p className="note">Please sign in before submitting a teacher.</p>}{message&&<p className="note" role="status">{message}</p>}
 </main>;
}
