"use client";
import {useCallback,useEffect,useState} from "react";
import {useSession} from "next-auth/react";
import {useRouter} from "next/navigation";
type Item={_id:string;payload:Record<string,any>;createdAt:string;submittedBy:string;duplicate:null|{_id:string;name:string;subject:string;institute:string}};
export default function TeacherSubmissionsAdmin(){
 const {data,status}=useSession();const router=useRouter();const role=(data?.user as {role?:string}|undefined)?.role;
 const [items,setItems]=useState<Item[]>([]),[error,setError]=useState(""),[busy,setBusy]=useState("");
 const load=useCallback(async()=>{try{const r=await fetch("/api/admin/teacher-submissions",{cache:"no-store"});const d=await r.json().catch(()=>[]);if(!r.ok)throw new Error(d.error||"Could not load submissions.");setItems(Array.isArray(d)?d:[]);setError("");}catch(e){setError(e instanceof Error?e.message:"Network error.");}},[]);
 useEffect(()=>{if(status==="unauthenticated")router.replace("/login");if(role==="admin")void load();},[status,role,router,load]);
 async function act(id:string,action:"approve"|"reject"){if(!window.confirm(action==="approve"?"Publish this teacher profile?":"Reject and delete this submission?"))return;setBusy(id);setError("");try{const r=await fetch("/api/admin/teacher-submissions/"+id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({action})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Action failed.");setItems(old=>old.filter(x=>x._id!==id));}catch(e){setError(e instanceof Error?e.message:"Network error.");}finally{setBusy("");}}
 if(status==="loading"||(status==="authenticated"&&!role))return <div className="panel">Loading...</div>;
 if(role!=="admin")return <div className="panel">Admin access required.</div>;
 return <section className="admin-suggestions"><div className="section-heading"><div><span className="eyebrow">COMMUNITY MODERATION</span><h1>New teacher submissions</h1><p className="note">Nothing is published until an admin approves it. New profiles are unverified by default.</p></div><button className="btn ghost" onClick={()=>void load()}>Refresh</button></div>
 {error&&<div className="err" role="alert">{error}</div>}<div className="panel"><strong>{items.length} awaiting review</strong>{!items.length&&<p className="note">No pending teacher submissions.</p>}
 {items.map(item=>{const p=item.payload;return <article className="suggestion-review" key={item._id}>
 <div className="suggestion-review-head"><div>{p.photoUrl&&<img src={p.photoUrl} alt="" style={{width:76,height:76,objectFit:"cover",borderRadius:14,float:"left",marginRight:14}}/>}<strong>{p.name}</strong><p className="note">{p.subject} · {p.institute} · {p.exam}</p><small>Submitted by {item.submittedBy} · {new Date(item.createdAt).toLocaleString()}</small></div></div>
 {item.duplicate&&<div className="err">Possible duplicate: {item.duplicate.name} · {item.duplicate.subject} · {item.duplicate.institute}. Review carefully; duplicate cannot be published.</div>}
 <div className="suggestion-diff"><strong>Submitted details</strong><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{Object.entries(p).filter(([k,v])=>k!=="photoUrl"&&v!==""&&v!==0&&v!==false&&(!Array.isArray(v)||v.length)).map(([k,v])=>k+": "+(typeof v==="object"?JSON.stringify(v):String(v))).join("\n")}</pre></div>
 <div className="suggestion-actions"><button className="btn" disabled={busy===item._id||Boolean(item.duplicate)} onClick={()=>void act(item._id,"approve")}>{busy===item._id?"Working...":"Approve & publish"}</button><button className="btn ghost" disabled={busy===item._id} onClick={()=>void act(item._id,"reject")}>Reject & delete</button></div>
 </article>})}</div></section>;
}
