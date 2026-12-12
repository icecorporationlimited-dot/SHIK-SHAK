"use client";
import { useState } from "react";
import type { TeacherDetails } from "@/lib/types";
const emptyDetails: TeacherDetails = {
  qualification: "", experienceYears: 0, specializations: [], languages: [], classLevels: [], bestFor: [],
  teachingMode: "Both", achievements: "", city: "", state: "", batchInfo: "", feeInfo: "", demoUrl: "",
};
function splitList(value: string) { return value.split(",").map((item) => item.trim()).filter(Boolean); }

type CoreProfile = { name: string; subject: string; institute: string; exam: string; bio: string };
export default function AdvancedTeacherDetails({ teacherId, initial, canEdit, initialProfile }: {
  teacherId: string; initial: Partial<TeacherDetails>; canEdit: boolean; initialProfile: CoreProfile;
}) {
  const [details, setDetails] = useState<TeacherDetails>({ ...emptyDetails, ...initial });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage("");
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") || "").trim(),
      subject: String(form.get("subject") || ""),
      institute: String(form.get("institute") || "").trim(),
      exam: String(form.get("exam") || ""),
      bio: String(form.get("bio") || "").trim(),
      qualification: String(form.get("qualification") || "").trim(),
      experienceYears: Math.max(0, Math.min(60, Number(form.get("experienceYears") || 0))),
      specializations: splitList(String(form.get("specializations") || "")),
      languages: splitList(String(form.get("languages") || "")),
      classLevels: splitList(String(form.get("classLevels") || "")),
      bestFor: splitList(String(form.get("bestFor") || "")),
      teachingMode: (form.get("teachingMode") as TeacherDetails["teachingMode"]) || "Both",
      achievements: String(form.get("achievements") || "").trim(),
      city: String(form.get("city") || "").trim(), state: String(form.get("state") || "").trim(),
      batchInfo: String(form.get("batchInfo") || "").trim(), feeInfo: String(form.get("feeInfo") || "").trim(),
      demoUrl: String(form.get("demoUrl") || "").trim(),
    };
    try {
      const response = await fetch(`/api/teachers/${teacherId}`, {
        method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) { setMessage(data.error || "Could not save profile details."); return; }
      setDetails(data.details); setEditing(false); setMessage("Profile saved."); window.location.reload();
    } catch { setMessage("Network error. Please try again."); }
    finally { setSaving(false); }
  }

  const hasDetails = Boolean(details.qualification || details.experienceYears || details.specializations.length ||
    details.languages.length || details.classLevels.length || details.bestFor.length || details.achievements || details.city ||
    details.state || details.batchInfo || details.feeInfo || details.demoUrl);

  return <section className="panel advanced-profile">
    <div className="section-heading">
      <div><span className="eyebrow">TEACHER INFORMATION</span><h2>Advanced profile</h2></div>
      {canEdit && !editing && <button className="btn ghost sm" type="button" onClick={() => setEditing(true)}>Edit details</button>}
    </div>
    {editing ? <form onSubmit={save}>
      <h3>Public profile details</h3>
      <div className="grid2">
        <div><label htmlFor="teacher-edit-name">Name</label><input id="teacher-edit-name" name="name" required maxLength={60} defaultValue={initialProfile.name} /></div>
        <div><label htmlFor="teacher-edit-subject">Subject</label><select id="teacher-edit-subject" name="subject" defaultValue={initialProfile.subject}>{["Physics","Organic Chemistry","Physical Chemistry","Inorganic Chemistry","Botany","Zoology","Maths"].map(x => <option key={x}>{x}</option>)}</select></div>
        <div><label htmlFor="teacher-edit-institute">Institute / Channel</label><input id="teacher-edit-institute" name="institute" required maxLength={80} defaultValue={initialProfile.institute} /></div>
        <div><label htmlFor="teacher-edit-exam">Exam</label><select id="teacher-edit-exam" name="exam" defaultValue={initialProfile.exam}>{["JEE","NEET","JEE + NEET"].map(x => <option key={x}>{x}</option>)}</select></div>
        <div className="full"><label htmlFor="teacher-edit-bio">Introduction</label><textarea id="teacher-edit-bio" name="bio" maxLength={500} defaultValue={initialProfile.bio} /></div>
      </div>
      <h3>Advanced details</h3>
      <div className="grid2">
        <div className="full"><label htmlFor="adv-qualification">Qualifications / education</label><textarea id="adv-qualification" name="qualification" maxLength={300} defaultValue={details.qualification} placeholder="Degrees, certifications and academic background" /></div>
        <div><label htmlFor="adv-experience">Teaching experience (years)</label><input id="adv-experience" name="experienceYears" type="number" min="0" max="60" defaultValue={details.experienceYears} /></div>
        <div><label htmlFor="adv-mode">Teaching mode</label><select id="adv-mode" name="teachingMode" defaultValue={details.teachingMode}><option value="Both">Online and offline</option><option value="Online">Online</option><option value="Offline">Offline</option></select></div>
        <div className="full"><label htmlFor="adv-specializations">Specializations (comma-separated)</label><input id="adv-specializations" name="specializations" maxLength={650} defaultValue={details.specializations.join(", ")} placeholder="Mechanics, Organic reactions, NCERT..." /></div>
        <div><label htmlFor="adv-languages">Teaching languages</label><input id="adv-languages" name="languages" maxLength={350} defaultValue={details.languages.join(", ")} placeholder="Hindi, English" /></div>
        <div><label htmlFor="adv-levels">Classes / exam levels</label><input id="adv-levels" name="classLevels" maxLength={350} defaultValue={details.classLevels.join(", ")} placeholder="Class 11, Class 12, NEET" /></div>
        <div className="full"><label htmlFor="adv-bestfor">Best for (comma-separated)</label><input id="adv-bestfor" name="bestFor" maxLength={480} defaultValue={details.bestFor.join(", ")} placeholder="NEET aspirants, concept clarity, beginners, doubt solving" /><small className="note">Tell students which learners benefit most from your teaching.</small></div>
        <div><label htmlFor="adv-city">City</label><input id="adv-city" name="city" maxLength={60} defaultValue={details.city} /></div>
        <div><label htmlFor="adv-state">State</label><input id="adv-state" name="state" maxLength={60} defaultValue={details.state} /></div>
        <div className="full"><label htmlFor="adv-achievements">Achievements</label><textarea id="adv-achievements" name="achievements" maxLength={600} defaultValue={details.achievements} placeholder="Awards, academic achievements or notable work" /></div>
        <div className="full"><label htmlFor="adv-batches">Batch / class information</label><textarea id="adv-batches" name="batchInfo" maxLength={300} defaultValue={details.batchInfo} placeholder="Batch names, schedule overview or class format" /></div>
        <div><label htmlFor="adv-fees">Fee information (optional)</label><input id="adv-fees" name="feeInfo" maxLength={120} defaultValue={details.feeInfo} placeholder="e.g. Contact institute for current fees" /></div>
        <div><label htmlFor="adv-demo">Demo lecture URL</label><input id="adv-demo" name="demoUrl" type="url" maxLength={300} defaultValue={details.demoUrl} placeholder="https://..." /></div>
      </div>
      <p className="note">Only add accurate, public professional information. Do not include private contact details.</p>
      <div className="form-actions"><button className="btn" type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button><button className="btn ghost" type="button" disabled={saving} onClick={() => setEditing(false)}>Cancel</button></div>
    </form> : hasDetails ? <div className="advanced-grid">
      {details.qualification && <div><span>Qualifications</span><strong>{details.qualification}</strong></div>}
      {details.experienceYears > 0 && <div><span>Teaching experience</span><strong>{details.experienceYears} years</strong></div>}
      {(details.city || details.state) && <div><span>Location</span><strong>{[details.city, details.state].filter(Boolean).join(", ")}</strong></div>}
      <div><span>Teaching mode</span><strong>{details.teachingMode}</strong></div>
      {details.specializations.length > 0 && <div className="full"><span>Specializations</span><div className="advanced-tags">{details.specializations.map((item) => <span className="tag" key={item}>{item}</span>)}</div></div>}
      {details.languages.length > 0 && <div><span>Languages</span><strong>{details.languages.join(", ")}</strong></div>}
      {details.bestFor.length > 0 && <div className="full"><span>Best for</span><div className="advanced-tags">{details.bestFor.map((item) => <span className="tag" key={item}>{item}</span>)}</div></div>}
      {details.classLevels.length > 0 && <div><span>Classes / exam levels</span><strong>{details.classLevels.join(", ")}</strong></div>}
      {details.achievements && <div className="full"><span>Achievements</span><strong>{details.achievements}</strong></div>}
      {details.batchInfo && <div className="full"><span>Batch information</span><strong>{details.batchInfo}</strong></div>}
      {details.feeInfo && <div><span>Fee information</span><strong>{details.feeInfo}</strong></div>}
      {details.demoUrl && <div><span>Demo lecture</span><a href={details.demoUrl} target="_blank" rel="noopener noreferrer">Watch demo ↗</a></div>}
    </div> : <div className="advanced-empty"><p>Qualifications, experience, teaching style, languages and demo lecture can appear here.</p><p className="note">{canEdit ? "Add your professional details to make this profile more useful to students." : "The profile owner has not added these details yet."}</p></div>}
    {message && <p className="note" role="status">{message}</p>}
  </section>;
}
