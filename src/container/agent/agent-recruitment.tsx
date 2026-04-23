/**
 * AGENT RECRUITMENT — 8-Step Onboarding Wizard
 *
 * Steps:
 *  1. Personal Info
 *  2. Location
 *  3. Contact
 *  4. Business Info
 *  5. Referral Info
 *  6. Document Uploads
 *  7. GPS & Terms
 *  8. Review & Submit
 *
 * - Data persisted to localStorage as a draft
 * - Submission adds agent to the global DemoStore (reflected in all dashboards)
 */
import { FC, Fragment, useState, useEffect, useRef, ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import Pageheader from "../../components/common/page-header/pageheader";
import { useDemoStore } from "../../store/demoStore";

// ─── Constants ────────────────────────────────────────────────────────────────

const DRAFT_KEY = "recruitment_draft_v1";

const STEP_LABELS = [
  "Personal Info",
  "Location",
  "Contact",
  "Business Info",
  "Referral",
  "Documents",
  "GPS & Terms",
  "Review",
];

const PROVINCES = ["Kigali City", "Eastern Province", "Western Province", "Northern Province", "Southern Province"];
const DISTRICTS: Record<string, string[]> = {
  "Kigali City":       ["Gasabo", "Kicukiro", "Nyarugenge"],
  "Eastern Province":  ["Bugesera", "Gatsibo", "Kayonza", "Kirehe", "Ngoma", "Nyagatare", "Rwamagana"],
  "Western Province":  ["Karongi", "Ngororero", "Nyabihu", "Nyamasheke", "Rubavu", "Rusizi", "Rutsiro"],
  "Northern Province": ["Burera", "Gakenke", "Gicumbi", "Musanze", "Rulindo"],
  "Southern Province": ["Gisagara", "Huye", "Kamonyi", "Muhanga", "Nyamagabe", "Nyanza", "Nyaruguru", "Ruhango"],
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface FormData {
  // Step 1
  firstName:        string;
  lastName:         string;
  dob:              string;
  gender:           string;
  nationality:      string;
  nationalId:       string;
  // Step 2
  province:         string;
  district:         string;
  sector:           string;
  cell:             string;
  village:          string;
  // Step 3
  phone:            string;
  altPhone:         string;
  email:            string;
  physicalAddress:  string;
  // Step 4
  agentType:        string;
  businessName:     string;
  businessType:     string;
  tradingAddress:   string;
  bankName:         string;
  bankAccount:      string;
  // Step 5
  referredBy:       string;
  referralCode:     string;
  referrerPhone:    string;
  // Step 6
  idDocName:        string;
  passportDocName:  string;
  businessDocName:  string;
  // Step 7
  gpsLat:           string;
  gpsLng:           string;
  gpsAccuracy:      string;
  agreeTerms:       boolean;
  agreePrivacy:     boolean;
}

const EMPTY_FORM: FormData = {
  firstName: "", lastName: "", dob: "", gender: "", nationality: "Rwandan", nationalId: "",
  province: "", district: "", sector: "", cell: "", village: "",
  phone: "", altPhone: "", email: "", physicalAddress: "",
  agentType: "sub", businessName: "", businessType: "", tradingAddress: "", bankName: "", bankAccount: "",
  referredBy: "", referralCode: "", referrerPhone: "",
  idDocName: "", passportDocName: "", businessDocName: "",
  gpsLat: "", gpsLng: "", gpsAccuracy: "",
  agreeTerms: false, agreePrivacy: false,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const required = (val: string) => val.trim().length > 0;

function stepErrors(step: number, form: FormData): string[] {
  const errs: string[] = [];
  if (step === 0) {
    if (!required(form.firstName))  errs.push("First name is required.");
    if (!required(form.lastName))   errs.push("Last name is required.");
    if (!required(form.dob))        errs.push("Date of birth is required.");
    if (!required(form.gender))     errs.push("Gender is required.");
    if (!required(form.nationalId)) errs.push("National ID is required.");
  }
  if (step === 1) {
    if (!required(form.province))   errs.push("Province is required.");
    if (!required(form.district))   errs.push("District is required.");
    if (!required(form.sector))     errs.push("Sector is required.");
  }
  if (step === 2) {
    if (!required(form.phone))      errs.push("Phone number is required.");
    if (form.phone && !/^\+?[0-9\s]{9,15}$/.test(form.phone)) errs.push("Phone number format is invalid.");
    if (!required(form.physicalAddress)) errs.push("Physical address is required.");
  }
  if (step === 3) {
    if (!required(form.agentType))    errs.push("Agent type is required.");
    if (!required(form.businessName)) errs.push("Business name is required.");
  }
  if (step === 6) {
    if (!form.agreeTerms)   errs.push("You must agree to the Terms & Conditions.");
    if (!form.agreePrivacy) errs.push("You must agree to the Privacy Policy.");
  }
  return errs;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

const Field = ({
  label, required: req = false, children, error,
}: {
  label: string; required?: boolean; children: React.ReactNode; error?: string;
}) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-medium text-gray-700 dark:text-white/70">
      {label}{req && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
    {error && <p className="text-xs text-red-500">{error}</p>}
  </div>
);

const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className={`rounded-lg border border-gray-200 dark:border-defaultborder/20 bg-white dark:bg-bodybg2 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary ${props.className ?? ""}`}
  />
);

const Select = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select
    {...props}
    className={`rounded-lg border border-gray-200 dark:border-defaultborder/20 bg-white dark:bg-bodybg2 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary ${props.className ?? ""}`}
  />
);

// ─── Stepper Header ──────────────────────────────────────────────────────────

const Stepper = ({ current, total }: { current: number; total: number }) => (
  <div className="w-full mb-8">
    <div className="flex items-center justify-between relative">
      {/* connector line */}
      <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 dark:bg-defaultborder/20 z-0" />
      <div
        className="absolute top-4 left-0 h-0.5 bg-primary z-0 transition-all duration-500"
        style={{ width: `${(current / (total - 1)) * 100}%` }}
      />
      {STEP_LABELS.map((label, i) => (
        <div key={i} className="flex flex-col items-center z-10 relative">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-300
              ${i < current  ? "bg-primary border-primary text-white"
              : i === current ? "bg-white dark:bg-bodybg2 border-primary text-primary"
              : "bg-white dark:bg-bodybg2 border-gray-300 dark:border-defaultborder/30 text-gray-400"}`}
          >
            {i < current ? <i className="bx bx-check text-sm" /> : i + 1}
          </div>
          <span className={`hidden sm:block mt-1.5 text-[10px] font-semibold whitespace-nowrap
            ${i === current ? "text-primary" : i < current ? "text-gray-500" : "text-gray-400 dark:text-white/30"}`}>
            {label}
          </span>
        </div>
      ))}
    </div>
    {/* Mobile label */}
    <p className="sm:hidden text-center text-xs font-semibold text-primary mt-3">
      Step {current + 1} of {total}: {STEP_LABELS[current]}
    </p>
  </div>
);

// ─── Step Components ─────────────────────────────────────────────────────────

const Step1 = ({ form, update, errors }: { form: FormData; update: (k: keyof FormData, v: any) => void; errors: string[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
    <Field label="First Name" required error={errors.find(e => e.includes("First"))}>
      <Input value={form.firstName} onChange={e => update("firstName", e.target.value)} placeholder="e.g. Jean Bosco" />
    </Field>
    <Field label="Last Name" required error={errors.find(e => e.includes("Last"))}>
      <Input value={form.lastName} onChange={e => update("lastName", e.target.value)} placeholder="e.g. Niyonzima" />
    </Field>
    <Field label="Date of Birth" required error={errors.find(e => e.includes("birth"))}>
      <Input type="date" value={form.dob} onChange={e => update("dob", e.target.value)} />
    </Field>
    <Field label="Gender" required error={errors.find(e => e.includes("Gender"))}>
      <Select value={form.gender} onChange={e => update("gender", e.target.value)}>
        <option value="">Select gender</option>
        <option>Male</option>
        <option>Female</option>
        <option>Prefer not to say</option>
      </Select>
    </Field>
    <Field label="Nationality">
      <Input value={form.nationality} onChange={e => update("nationality", e.target.value)} />
    </Field>
    <Field label="National ID Number" required error={errors.find(e => e.includes("National ID"))}>
      <Input value={form.nationalId} onChange={e => update("nationalId", e.target.value)} placeholder="1 1990 8 0000000 0 00" />
    </Field>
  </div>
);

const Step2 = ({ form, update, errors }: { form: FormData; update: (k: keyof FormData, v: any) => void; errors: string[] }) => {
  const districts = form.province ? (DISTRICTS[form.province] ?? []) : [];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <Field label="Province" required error={errors.find(e => e.includes("Province"))}>
        <Select value={form.province} onChange={e => { update("province", e.target.value); update("district", ""); }}>
          <option value="">Select province</option>
          {PROVINCES.map(p => <option key={p}>{p}</option>)}
        </Select>
      </Field>
      <Field label="District" required error={errors.find(e => e.includes("District"))}>
        <Select value={form.district} onChange={e => update("district", e.target.value)} disabled={!form.province}>
          <option value="">Select district</option>
          {districts.map(d => <option key={d}>{d}</option>)}
        </Select>
      </Field>
      <Field label="Sector" required error={errors.find(e => e.includes("Sector"))}>
        <Input value={form.sector} onChange={e => update("sector", e.target.value)} placeholder="e.g. Kimironko" />
      </Field>
      <Field label="Cell">
        <Input value={form.cell} onChange={e => update("cell", e.target.value)} placeholder="e.g. Bibare" />
      </Field>
      <Field label="Village" className="sm:col-span-2">
        <Input value={form.village} onChange={e => update("village", e.target.value)} placeholder="e.g. Nyarutarama" />
      </Field>
    </div>
  );
};

const Step3 = ({ form, update, errors }: { form: FormData; update: (k: keyof FormData, v: any) => void; errors: string[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
    <Field label="Primary Phone" required error={errors.find(e => e.includes("Phone"))}>
      <Input type="tel" value={form.phone} onChange={e => update("phone", e.target.value)} placeholder="+250 788 000 000" />
    </Field>
    <Field label="Alternative Phone">
      <Input type="tel" value={form.altPhone} onChange={e => update("altPhone", e.target.value)} placeholder="+250 722 000 000" />
    </Field>
    <Field label="Email Address">
      <Input type="email" value={form.email} onChange={e => update("email", e.target.value)} placeholder="name@example.com" />
    </Field>
    <Field label="Physical Address" required error={errors.find(e => e.includes("address"))}>
      <Input value={form.physicalAddress} onChange={e => update("physicalAddress", e.target.value)} placeholder="Street / Building" />
    </Field>
  </div>
);

const Step4 = ({ form, update, errors }: { form: FormData; update: (k: keyof FormData, v: any) => void; errors: string[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
    <Field label="Agent Type" required error={errors.find(e => e.includes("type"))}>
      <Select value={form.agentType} onChange={e => update("agentType", e.target.value)}>
        <option value="sub">Sub Agent</option>
        <option value="master">Master Agent</option>
        <option value="corporate">Corporate Agent</option>
      </Select>
    </Field>
    <Field label="Business Name" required error={errors.find(e => e.includes("Business name"))}>
      <Input value={form.businessName} onChange={e => update("businessName", e.target.value)} placeholder="e.g. Bosco Mobile Money" />
    </Field>
    <Field label="Business Type">
      <Select value={form.businessType} onChange={e => update("businessType", e.target.value)}>
        <option value="">Select type</option>
        <option>Sole Proprietorship</option>
        <option>Partnership</option>
        <option>Limited Company</option>
        <option>Cooperative</option>
      </Select>
    </Field>
    <Field label="Trading Address">
      <Input value={form.tradingAddress} onChange={e => update("tradingAddress", e.target.value)} placeholder="Shop / Market location" />
    </Field>
    <Field label="Bank Name">
      <Select value={form.bankName} onChange={e => update("bankName", e.target.value)}>
        <option value="">Select bank (optional)</option>
        <option>Bank of Kigali</option>
        <option>Equity Bank Rwanda</option>
        <option>I&M Bank Rwanda</option>
        <option>Cogebanque</option>
        <option>NCBA Bank Rwanda</option>
        <option>Zigama CSS</option>
      </Select>
    </Field>
    <Field label="Bank Account Number">
      <Input value={form.bankAccount} onChange={e => update("bankAccount", e.target.value)} placeholder="Account number" />
    </Field>
  </div>
);

const Step5 = ({ form, update }: { form: FormData; update: (k: keyof FormData, v: any) => void }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
    <Field label="Referred By (Name)">
      <Input value={form.referredBy} onChange={e => update("referredBy", e.target.value)} placeholder="Full name of referrer" />
    </Field>
    <Field label="Referral Code">
      <Input value={form.referralCode} onChange={e => update("referralCode", e.target.value)} placeholder="e.g. REF-00123" />
    </Field>
    <Field label="Referrer Phone">
      <Input type="tel" value={form.referrerPhone} onChange={e => update("referrerPhone", e.target.value)} placeholder="+250 788 000 000" />
    </Field>
    <div className="sm:col-span-2 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/40 rounded-lg p-4 text-sm text-blue-700 dark:text-blue-300">
      <i className="bx bx-info-circle mr-2" />
      Referral information is optional but helps us track agent recruitment pipelines. If you were recruited by a supervisor, enter their details here.
    </div>
  </div>
);

const Step6 = ({ form, update }: { form: FormData; update: (k: keyof FormData, v: any) => void }) => {
  const handleFile = (field: keyof FormData, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) update(field, file.name);
  };

  const UploadBox = ({ label, field, value, accept }: { label: string; field: keyof FormData; value: string; accept?: string }) => (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-gray-700 dark:text-white/70">{label}</label>
      <label className={`flex flex-col items-center justify-center h-28 border-2 border-dashed rounded-xl cursor-pointer transition-colors
        ${value ? "border-green-400 bg-green-50 dark:bg-green-900/10" : "border-gray-300 dark:border-defaultborder/30 bg-gray-50 dark:bg-bodybg hover:bg-gray-100 dark:hover:bg-bodybg2"}`}>
        <input type="file" accept={accept ?? "image/*,.pdf"} className="hidden" onChange={e => handleFile(field, e)} />
        {value ? (
          <>
            <i className="bx bx-check-circle text-2xl text-green-500 mb-1" />
            <span className="text-xs text-green-600 dark:text-green-400 font-medium text-center px-2 break-all">{value}</span>
          </>
        ) : (
          <>
            <i className="bx bx-cloud-upload text-3xl text-gray-400 mb-1" />
            <span className="text-xs text-gray-500">Click to upload</span>
            <span className="text-[10px] text-gray-400">JPG, PNG or PDF</span>
          </>
        )}
      </label>
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
      <UploadBox label="National ID (Front & Back)" field="idDocName" value={form.idDocName} accept="image/*,.pdf" />
      <UploadBox label="Passport Photo" field="passportDocName" value={form.passportDocName} accept="image/*" />
      <UploadBox label="Business Registration (optional)" field="businessDocName" value={form.businessDocName} accept="image/*,.pdf" />
    </div>
  );
};

const Step7 = ({
  form, update, errors, onCapture,
}: {
  form: FormData;
  update: (k: keyof FormData, v: any) => void;
  errors: string[];
  onCapture: () => void;
}) => (
  <div className="flex flex-col gap-6">
    {/* GPS */}
    <div className="bg-gray-50 dark:bg-bodybg rounded-xl border border-gray-100 dark:border-defaultborder/20 p-5">
      <h3 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
        <i className="bx bx-map-pin text-primary text-lg" /> Location Verification
      </h3>
      {form.gpsLat ? (
        <div className="flex items-center gap-3 text-sm text-green-700 dark:text-green-400">
          <i className="bx bx-check-circle text-xl" />
          <span>GPS captured: <strong>{form.gpsLat}, {form.gpsLng}</strong> (accuracy: ±{form.gpsAccuracy}m)</span>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-gray-500 dark:text-white/50">
            Capturing your GPS coordinates helps verify your operating location. Click the button below to capture.
          </p>
          <button
            type="button"
            onClick={onCapture}
            className="self-start px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center gap-2"
          >
            <i className="bx bx-current-location" /> Capture My Location
          </button>
        </div>
      )}
    </div>

    {/* Terms */}
    <div className="flex flex-col gap-4">
      <h3 className="font-semibold text-gray-800 dark:text-white">Terms & Conditions</h3>
      <div className="h-40 overflow-y-auto border border-gray-200 dark:border-defaultborder/20 rounded-lg p-4 text-xs text-gray-600 dark:text-white/50 leading-relaxed">
        <p className="font-bold mb-2">DDIN Agent Network Terms & Conditions</p>
        <p className="mb-2">By applying to become a DDIN Mobile Money Agent, you agree to operate in accordance with all applicable laws of Rwanda, the National Bank of Rwanda regulations, and DDIN's internal policies.</p>
        <p className="mb-2">Agents must maintain sufficient float at all times and report any suspicious transactions. Float is the property of the agent and all customer transactions must be executed promptly and accurately.</p>
        <p className="mb-2">DDIN reserves the right to suspend or deactivate any agent account found to be in violation of these terms. Agents must complete mandatory KYC checks before activation.</p>
        <p className="mb-2">All personal data provided is processed in accordance with Rwanda's Data Protection Law. Data will not be shared with third parties without your consent unless required by law.</p>
        <p>For full terms visit ddin.rw/terms or contact support@ddin.rw</p>
      </div>
      <label className={`flex items-center gap-3 cursor-pointer ${errors.find(e => e.includes("Terms")) ? "text-red-600" : "text-gray-700 dark:text-white/70"}`}>
        <input
          type="checkbox"
          className="w-4 h-4 accent-primary rounded"
          checked={form.agreeTerms}
          onChange={e => update("agreeTerms", e.target.checked)}
        />
        <span className="text-sm">I have read and agree to the <strong>Terms & Conditions</strong></span>
      </label>
      <label className={`flex items-center gap-3 cursor-pointer ${errors.find(e => e.includes("Privacy")) ? "text-red-600" : "text-gray-700 dark:text-white/70"}`}>
        <input
          type="checkbox"
          className="w-4 h-4 accent-primary rounded"
          checked={form.agreePrivacy}
          onChange={e => update("agreePrivacy", e.target.checked)}
        />
        <span className="text-sm">I consent to the <strong>Privacy Policy</strong> and data processing</span>
      </label>
      {errors.length > 0 && (
        <ul className="list-disc list-inside text-xs text-red-500">
          {errors.map((e, i) => <li key={i}>{e}</li>)}
        </ul>
      )}
    </div>
  </div>
);

const Step8 = ({ form }: { form: FormData }) => {
  const Row = ({ label, value }: { label: string; value: string }) => (
    <div className="flex gap-3 py-2 border-b border-gray-100 dark:border-defaultborder/10 last:border-0">
      <span className="w-44 shrink-0 text-xs text-gray-500 dark:text-white/40 font-semibold uppercase tracking-wide">{label}</span>
      <span className="text-sm text-gray-800 dark:text-white font-medium break-all">{value || <span className="text-gray-300 dark:text-white/20 italic">—</span>}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800/30 rounded-xl p-4 text-sm text-green-700 dark:text-green-300 flex items-center gap-3">
        <i className="bx bx-check-shield text-2xl" />
        <span>Please review your application details below before submitting.</span>
      </div>

      {[
        { section: "Personal", rows: [
          { label: "Full Name", value: `${form.firstName} ${form.lastName}` },
          { label: "Date of Birth", value: form.dob },
          { label: "Gender", value: form.gender },
          { label: "Nationality", value: form.nationality },
          { label: "National ID", value: form.nationalId },
        ]},
        { section: "Location", rows: [
          { label: "Province", value: form.province },
          { label: "District", value: form.district },
          { label: "Sector / Cell", value: `${form.sector} / ${form.cell}` },
        ]},
        { section: "Contact", rows: [
          { label: "Phone", value: form.phone },
          { label: "Email", value: form.email },
          { label: "Address", value: form.physicalAddress },
        ]},
        { section: "Business", rows: [
          { label: "Agent Type", value: form.agentType },
          { label: "Business Name", value: form.businessName },
          { label: "Business Type", value: form.businessType },
        ]},
        { section: "Documents", rows: [
          { label: "National ID doc", value: form.idDocName || "Not uploaded" },
          { label: "Passport photo", value: form.passportDocName || "Not uploaded" },
          { label: "Business reg.", value: form.businessDocName || "Not uploaded" },
        ]},
        { section: "GPS", rows: [
          { label: "Coordinates", value: form.gpsLat ? `${form.gpsLat}, ${form.gpsLng}` : "Not captured" },
        ]},
      ].map(({ section, rows }) => (
        <div key={section} className="bg-white dark:bg-bodybg2 border border-gray-100 dark:border-defaultborder/10 rounded-xl p-4">
          <h4 className="text-xs font-bold text-gray-400 dark:text-white/30 uppercase tracking-widest mb-2">{section}</h4>
          {rows.map(r => <Row key={r.label} label={r.label} value={r.value} />)}
        </div>
      ))}
    </div>
  );
};

// ─── Success Screen ───────────────────────────────────────────────────────────

const SuccessScreen = ({ name, agentId, onNew }: { name: string; agentId: string; onNew: () => void }) => {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-5">
      <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
        <i className="bx bx-check text-4xl text-green-500" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Application Submitted!</h2>
        <p className="text-gray-500 dark:text-white/50 text-sm">
          {name}'s application has been received and added to the system as <strong className="text-primary">{agentId}</strong>.
        </p>
      </div>
      <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30 rounded-xl p-4 text-sm text-blue-700 dark:text-blue-300 max-w-md">
        <p className="font-semibold mb-1">What happens next?</p>
        <ol className="list-decimal list-inside text-left space-y-1">
          <li>KYC review by compliance team (1–2 business days)</li>
          <li>Background check and document verification</li>
          <li>Training session scheduling</li>
          <li>Float allocation upon activation</li>
        </ol>
      </div>
      <div className="flex gap-3 flex-wrap justify-center">
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 bg-primary text-white rounded-lg font-semibold text-sm hover:bg-primary/90 transition-colors"
        >
          Back to Dashboard
        </button>
        <button
          onClick={onNew}
          className="px-5 py-2.5 border border-gray-200 dark:border-defaultborder/20 text-gray-700 dark:text-white/70 rounded-lg font-semibold text-sm hover:bg-gray-50 dark:hover:bg-bodybg2 transition-colors"
        >
          Register Another Agent
        </button>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const AgentRecruitment: FC = () => {
  const { state, addAgent } = useDemoStore();
  const navigate = useNavigate();

  const [step, setStep]       = useState(0);
  const [form, setForm]       = useState<FormData>(() => {
    try {
      const draft = localStorage.getItem(DRAFT_KEY);
      return draft ? JSON.parse(draft) : EMPTY_FORM;
    } catch {
      return EMPTY_FORM;
    }
  });
  const [errors,  setErrors]  = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName]   = useState("");
  const [submittedId,   setSubmittedId]     = useState("");
  const [gpsLoading, setGpsLoading]         = useState(false);
  const [draftSaved, setDraftSaved]         = useState(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout>>();

  // Auto-save draft on every change
  useEffect(() => {
    clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)); } catch {}
    }, 600);
    return () => clearTimeout(draftTimer.current);
  }, [form]);

  const update = (key: keyof FormData, value: any) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors([]);
  };

  const handleNext = () => {
    const errs = stepErrors(step, form);
    if (errs.length > 0) { setErrors(errs); return; }
    setErrors([]);
    setStep(s => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setErrors([]);
    setStep(s => s - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveDraft = () => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)); } catch {}
    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 2500);
  };

  const handleCaptureGPS = () => {
    setGpsLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          update("gpsLat", pos.coords.latitude.toFixed(6));
          update("gpsLng", pos.coords.longitude.toFixed(6));
          update("gpsAccuracy", Math.round(pos.coords.accuracy).toString());
          setGpsLoading(false);
        },
        () => {
          // Simulate coordinates for demo when permission denied
          update("gpsLat", (-1.9440 + (Math.random() - 0.5) * 0.05).toFixed(6));
          update("gpsLng", (30.0619 + (Math.random() - 0.5) * 0.05).toFixed(6));
          update("gpsAccuracy", String(Math.floor(5 + Math.random() * 20)));
          setGpsLoading(false);
        },
        { timeout: 8000 },
      );
    } else {
      // No geolocation API — simulate
      update("gpsLat", (-1.9440 + (Math.random() - 0.5) * 0.05).toFixed(6));
      update("gpsLng", (30.0619 + (Math.random() - 0.5) * 0.05).toFixed(6));
      update("gpsAccuracy", String(Math.floor(5 + Math.random() * 20)));
      setGpsLoading(false);
    }
  };

  const handleSubmit = () => {
    const errs = stepErrors(6, form); // re-check GPS/terms step
    if (errs.length > 0) { setErrors(errs); return; }

    // Find matching sector from store
    const sectorMatch = state.sectors.find(
      s => s.name.toLowerCase() === (form.sector || "").toLowerCase(),
    );
    const sectorId    = sectorMatch?.id ?? state.sectors[0]?.id ?? "SEC-01";
    const territoryId = sectorMatch
      ? (state.territories.find(t => t.id === sectorMatch.territoryId)?.id ?? "TER-01")
      : "TER-01";

    const seq = String(state.agents.length + 1).padStart(3, "0");
    const agentId = `AGT-${seq}`;

    addAgent({
      name:        `${form.firstName} ${form.lastName}`,
      phone:       form.phone,
      sectorId,
      territoryId,
    });

    // Clear draft
    try { localStorage.removeItem(DRAFT_KEY); } catch {}

    setSubmittedName(`${form.firstName} ${form.lastName}`);
    setSubmittedId(agentId);
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNew = () => {
    setForm(EMPTY_FORM);
    setStep(0);
    setErrors([]);
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <Fragment>
        <Pageheader currentpage="Agent Recruitment" activepage="Network" mainpage="Recruitment" />
        <div className="max-w-2xl mx-auto">
          <SuccessScreen name={submittedName} agentId={submittedId} onNew={handleNew} />
        </div>
      </Fragment>
    );
  }

  const isLastStep = step === STEP_LABELS.length - 1;

  return (
    <Fragment>
      <Pageheader currentpage="Agent Recruitment" activepage="Network" mainpage="Recruitment" />

      <div className="max-w-3xl mx-auto">
        {/* Draft banner */}
        {draftSaved && (
          <div className="mb-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg px-4 py-2.5 text-sm text-blue-700 dark:text-blue-300 flex items-center gap-2">
            <i className="bx bx-save" /> Draft saved successfully.
          </div>
        )}

        <div className="bg-white dark:bg-bodybg2 rounded-2xl shadow-sm border border-gray-100 dark:border-defaultborder/10 p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">New Agent Application</h1>
            <span className="text-xs text-gray-400 dark:text-white/30">Step {step + 1} / {STEP_LABELS.length}</span>
          </div>

          <Stepper current={step} total={STEP_LABELS.length} />

          {/* Step content */}
          <div className="min-h-[280px]">
            {step === 0 && <Step1 form={form} update={update} errors={errors} />}
            {step === 1 && <Step2 form={form} update={update} errors={errors} />}
            {step === 2 && <Step3 form={form} update={update} errors={errors} />}
            {step === 3 && <Step4 form={form} update={update} errors={errors} />}
            {step === 4 && <Step5 form={form} update={update} />}
            {step === 5 && <Step6 form={form} update={update} />}
            {step === 6 && (
              <Step7
                form={form}
                update={update}
                errors={errors}
                onCapture={handleCaptureGPS}
              />
            )}
            {step === 7 && <Step8 form={form} />}
          </div>

          {/* GPS loading overlay */}
          {gpsLoading && (
            <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-bodybg2 rounded-2xl p-8 flex flex-col items-center gap-4 shadow-xl">
                <div className="animate-spin w-10 h-10 border-4 border-primary border-t-transparent rounded-full" />
                <p className="text-sm font-semibold text-gray-700 dark:text-white">Capturing location…</p>
              </div>
            </div>
          )}

          {/* Error list */}
          {errors.length > 0 && step !== 6 && (
            <ul className="mt-5 list-disc list-inside text-xs text-red-500 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30 rounded-lg p-3 space-y-0.5">
              {errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          )}

          {/* Navigation buttons */}
          <div className="flex items-center justify-between mt-8 pt-5 border-t border-gray-100 dark:border-defaultborder/10">
            <div className="flex gap-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 border border-gray-200 dark:border-defaultborder/20 text-gray-700 dark:text-white/70 rounded-lg text-sm font-semibold hover:bg-gray-50 dark:hover:bg-bodybg transition-colors flex items-center gap-2"
                >
                  <i className="bx bx-chevron-left" /> Back
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-4 py-2 border border-dashed border-gray-300 dark:border-defaultborder/20 text-gray-500 dark:text-white/40 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-bodybg transition-colors flex items-center gap-2"
              >
                <i className="bx bx-save" /> Save Draft
              </button>
            </div>

            {!isLastStep ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 bg-primary text-white rounded-lg font-semibold text-sm hover:bg-primary/90 transition-colors flex items-center gap-2"
              >
                Next <i className="bx bx-chevron-right" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold text-sm transition-colors flex items-center gap-2"
              >
                <i className="bx bx-send" /> Submit Application
              </button>
            )}
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default AgentRecruitment;
