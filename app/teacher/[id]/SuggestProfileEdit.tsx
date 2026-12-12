"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
const FIELDS = [
 {value:"name",label:"Teacher name",hint:"Enter the corrected full name."},
 {value:"subject",label:"Subject",hint:"Physics, Organic Chemistry, Physical Chemistry, Inorganic Chemistry, Botany, Zoology or Maths."},
 {value:"exam",label:"Exam",hint:"JEE, NEET or JEE + NEET."},
 {value:"institute",label:"Current institute",hint:"Enter the correct current institute."},
 {value:"bio",label:"Introduction / bio",hint:"Plain text, up to 500 characters."},
 {value:"qualification",label:"Qualification",hint:"Enter qualifications and credentials."},
 {value:"experienceYears",label:"Experience (years)",hint:"Enter a whole number from 0 to 60."},
 {value:"specializations",label:"Specializations",hint:"One item per line."},
 {value:"languages",label:"Teaching languages",hint:"One language per line."},
 {value:"classLevels",label:"Classes / batches",hint:"One class or batch per line."},
 {value:"teachingMode",label:"Teaching mode",hint:"Online, Offline or Both."},
 {value:"achievements",label:"Achievements",hint:"Plain text, up to 600 characters."},
 {value:"previousInstitutes",label:"Previous institutes",hint:"Paste a JSON array. Each item: name, designation, subject, fromYear, toYear, currentlyWorking."},
 {value:"airProduced",label:"AIR produced",hint:"Paste a JSON array. Each item: exam, rank, year, studentName (optional), note (optional)."},
 {value:"city",label:"City",hint:"Enter city."},{value:"state",label:"State",hint:"Enter state."},
 {value:"batchInfo",label:"Batch details",hint:"Enter batch information."},{value:"feeInfo",label:"Fee information",hint:"Enter fee information."},
 {value:"demoUrl",label:"Demo lecture URL",hint:"Enter a valid https:// or http:// URL."},
] as const;
export default function SuggestProfileEdit({teacherId}:{teacherId:string}) {
 const {status}=useSession(); const router=useRouter();
 const [open,setOpen]=useState(false),[field,setField]=useState<string>("institute"),[value,setValue]=useState("");
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const selected=FIELDS.find(f=>f.value===field)||FIELDS[0];
 async function submit(e:React.FormEvent){e.preventDefault();if(status!=="authenticated"){router.push("/login");return;}
 let parsed:unknown=value;
 try{
  if(["experienceYears"].includes(field)){parsed=Number(value);if(!Number.isInteger(parsed))throw new Error("Enter a whole number.");}
  else if(["specializations","languages","classLevels"].includes(field)){parsed=value.split("\n").map(x=>x.trim()).filter(Boolean);}
  else if(["previousInstitutes","airProduced"].includes(field)){parsed=JSON.parse(value);}
  else parsed=value.trim();
 }catch(err){setMessage(err instanceof Error?err.message:"Invalid value.");return;}
 setBusy(true);setMessage("");
 try{const r=await fetch("/api/teachers/"+teacherId+"/suggestions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({[field]:parsed})});const d=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(d.error||"Suggestion could not be sent.");setValue("");setMessage("Suggestion submitted. It will appear publicly only after admin approval.");setOpen(false);
 }catch(err){setMessage(err instanceof Error?err.message:"Network error.");}finally{setBusy(false);}
 }
 return <section className="panel community-suggest-panel"><div className="section-heading"><div><span className="eyebrow">COMMUNITY CONTRIBUTIONS</span><h2>Help improve this profile</h2><p className="note">Anyone signed in can suggest a correction. Admin approval is required before anything changes.</p></div><button className="btn ghost" onClick={()=>{if(status!=="authenticated"){router.push("/login");return;}setOpen(v=>!v);setMessage("");}}>Suggest an edit</button></div>
 {open&&<form onSubmit={submit} className="suggest-form"><label htmlFor="suggest-field">Which information needs correction?</label><select id="suggest-field" value={field} onChange={e=>{setField(e.target.value);setValue("");}}>{FIELDS.map(f=><option key={f.value} value={f.value}>{f.label}</option>)}</select><label htmlFor="suggest-value">Proposed correct information</label><textarea id="suggest-value" rows={5} value={value} onChange={e=>setValue(e.target.value)} required maxLength={12000} placeholder={selected.hint}/><small className="note">{selected.hint}</small><div className="form-actions"><button className="btn" disabled={busy||!value.trim()}>{busy?"Submitting...":"Send for admin review"}</button><button type="button" className="btn ghost" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button></div></form>}
 {message&&<p className="note" role="status">{message}</p>}</section>;
}
