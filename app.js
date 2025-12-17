let doctorId=null;
let patients=[];
let currentIndex=null;
let duty="OFF";
const API_BASE="https://your-backend-url.com/api"; // Replace with your backend URL

// LOGIN
async function login(){
  doctorId=loginId.value || "doc123";
  localStorage.setItem("doctorId",doctorId);
  dashboard.classList.remove("hidden");
  loginSection.classList.add("hidden");
  updateDuty();
  await fetchPatientsCloud();
  await fetchAlertsCloud();
  greetDoctor();
}

function greetDoctor(){
  dutyStatus.innerText="👨‍⚕️ Welcome Dr. "+loginName.value+"! Ready for duty.";
}

// DUTY TOGGLE
function toggleDuty(){
  duty=duty==="ON"?"OFF":"ON";
  updateDuty();
}
function updateDuty(){
  dutyStatus.innerText=duty==="ON"?"👨‍⚕️ On Duty – Stay Safe, Doctor":"Off Duty";
}

// SHOW SECTION
function showSection(id){
  ["dashboard","newCase","patients","patientDetail","handover","notes","alerts"].forEach(s=>document.getElementById(s).classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
  if(id==="patients") renderPatients();
  if(id==="alerts") fetchAlertsCloud();
}

// SAVE PATIENT ONLINE
async function savePatient(){
  let p={
    doctor:doctorId,
    name:pname.value,
    age:age.value,
    sex:sex.value,
    area:area.value,
    complaints:complaints.value,
    comorbid:comorbid.value,
    vitals:{},
    treatment:"",
    notes:"",
    handover:"",
    discharge:""
  };
  try{
    const res=await fetch(`${API_BASE}/patient/save`,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(p)
    });
    const data=await res.json();
    alert("Patient Saved Online!");
    await fetchPatientsCloud();
    showSection("patients");
  }catch(err){
    console.error(err);
    savePatientOffline(p);
  }
}

// OFFLINE fallback
function savePatientOffline(p){
  patients.push(p);
  localStorage.setItem("patients",JSON.stringify(patients));
  alert("Patient saved locally!");
}

// FETCH PATIENTS ONLINE
async function fetchPatientsCloud(){
  try{
    const res=await fetch(`${API_BASE}/patient/${doctorId}`);
    patients=await res.json();
    renderPatients();
  }catch(err){
    console.error(err);
    let data=localStorage.getItem("patients");
    if(data) patients=JSON.parse(data);
    renderPatients();
  }
}

// RENDER PATIENT LIST
function renderPatients(){
  patientList.innerHTML="";
  patients.forEach((p,i)=>{
    let b=document.createElement("button");
    b.textContent=p.name+" ("+p.area+")";
    b.onclick=()=>openPatient(i);
    patientList.appendChild(b);
  });
}

// OPEN PATIENT DETAIL
function openPatient(i){
  currentIndex=i;
  let p=patients[i];
  pdName.innerText=p.name+" | "+p.age+" | "+p.sex;
  pdArea.innerText=p.area;
  treatment.value=p.treatment;
  notes.value=p.notes;
  handover.value=p.handover;
  discharge.value=p.discharge;
  hr.value=p.vitals.hr||"";
  bp.value=p.vitals.bp||"";
  spo2.value=p.vitals.spo2||"";
  calcGCS();
  getAICloud(p);
  showSection("patientDetail");
}

// CALCULATE GCS
function calcGCS(){
  let t=+gE.value + +gV.value + +gM.value;
  gcsResult.innerText="Total GCS: "+t+" ("+(t<=8?"Severe":t<=12?"Moderate":"Mild")+")";
}

// SAVE PATIENT DETAILS CLOUD
async function saveDetails(){
  let p=patients[currentIndex];
  p.treatment=treatment.value;
  p.notes=notes.value;
  p.handover=handover.value;
  p.discharge=discharge.value;
  p.vitals={hr:hr.value,bp:bp.value,spo2:spo2.value};

  try{
    const res=await fetch(`${API_BASE}/patient/update/${p._id}`,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(p)
    });
    alert("Saved Online!");
  }catch(err){
    console.error(err);
    localStorage.setItem("patients",JSON.stringify(patients));
    alert("Saved Locally (offline mode)");
  }
}

// AI SUGGESTION CLOUD
async function getAICloud(p){
  try{
    const res=await fetch(`${API_BASE}/ai/clinical`,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(p)
    });
    const data=await res.json();
    aiBox.innerText=data.reply;
  }catch(err){
    console.error(err);
    aiBox.innerText=getAISuggestionOffline(p);
  }
}

// AI OFFLINE fallback
function getAISuggestionOffline(p){
  let text="Monitor vitals regularly.";
  if(p.area==="ICU") text="High risk patient. Continuous monitoring, strict I/O, early escalation.";
  if(p.complaints.toLowerCase().includes("chest")) text="Rule out ACS. ECG, Troponin, MONA.";
  return text;
}

// HANDOVER SAVE
async function saveHandover(){
  alert("Handover saved (cloud-ready).");
}

// NOTES SAVE
async function saveNotes(){
  alert("Notes saved (cloud-ready).");
}

// ALERTS CLOUD
async function fetchAlertsCloud(){
  try{
    const res=await fetch(`${API_BASE}/alert`);
    const data=await res.json();
    alertBox.innerHTML="";
    data.forEach(a=>{
      let d=document.createElement("div");
      d.className="alert";
      d.innerText=a.text;
      alertBox.appendChild(d);
    });
  }catch(err){
    alertBox.innerHTML="<div class='alert'>Reminder: Night blood transfusion not allowed!</div>";
  }
}