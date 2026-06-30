"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type FieldType =
  | "text"
  | "textarea"
  | "email"
  | "number"
  | "select"
  | "radio"
  | "checkbox"
  | "date";

type FieldConfig = {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  helpText?: string;
  required: boolean;
  options?: string[];
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
};

type DynamicForm = {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  status: "Draft" | "Published";
  fields: FieldConfig[];
  createdAt: string;
};

type AppUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "Admin" | "User";
  status: "Active" | "Disabled";
  createdAt: string;
};

type FormTemplate = {
  id: string;
  title: string;
  description: string;
  category: string;
  createdBy: string;
  fields: FieldConfig[];
  createdAt: string;
};

type Submission = {
  id: string;
  formId: string;
  data: Record<string, string | boolean>;
  createdAt: string;
};

const STORAGE_FORMS = "df_forms";
const STORAGE_SUBMISSIONS = "df_submissions";
const STORAGE_USERS = "df_users";
const STORAGE_TEMPLATES = "df_templates";
const STORAGE_SESSION = "df_session_user";

const seededAdmin: AppUser = {
  id: "admin_seed",
  name: "System Administrator",
  email: "admin@dynamicforms.local",
  password: "Admin@12345",
  role: "Admin",
  status: "Active",
  createdAt: "2026-06-30T00:00:00.000Z",
};

const starterForms: DynamicForm[] = [
  {
    id: "customer-onboarding",
    ownerId: seededAdmin.id,
    title: "Customer Onboarding Form",
    description:
      "A production-style dynamic form with conditional validation rules and multiple field types.",
    status: "Published",
    createdAt: new Date().toISOString(),
    fields: [
      {
        id: "fullName",
        type: "text",
        label: "Full name",
        placeholder: "Jane Doe",
        required: true,
        minLength: 3,
        helpText: "Used for customer identity verification.",
      },
      {
        id: "email",
        type: "email",
        label: "Work email",
        placeholder: "jane@company.com",
        required: true,
      },
      {
        id: "companySize",
        type: "select",
        label: "Company size",
        required: true,
        options: ["1-10", "11-50", "51-200", "201-1000", "1000+"],
      },
      {
        id: "priority",
        type: "radio",
        label: "Implementation priority",
        required: true,
        options: ["Low", "Medium", "High"],
      },
      {
        id: "requirements",
        type: "textarea",
        label: "Requirements",
        placeholder: "Tell us what the customer needs...",
        required: false,
        maxLength: 300,
      },
      {
        id: "terms",
        type: "checkbox",
        label: "I confirm this information is accurate",
        required: true,
      },
    ],
  },
];

const starterTemplates: FormTemplate[] = [
  {
    id: "tpl_customer_onboarding",
    title: "Customer Onboarding",
    description: "Collect customer identity, company profile, priority and requirements.",
    category: "Business",
    createdBy: seededAdmin.id,
    createdAt: "2026-06-30T00:00:00.000Z",
    fields: starterForms[0].fields,
  },
  {
    id: "tpl_event_registration",
    title: "Event Registration",
    description: "Register attendees with contact details, attendance date and consent.",
    category: "Events",
    createdBy: seededAdmin.id,
    createdAt: "2026-06-30T00:00:00.000Z",
    fields: [
      { id: "fullName", type: "text", label: "Full name", required: true, placeholder: "Jane Doe" },
      { id: "email", type: "email", label: "Email address", required: true, placeholder: "jane@example.com" },
      { id: "attendanceDate", type: "date", label: "Preferred attendance date", required: true },
      { id: "ticketType", type: "radio", label: "Ticket type", required: true, options: ["Standard", "VIP", "Student"] },
      { id: "consent", type: "checkbox", label: "I agree to receive event updates", required: true, placeholder: "Yes, I consent" },
    ],
  },
  {
    id: "tpl_feedback_survey",
    title: "Feedback Survey",
    description: "Capture ratings and detailed qualitative feedback from respondents.",
    category: "Survey",
    createdBy: seededAdmin.id,
    createdAt: "2026-06-30T00:00:00.000Z",
    fields: [
      { id: "name", type: "text", label: "Name", required: false, placeholder: "Optional" },
      { id: "rating", type: "radio", label: "Overall rating", required: true, options: ["Excellent", "Good", "Average", "Poor"] },
      { id: "comments", type: "textarea", label: "What can we improve?", required: false, maxLength: 500 },
    ],
  },
];

const blankField = (): FieldConfig => ({
  id: `field_${crypto.randomUUID().slice(0, 8)}`,
  type: "text",
  label: "New field",
  placeholder: "Enter value",
  required: false,
  options: [],
});

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hour12: false,
  }).format(new Date(value));
}

function validateField(field: FieldConfig, value: string | boolean) {
  if (field.required) {
    if (field.type === "checkbox" && value !== true) return "This confirmation is required.";
    if (field.type !== "checkbox" && !String(value ?? "").trim()) return "This field is required.";
  }

  const stringValue = String(value ?? "").trim();
  if (!stringValue) return "";
  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(stringValue)) {
    return "Enter a valid email address.";
  }
  if (field.minLength && stringValue.length < field.minLength) {
    return `Minimum ${field.minLength} characters required.`;
  }
  if (field.maxLength && stringValue.length > field.maxLength) {
    return `Maximum ${field.maxLength} characters allowed.`;
  }
  if (field.type === "number") {
    const numeric = Number(stringValue);
    if (Number.isNaN(numeric)) return "Enter a valid number.";
    if (field.min !== undefined && numeric < field.min) return `Minimum value is ${field.min}.`;
    if (field.max !== undefined && numeric > field.max) return `Maximum value is ${field.max}.`;
  }
  if (field.pattern) {
    try {
      if (!new RegExp(field.pattern).test(stringValue)) return "Value does not match the configured pattern.";
    } catch {
      return "Configured regex pattern is invalid.";
    }
  }
  return "";
}

export default function Home() {
  const [forms, setForms] = useState<DynamicForm[]>(starterForms);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [users, setUsers] = useState<AppUser[]>([seededAdmin]);
  const [templates, setTemplates] = useState<FormTemplate[]>(starterTemplates);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [activeFormId, setActiveFormId] = useState(starterForms[0].id);
  const [view, setView] = useState<"dashboard" | "editor" | "admin">("dashboard");
  const [activeTab, setActiveTab] = useState<"builder" | "preview" | "submissions" | "schema">("builder");
  const [response, setResponse] = useState<Record<string, string | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loginEmail, setLoginEmail] = useState(seededAdmin.email);
  const [loginPassword, setLoginPassword] = useState(seededAdmin.password);
  const [toast, setToast] = useState("Ready to build dynamic forms.");

  useEffect(() => {
    async function hydrateStore() {
      const localForms = loadJson(STORAGE_FORMS, starterForms);
      const localSubmissions = loadJson<Submission[]>(STORAGE_SUBMISSIONS, []);
      const localUsers = loadJson<AppUser[]>(STORAGE_USERS, [seededAdmin]);
      const localTemplates = loadJson<FormTemplate[]>(STORAGE_TEMPLATES, starterTemplates);
      const localSession = loadJson<string | null>(STORAGE_SESSION, null);

      try {
        const response = await fetch("/api/store", { cache: "no-store" });
        const store = (await response.json()) as { forms?: DynamicForm[]; submissions?: Submission[]; users?: AppUser[]; templates?: FormTemplate[] };
        const hydratedUsers = store.users?.length ? store.users : localUsers;
        setUsers(hydratedUsers.some((user) => user.id === seededAdmin.id) ? hydratedUsers : [seededAdmin, ...hydratedUsers]);
        setTemplates(store.templates?.length ? store.templates : localTemplates);
        setForms((store.forms?.length ? store.forms : localForms).map((form) => ({ ...form, ownerId: form.ownerId ?? seededAdmin.id })));
        setSubmissions(store.submissions?.length ? store.submissions : localSubmissions);
        setSessionUserId(localSession);
      } catch {
        setUsers(localUsers.some((user) => user.id === seededAdmin.id) ? localUsers : [seededAdmin, ...localUsers]);
        setTemplates(localTemplates);
        setForms(localForms.map((form) => ({ ...form, ownerId: form.ownerId ?? seededAdmin.id })));
        setSubmissions(localSubmissions);
        setSessionUserId(localSession);
      }
    }

    hydrateStore();
  }, []);

  useEffect(() => {
    saveJson(STORAGE_FORMS, forms);
    saveJson(STORAGE_SUBMISSIONS, submissions);
    saveJson(STORAGE_USERS, users);
    saveJson(STORAGE_TEMPLATES, templates);
    fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ forms, submissions, users, templates }),
    }).catch(() => undefined);
  }, [forms, submissions, users, templates]);

  useEffect(() => {
    saveJson(STORAGE_SESSION, sessionUserId);
  }, [sessionUserId]);

  const currentUser = users.find((user) => user.id === sessionUserId) ?? null;
  const visibleForms = currentUser?.role === "Admin" ? forms : forms.filter((form) => form.ownerId === currentUser?.id);

  const activeForm = useMemo(
    () => forms.find((form) => form.id === activeFormId) ?? forms[0],
    [forms, activeFormId],
  );

  const activeSubmissions = submissions.filter((submission) => submission.formId === activeForm?.id);

  function updateActiveForm(patch: Partial<DynamicForm>) {
    setForms((current) => current.map((form) => (form.id === activeForm.id ? { ...form, ...patch } : form)));
  }

  function updateField(fieldId: string, patch: Partial<FieldConfig>) {
    updateActiveForm({
      fields: activeForm.fields.map((field) => (field.id === fieldId ? { ...field, ...patch } : field)),
    });
  }

  function addForm() {
    if (!currentUser) return;
    const form: DynamicForm = {
      id: `form_${crypto.randomUUID().slice(0, 8)}`,
      ownerId: currentUser.id,
      title: "Untitled Dynamic Form",
      description: "Describe who should complete this form and why.",
      status: "Draft",
      fields: [blankField()],
      createdAt: new Date().toISOString(),
    };
    setForms((current) => [form, ...current]);
    setActiveFormId(form.id);
    setActiveTab("builder");
    setView("editor");
    setToast("New form created.");
  }

  function createFormFromTemplate(template: FormTemplate) {
    if (!currentUser) return;
    const form: DynamicForm = {
      id: `form_${crypto.randomUUID().slice(0, 8)}`,
      ownerId: currentUser.id,
      title: template.title,
      description: template.description,
      status: "Draft",
      fields: template.fields.map((field) => ({ ...field, id: `${field.id}_${crypto.randomUUID().slice(0, 4)}` })),
      createdAt: new Date().toISOString(),
    };
    setForms((current) => [form, ...current]);
    setActiveFormId(form.id);
    setActiveTab("builder");
    setView("editor");
    setToast(`Created form from ${template.title} template.`);
  }

  function openForm(formId: string) {
    setActiveFormId(formId);
    setActiveTab("builder");
    setView("editor");
  }

  function duplicateForm() {
    const copy = {
      ...activeForm,
      id: `form_${crypto.randomUUID().slice(0, 8)}`,
      ownerId: currentUser?.id ?? activeForm.ownerId,
      title: `${activeForm.title} Copy`,
      status: "Draft" as const,
      createdAt: new Date().toISOString(),
    };
    setForms((current) => [copy, ...current]);
    setActiveFormId(copy.id);
    setToast("Form duplicated for faster iteration.");
  }

  function login(event: FormEvent) {
    event.preventDefault();
    const user = users.find((item) => item.email.toLowerCase() === loginEmail.toLowerCase() && item.password === loginPassword && item.status === "Active");
    if (!user) {
      setToast("Invalid login details or disabled account.");
      return;
    }
    setSessionUserId(user.id);
    setView("dashboard");
    setToast(`Welcome, ${user.name}.`);
  }

  function logout() {
    setSessionUserId(null);
    setView("dashboard");
    setToast("Signed out.");
  }

  function addUser(user: Omit<AppUser, "id" | "createdAt" | "status">) {
    setUsers((current) => [
      { ...user, id: `user_${crypto.randomUUID().slice(0, 8)}`, status: "Active", createdAt: new Date().toISOString() },
      ...current,
    ]);
    setToast("User onboarded successfully.");
  }

  function toggleUserStatus(userId: string) {
    setUsers((current) => current.map((user) => user.id === userId ? { ...user, status: user.status === "Active" ? "Disabled" : "Active" } : user));
  }

  function saveActiveFormAsTemplate() {
    if (!currentUser || currentUser.role !== "Admin") return;
    setTemplates((current) => [{
      id: `tpl_${crypto.randomUUID().slice(0, 8)}`,
      title: activeForm.title,
      description: activeForm.description,
      category: "Admin",
      createdBy: currentUser.id,
      fields: activeForm.fields,
      createdAt: new Date().toISOString(),
    }, ...current]);
    setToast("Template added to gallery.");
  }

  function deleteForm(formId: string) {
    const formToDelete = forms.find((form) => form.id === formId);
    if (!formToDelete) return;

    const confirmed = window.confirm(`Delete "${formToDelete.title}"? This removes the form and all its submissions.`);
    if (!confirmed) return;

    const remainingForms = forms.filter((form) => form.id !== formId);
    setForms(remainingForms);
    setSubmissions((current) => current.filter((submission) => submission.formId !== formId));

    if (activeFormId === formId) {
      setActiveFormId((remainingForms[0] ?? starterForms[0]).id);
      setView("dashboard");
      setActiveTab("builder");
    }

    setToast(`${formToDelete.status} form deleted.`);
  }

  async function copyResponderLink(formId: string) {
    const fullUrl = `${window.location.origin}/forms/${formId}`;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setToast(`Responder link copied: ${fullUrl}`);
    } catch {
      const fallback = document.createElement("textarea");
      fallback.value = fullUrl;
      document.body.appendChild(fallback);
      fallback.select();
      document.execCommand("copy");
      document.body.removeChild(fallback);
      setToast(`Responder link copied: ${fullUrl}`);
    }
  }

  function submitPreview(event: FormEvent) {
    event.preventDefault();
    const nextErrors = Object.fromEntries(
      activeForm.fields.map((field) => [field.id, validateField(field, response[field.id] ?? "")]).filter(([, error]) => error),
    ) as Record<string, string>;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setToast("Submission blocked by dynamic validation rules.");
      return;
    }

    setSubmissions((current) => [
      {
        id: `sub_${crypto.randomUUID().slice(0, 8)}`,
        formId: activeForm.id,
        data: response,
        createdAt: new Date().toISOString(),
      },
      ...current,
    ]);
    setResponse({});
    setToast("Submission stored successfully.");
    setActiveTab("submissions");
  }

  if (!activeForm) return null;

  if (!currentUser) {
    return (
      <LoginScreen
        email={loginEmail}
        password={loginPassword}
        setEmail={setLoginEmail}
        setPassword={setLoginPassword}
        login={login}
        toast={toast}
      />
    );
  }

  if (view === "admin" && currentUser.role === "Admin") {
    return (
      <AdminPanel
        forms={forms}
        submissions={submissions}
        users={users}
        templates={templates}
        currentUser={currentUser}
        addUser={addUser}
        toggleUserStatus={toggleUserStatus}
        setView={setView}
        toast={toast}
      />
    );
  }

  if (view === "dashboard") {
    return (
      <Dashboard
        forms={visibleForms}
        submissions={submissions}
        templates={templates}
        currentUser={currentUser}
        addForm={addForm}
        createFormFromTemplate={createFormFromTemplate}
        openForm={openForm}
        deleteForm={deleteForm}
        logout={logout}
        openAdmin={() => setView("admin")}
        toast={toast}
      />
    );
  }

  return (
    <main className="min-h-screen bg-[#f0ebf8] text-[#202124]">
      <header className="sticky top-0 z-20 border-b border-[#dadce0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button onClick={() => setView("dashboard")} className="rounded px-3 py-2 text-sm font-medium text-[#5f6368] hover:bg-[#f1f3f4]">← Forms</button>
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded bg-[#673ab7] text-lg font-bold text-white sm:h-10 sm:w-10 sm:text-xl">F</div>
            <div className="min-w-0">
              <p className="truncate text-lg font-medium">{activeForm.title}</p>
              <p className="text-xs text-[#5f6368]">Saved automatically · {activeForm.status} · {currentUser.name}</p>
            </div>
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <Metric label="Forms" value={forms.length} />
            <Metric label="Responses" value={submissions.length} />
          </div>
          <div className="flex w-full gap-2 overflow-x-auto pb-1 lg:w-auto lg:justify-end lg:overflow-visible lg:pb-0">
            <Action onClick={duplicateForm}>Duplicate</Action>
            {currentUser.role === "Admin" && <Action onClick={saveActiveFormAsTemplate}>Save as template</Action>}
            <Action onClick={() => copyResponderLink(activeForm.id)}>Copy link</Action>
            <Action onClick={() => deleteForm(activeForm.id)}>Delete</Action>
            <Action onClick={logout}>Logout</Action>
            <button onClick={() => updateActiveForm({ status: activeForm.status === "Published" ? "Draft" : "Published" })} className="shrink-0 rounded bg-[#673ab7] px-4 py-2 text-sm font-medium text-white hover:bg-[#5e35b1]">{activeForm.status === "Published" ? "Unpublish" : "Publish"}</button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6">
        <section>
          <div className="mb-4 overflow-hidden rounded-lg border border-[#dadce0] bg-white shadow-sm">
            <div className="h-3 bg-[#673ab7]" />
            <div className="p-6">
              <input
                value={activeForm.title}
                onChange={(event) => updateActiveForm({ title: event.target.value })}
                className="w-full border-0 border-b border-transparent bg-transparent text-3xl font-normal outline-none focus:border-[#673ab7]"
              />
              <input
                value={activeForm.description}
                onChange={(event) => updateActiveForm({ description: event.target.value })}
                className="mt-3 w-full border-0 border-b border-transparent bg-transparent text-sm text-[#5f6368] outline-none focus:border-[#673ab7]"
              />
            </div>
          </div>

          <nav className="mb-4 flex overflow-x-auto border-b border-[#dadce0] bg-white sm:justify-center">
            {(["builder", "preview", "submissions", "schema"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium capitalize transition sm:px-6 ${activeTab === tab ? "border-[#673ab7] text-[#673ab7]" : "border-transparent text-[#5f6368] hover:bg-[#f8fafd]"}`}
              >
                {tab === "builder" ? "Questions" : tab === "submissions" ? `Responses (${activeSubmissions.length})` : tab}
              </button>
            ))}
          </nav>

          {activeTab === "builder" && <Builder fields={activeForm.fields} updateField={updateField} setFields={(fields) => updateActiveForm({ fields })} />}
          {activeTab === "preview" && <Preview form={activeForm} response={response} setResponse={setResponse} errors={errors} submitPreview={submitPreview} />}
          {activeTab === "submissions" && <Submissions form={activeForm} submissions={activeSubmissions} />}
          {activeTab === "schema" && <SchemaViewer form={activeForm} />}
        </section>

        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded bg-[#323232] px-5 py-3 text-sm text-white shadow-lg">
          {toast}
        </div>
      </section>
    </main>
  );
}

function LoginScreen({
  email,
  password,
  setEmail,
  setPassword,
  login,
  toast,
}: {
  email: string;
  password: string;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  login: (event: FormEvent) => void;
  toast: string;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f0ebf8] px-4 text-[#202124]">
      <form onSubmit={login} className="w-full max-w-md overflow-hidden rounded-lg border border-[#dadce0] bg-white shadow-sm">
        <div className="h-3 bg-[#673ab7]" />
        <div className="space-y-5 p-6">
          <div>
            <h1 className="text-3xl font-normal">Admin sign in</h1>
            <p className="mt-2 text-sm text-[#5f6368]">Protected dashboard for form owners and administrators.</p>
          </div>
          <label className="block text-sm font-medium text-[#5f6368]">
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded border border-[#dadce0] px-3 py-3 text-[#202124] outline-none focus:border-[#673ab7]" />
          </label>
          <label className="block text-sm font-medium text-[#5f6368]">
            Password
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded border border-[#dadce0] px-3 py-3 text-[#202124] outline-none focus:border-[#673ab7]" />
          </label>
          <div className="rounded bg-[#f8fafd] p-3 text-xs text-[#5f6368]">
            Seed admin: <b>{seededAdmin.email}</b> / <b>{seededAdmin.password}</b>
          </div>
          <button className="w-full rounded bg-[#673ab7] px-5 py-3 text-sm font-medium text-white hover:bg-[#5e35b1]">Sign in</button>
          <p className="text-center text-sm text-[#5f6368]">{toast}</p>
        </div>
      </form>
    </main>
  );
}

function AdminPanel({
  forms,
  submissions,
  users,
  templates,
  currentUser,
  addUser,
  toggleUserStatus,
  setView,
  toast,
}: {
  forms: DynamicForm[];
  submissions: Submission[];
  users: AppUser[];
  templates: FormTemplate[];
  currentUser: AppUser;
  addUser: (user: Omit<AppUser, "id" | "createdAt" | "status">) => void;
  toggleUserStatus: (userId: string) => void;
  setView: (view: "dashboard" | "editor" | "admin") => void;
  toast: string;
}) {
  const [name, setName] = useState("New Form Owner");
  const [email, setEmail] = useState("user@dynamicforms.local");
  const [password, setPassword] = useState("User@12345");
  const [role, setRole] = useState<"Admin" | "User">("User");
  const [adminModule, setAdminModule] = useState<"overview" | "users" | "templates">("overview");
  const [showUserModal, setShowUserModal] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"All" | "Admin" | "User">("All");
  const [userStatusFilter, setUserStatusFilter] = useState<"All" | "Active" | "Disabled">("All");
  const [userSort, setUserSort] = useState<"name" | "role" | "status" | "createdAt">("createdAt");
  const publishedForms = forms.filter((form) => form.status === "Published").length;
  const activeUsers = users.filter((user) => user.status === "Active").length;
  const adminUsers = users.filter((user) => user.role === "Admin").length;
  const standardUsers = users.filter((user) => user.role === "User").length;
  const disabledUsers = users.filter((user) => user.status === "Disabled").length;
  const filteredUsers = users
    .filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(userSearch.toLowerCase()))
    .filter((user) => userRoleFilter === "All" || user.role === userRoleFilter)
    .filter((user) => userStatusFilter === "All" || user.status === userStatusFilter)
    .sort((first, second) => String(second[userSort]).localeCompare(String(first[userSort])));

  function submitUser(event: FormEvent) {
    event.preventDefault();
    addUser({ name, email, password, role });
    setShowUserModal(false);
    setName("New Form Owner");
    setEmail("user@dynamicforms.local");
    setPassword("User@12345");
    setRole("User");
  }

  return (
    <main className="min-h-screen bg-[#f8fafd] text-[#202124]">
      <header className="border-b border-[#dadce0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-normal">Admin panel</h1>
            <p className="text-xs text-[#5f6368]">Signed in as {currentUser.name}</p>
          </div>
          <button onClick={() => setView("dashboard")} className="rounded px-4 py-2 text-sm font-medium text-[#673ab7] hover:bg-[#f4effc]">Back to dashboard</button>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-4 py-8">
        <nav className="mb-6 flex overflow-x-auto rounded-lg border border-[#dadce0] bg-white p-1 shadow-sm">
          {(["overview", "users", "templates"] as const).map((module) => (
            <button key={module} onClick={() => setAdminModule(module)} className={`shrink-0 rounded-md px-4 py-2 text-sm font-medium capitalize ${adminModule === module ? "bg-[#673ab7] text-white" : "text-[#5f6368] hover:bg-[#f4effc]"}`}>{module}</button>
          ))}
        </nav>

        {adminModule === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <AdminStat label="Total forms" value={forms.length} />
              <AdminStat label="Published forms" value={publishedForms} />
              <AdminStat label="Responses" value={submissions.length} />
              <AdminStat label="Active users" value={activeUsers} />
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-[#dadce0] bg-white p-5 shadow-sm">
                <h2 className="font-medium">Platform health</h2>
                <p className="mt-2 text-sm text-[#5f6368]">Admins can monitor form publishing, user onboarding, response collection, and template availability from this control center.</p>
              </div>
              <div className="rounded-lg border border-[#dadce0] bg-white p-5 shadow-sm">
                <h2 className="font-medium">Quick actions</h2>
                <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => setAdminModule("users")} className="rounded bg-[#673ab7] px-4 py-2 text-sm text-white">Manage users</button><button onClick={() => setAdminModule("templates")} className="rounded px-4 py-2 text-sm font-medium text-[#673ab7] hover:bg-[#f4effc]">Manage templates</button></div>
              </div>
            </div>
          </div>
        )}

        {adminModule === "users" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <AdminStat label="Total users" value={users.length} />
              <AdminStat label="Active users" value={activeUsers} />
              <AdminStat label="Admin users" value={adminUsers} />
              <AdminStat label="Disabled users" value={disabledUsers} />
            </div>
            <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
              <div className="rounded-lg border border-[#dadce0] bg-white p-5 shadow-sm">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div><h2 className="font-medium">User distribution</h2><p className="text-sm text-[#5f6368]">Role and account status overview.</p></div>
                  <button onClick={() => setShowUserModal(true)} className="rounded bg-[#673ab7] px-4 py-2 text-sm font-medium text-white">+ Add user</button>
                </div>
                <div className="space-y-4">
                  <GraphBar label="Admins" value={adminUsers} total={Math.max(users.length, 1)} color="bg-[#673ab7]" />
                  <GraphBar label="Standard users" value={standardUsers} total={Math.max(users.length, 1)} color="bg-[#1a73e8]" />
                  <GraphBar label="Disabled" value={disabledUsers} total={Math.max(users.length, 1)} color="bg-[#d93025]" />
                </div>
              </div>
              <div className="rounded-lg border border-[#dadce0] bg-white p-5 shadow-sm">
                <h2 className="font-medium">Access policy</h2>
                <p className="mt-2 text-sm leading-6 text-[#5f6368]">Admins manage all forms, users, and templates. Standard users only see and manage forms they own.</p>
              </div>
            </div>
            <div className="rounded-lg border border-[#dadce0] bg-white shadow-sm">
              <div className="border-b border-[#dadce0] px-5 py-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div><h2 className="font-medium">Users data table</h2><p className="text-sm text-[#5f6368]">Search, filter, sort, and manage accounts.</p></div>
                  <button onClick={() => setShowUserModal(true)} className="rounded bg-[#673ab7] px-4 py-2 text-sm font-medium text-white">Add user</button>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-4">
                  <input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search users..." className="rounded border border-[#dadce0] px-3 py-2 text-sm text-[#202124] outline-none focus:border-[#673ab7]" />
                  <select value={userRoleFilter} onChange={(event) => setUserRoleFilter(event.target.value as "All" | "Admin" | "User")} className="rounded border border-[#dadce0] px-3 py-2 text-sm text-[#202124] outline-none focus:border-[#673ab7]"><option>All</option><option>Admin</option><option>User</option></select>
                  <select value={userStatusFilter} onChange={(event) => setUserStatusFilter(event.target.value as "All" | "Active" | "Disabled")} className="rounded border border-[#dadce0] px-3 py-2 text-sm text-[#202124] outline-none focus:border-[#673ab7]"><option>All</option><option>Active</option><option>Disabled</option></select>
                  <select value={userSort} onChange={(event) => setUserSort(event.target.value as "name" | "role" | "status" | "createdAt")} className="rounded border border-[#dadce0] px-3 py-2 text-sm text-[#202124] outline-none focus:border-[#673ab7]"><option value="createdAt">Newest</option><option value="name">Name</option><option value="role">Role</option><option value="status">Status</option></select>
                </div>
              </div>
              <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-[#dadce0] text-xs uppercase tracking-wide text-[#5f6368]"><tr><th className="px-5 py-3 font-medium">User</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Created</th><th className="px-5 py-3 font-medium">Actions</th></tr></thead><tbody>{filteredUsers.map((user) => <tr key={user.id} className="border-b border-[#f1f3f4] hover:bg-[#f8fafd]"><td className="px-5 py-4 font-medium">{user.name}<p className="text-xs text-[#5f6368]">{user.email}</p></td><td className="px-5 py-4">{user.role}</td><td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-medium ${user.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{user.status}</span></td><td className="px-5 py-4 text-[#5f6368]">{formatDate(user.createdAt)}</td><td className="px-5 py-4"><button disabled={user.id === seededAdmin.id} onClick={() => toggleUserStatus(user.id)} className="rounded px-3 py-2 text-sm font-medium text-[#673ab7] disabled:text-[#dadce0]">{user.status === "Active" ? "Disable" : "Enable"}</button></td></tr>)}</tbody></table></div>
            </div>
            {showUserModal && <UserModal name={name} email={email} password={password} role={role} setName={setName} setEmail={setEmail} setPassword={setPassword} setRole={setRole} submitUser={submitUser} close={() => setShowUserModal(false)} />}
          </div>
        )}

        {adminModule === "templates" && (
          <div className="rounded-lg border border-[#dadce0] bg-white p-5 shadow-sm">
            <h2 className="font-medium">Template gallery</h2>
            <p className="mt-1 text-sm text-[#5f6368]">Admins can add templates by opening a form and selecting “Save as template”.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{templates.map((template) => <div key={template.id} className="rounded border border-[#dadce0] p-4"><p className="font-medium">{template.title}</p><p className="mt-1 text-sm text-[#5f6368]">{template.description}</p><p className="mt-3 text-xs text-[#5f6368]">{template.category} · {template.fields.length} questions</p></div>)}</div>
          </div>
        )}
      </section>
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded bg-[#323232] px-5 py-3 text-sm text-white shadow-lg">{toast}</div>
    </main>
  );
}

function AdminStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#dadce0] bg-white p-5 shadow-sm">
      <p className="text-sm text-[#5f6368]">{label}</p>
      <p className="mt-2 text-3xl font-normal text-[#202124]">{value}</p>
    </div>
  );
}

function GraphBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const width = `${Math.round((value / total) * 100)}%`;
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm"><span>{label}</span><span className="text-[#5f6368]">{value}</span></div>
      <div className="h-3 overflow-hidden rounded-full bg-[#f1f3f4]"><div className={`h-full ${color}`} style={{ width }} /></div>
    </div>
  );
}

function UserModal({
  name,
  email,
  password,
  role,
  setName,
  setEmail,
  setPassword,
  setRole,
  submitUser,
  close,
}: {
  name: string;
  email: string;
  password: string;
  role: "Admin" | "User";
  setName: (value: string) => void;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  setRole: (value: "Admin" | "User") => void;
  submitUser: (event: FormEvent) => void;
  close: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4">
      <form onSubmit={submitUser} className="w-full max-w-lg rounded-lg bg-white shadow-2xl">
        <div className="border-b border-[#dadce0] px-6 py-4"><h2 className="text-xl font-normal">Add new user</h2><p className="text-sm text-[#5f6368]">Onboard a user into the protected admin workspace.</p></div>
        <div className="space-y-4 p-6">
          <Control label="Name" value={name} onChange={setName} />
          <Control label="Email" value={email} onChange={setEmail} />
          <Control label="Password" value={password} onChange={setPassword} />
          <label className="block space-y-1 text-xs font-medium uppercase tracking-wide text-[#5f6368]">Role
            <select value={role} onChange={(event) => setRole(event.target.value as "Admin" | "User")} className="w-full rounded border border-[#dadce0] bg-white px-3 py-3 text-sm normal-case text-[#202124] outline-none focus:border-[#673ab7]"><option>Admin</option><option>User</option></select>
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#dadce0] px-6 py-4"><button type="button" onClick={close} className="rounded px-4 py-2 text-sm font-medium text-[#5f6368] hover:bg-[#f1f3f4]">Cancel</button><button className="rounded bg-[#673ab7] px-4 py-2 text-sm font-medium text-white">Create user</button></div>
      </form>
    </div>
  );
}

function Dashboard({
  forms,
  submissions,
  templates,
  currentUser,
  addForm,
  createFormFromTemplate,
  openForm,
  deleteForm,
  logout,
  openAdmin,
  toast,
}: {
  forms: DynamicForm[];
  submissions: Submission[];
  templates: FormTemplate[];
  currentUser: AppUser;
  addForm: () => void;
  createFormFromTemplate: (template: FormTemplate) => void;
  openForm: (formId: string) => void;
  deleteForm: (formId: string) => void;
  logout: () => void;
  openAdmin: () => void;
  toast: string;
}) {
  const recentForms = forms.slice(0, 6);

  return (
    <main className="min-h-screen bg-[#f8fafd] text-[#202124]">
      <header className="sticky top-0 z-20 border-b border-[#dadce0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-3 sm:px-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded bg-[#673ab7] text-lg font-bold text-white sm:h-10 sm:w-10 sm:text-xl">F</div>
            <div>
              <h1 className="text-xl font-normal">Forms</h1>
              <p className="text-xs text-[#5f6368]">Dynamic form builder workspace</p>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
            {currentUser.role === "Admin" && <button onClick={openAdmin} className="rounded px-5 py-2.5 text-sm font-medium text-[#673ab7] hover:bg-[#f4effc]">Admin panel</button>}
            <button onClick={logout} className="rounded px-5 py-2.5 text-sm font-medium text-[#5f6368] hover:bg-[#f1f3f4]">Logout</button>
            <button onClick={addForm} className="rounded bg-[#673ab7] px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#5e35b1]">
              + Create new form
            </button>
          </div>
        </div>
      </header>

      <section className="border-b border-[#dadce0] bg-[#f1f3f4]">
        <div className="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-medium">Start a new form</h2>
            <span className="rounded px-3 py-2 text-sm font-medium text-[#673ab7]">Template gallery</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button onClick={addForm} className="group rounded-lg border border-[#dadce0] bg-white p-4 text-left shadow-sm transition hover:border-[#673ab7] hover:shadow-md">
              <div className="grid h-28 place-items-center rounded border border-dashed border-[#dadce0] bg-white group-hover:border-[#673ab7] sm:h-36">
                <span className="text-5xl font-light text-[#673ab7]">+</span>
              </div>
              <p className="mt-3 text-sm font-medium">Blank form</p>
            </button>
            {templates.slice(0, 3).map((template) => (
              <button key={template.id} onClick={() => createFormFromTemplate(template)} className="group rounded-lg border border-[#dadce0] bg-white p-4 text-left shadow-sm transition hover:border-[#673ab7] hover:shadow-md">
                <div className="h-28 rounded border border-[#dadce0] bg-[#f0ebf8] p-4 sm:h-36">
                  <div className="mb-3 h-2 rounded bg-[#673ab7]" />
                  <div className="mb-2 h-3 w-3/4 rounded bg-white" />
                  <div className="mb-2 h-3 w-1/2 rounded bg-white" />
                  <div className="mt-6 space-y-2">
                    <div className="h-2 rounded bg-white" />
                    <div className="h-2 w-2/3 rounded bg-white" />
                  </div>
                </div>
                <p className="mt-3 line-clamp-1 text-sm font-medium">{template.title}</p>
                <p className="text-xs text-[#5f6368]">{template.category}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-medium">Recent forms</h2>
            <p className="text-sm text-[#5f6368]">Card view for quick access to forms you are actively editing.</p>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Metric label="Forms" value={forms.length} />
            <Metric label="Responses" value={submissions.length} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recentForms.map((form) => {
            const responseCount = submissions.filter((submission) => submission.formId === form.id).length;
            return (
              <button key={form.id} onClick={() => openForm(form.id)} className="overflow-hidden rounded-lg border border-[#dadce0] bg-white text-left shadow-sm transition hover:border-[#673ab7] hover:shadow-md">
                <div className="h-32 bg-[#f0ebf8] p-4">
                  <div className="h-2 rounded bg-[#673ab7]" />
                  <div className="mt-5 h-3 w-3/4 rounded bg-white" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-white" />
                </div>
                <div className="p-4">
                  <h3 className="line-clamp-1 text-sm font-medium">{form.title}</h3>
                  <p className="mt-1 text-xs text-[#5f6368]">{form.fields.length} questions · {responseCount} responses</p>
                  <p className="mt-3 text-xs text-[#5f6368]">Created {formatDate(form.createdAt)}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-10 rounded-lg border border-[#dadce0] bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#dadce0] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="text-base font-medium">All forms</h2>
              <p className="text-sm text-[#5f6368]">Table view with status, questions, responses, and management actions.</p>
            </div>
            <button onClick={addForm} className="rounded px-4 py-2 text-sm font-medium text-[#673ab7] hover:bg-[#f4effc]">Create</button>
          </div>
          <div className="overflow-x-auto [-webkit-overflow-scrolling:touch]">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[#dadce0] text-xs uppercase tracking-wide text-[#5f6368]">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Questions</th>
                  <th className="px-5 py-3 font-medium">Responses</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {forms.map((form) => {
                  const responseCount = submissions.filter((submission) => submission.formId === form.id).length;
                  return (
                    <tr key={form.id} className="border-b border-[#f1f3f4] hover:bg-[#f8fafd]">
                      <td className="px-5 py-4 font-medium">{form.title}</td>
                      <td className="px-5 py-4"><span className="rounded-full bg-[#ede7f6] px-3 py-1 text-xs font-medium text-[#673ab7]">{form.status}</span></td>
                      <td className="px-5 py-4 text-[#5f6368]">{form.fields.length}</td>
                      <td className="px-5 py-4 text-[#5f6368]">{responseCount}</td>
                      <td className="px-5 py-4 text-[#5f6368]">{formatDate(form.createdAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button onClick={() => openForm(form.id)} className="rounded px-3 py-2 text-sm font-medium text-[#673ab7] hover:bg-[#f4effc]">Open</button>
                          <button onClick={() => deleteForm(form.id)} className="rounded px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded bg-[#323232] px-5 py-3 text-sm text-white shadow-lg">
        {toast}
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-[#f8fafd] px-3 py-2 text-center">
      <div className="text-lg font-medium text-[#202124]">{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-[#5f6368]">{label}</div>
    </div>
  );
}

function Action({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="shrink-0 rounded px-3 py-2 text-sm font-medium text-[#5f6368] hover:bg-[#f1f3f4]">{children}</button>;
}

function Builder({ fields, updateField, setFields }: { fields: FieldConfig[]; updateField: (id: string, patch: Partial<FieldConfig>) => void; setFields: (fields: FieldConfig[]) => void }) {
  function updateOption(field: FieldConfig, optionIndex: number, value: string) {
    const options = [...(field.options?.length ? field.options : ["Option 1"] )];
    options[optionIndex] = value;
    updateField(field.id, { options });
  }

  function addOption(field: FieldConfig) {
    const options = field.options?.length ? field.options : ["Option 1"];
    updateField(field.id, { options: [...options, `Option ${options.length + 1}`] });
  }

  function removeOption(field: FieldConfig, optionIndex: number) {
    const options = (field.options?.length ? field.options : ["Option 1"]).filter((_, index) => index !== optionIndex);
    updateField(field.id, { options: options.length ? options : ["Option 1"] });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {fields.map((field, index) => (
        <div key={field.id} className="rounded-lg border border-[#dadce0] bg-white shadow-sm">
            <div className="grid gap-4 border-l-4 border-[#673ab7] p-4 sm:p-5 md:grid-cols-[1fr_220px]">
            <input
              value={field.label}
              onChange={(event) => updateField(field.id, { label: event.target.value })}
              className="border-0 border-b border-[#dadce0] bg-transparent px-0 py-2 text-lg outline-none focus:border-[#673ab7]"
              placeholder={`Question ${index + 1}`}
            />
            <select value={field.type} onChange={(event) => updateField(field.id, { type: event.target.value as FieldType })} className="rounded border border-[#dadce0] bg-white px-3 py-2 text-sm outline-none focus:border-[#673ab7]">
              {(["text", "textarea", "email", "number", "select", "radio", "checkbox", "date"] as FieldType[]).map((type) => <option key={type}>{type}</option>)}
            </select>
          </div>
          <div className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
            {(field.type === "select" || field.type === "radio") ? (
              <div className="rounded-lg bg-[#f8fafd] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-[#5f6368]">Answer options</p>
                  <span className="rounded-full bg-[#ede7f6] px-3 py-1 text-xs font-medium text-[#673ab7]">{field.type === "select" ? "Dropdown" : "Multiple choice"}</span>
                </div>
                <div className="space-y-2">
                  {(field.options?.length ? field.options : ["Option 1"]).map((option, optionIndex) => (
                    <div key={`${field.id}-${optionIndex}`} className="flex items-center gap-3 rounded-lg border border-[#dadce0] bg-white px-3 py-2">
                      <span className="grid h-5 w-5 place-items-center text-[#5f6368]">
                        {field.type === "radio" ? <span className="h-4 w-4 rounded-full border-2 border-[#5f6368]" /> : <span className="text-sm">{optionIndex + 1}.</span>}
                      </span>
                      <input
                        value={option}
                        onChange={(event) => updateOption(field, optionIndex, event.target.value)}
                        className="flex-1 border-0 border-b border-transparent bg-transparent py-2 text-sm outline-none focus:border-[#673ab7]"
                        placeholder={`Option ${optionIndex + 1}`}
                      />
                      <button onClick={() => removeOption(field, optionIndex)} className="rounded-full px-2 py-1 text-lg leading-none text-[#5f6368] hover:bg-[#f1f3f4]" aria-label="Remove option">×</button>
                    </div>
                  ))}
                </div>
                <button onClick={() => addOption(field)} className="mt-3 rounded px-3 py-2 text-sm font-medium text-[#673ab7] hover:bg-[#ede7f6]">
                  Add option
                </button>
              </div>
            ) : (
              <div className="rounded-lg bg-[#f8fafd] p-4">
                <Control label={field.type === "checkbox" ? "Checkbox answer label" : "Placeholder text"} value={field.placeholder ?? ""} onChange={(value) => updateField(field.id, { placeholder: value })} />
                <div className="mt-4 rounded border border-dashed border-[#dadce0] bg-white p-3 text-sm text-[#5f6368]">
                  {field.type === "textarea" && "Long answer text preview"}
                  {field.type === "text" && "Short answer text preview"}
                  {field.type === "email" && "Email address preview"}
                  {field.type === "number" && "Number input preview"}
                  {field.type === "date" && "Date picker preview"}
                  {field.type === "checkbox" && "Single confirmation checkbox preview"}
                </div>
              </div>
            )}
            <details className="rounded-lg border border-[#dadce0] bg-white">
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-[#5f6368] hover:bg-[#f8fafd]">Validation and advanced settings</summary>
              <div className="grid gap-4 border-t border-[#dadce0] p-4 md:grid-cols-2">
                <Control label="Field key" value={field.id} onChange={(value) => updateField(field.id, { id: value.replace(/\s+/g, "_") })} />
                <Control label="Help text" value={field.helpText ?? ""} onChange={(value) => updateField(field.id, { helpText: value })} />
                <Control label="Regex pattern" value={field.pattern ?? ""} onChange={(value) => updateField(field.id, { pattern: value })} />
                <Control label="Min length" value={field.minLength?.toString() ?? ""} onChange={(value) => updateField(field.id, { minLength: value ? Number(value) : undefined })} />
                <Control label="Max length" value={field.maxLength?.toString() ?? ""} onChange={(value) => updateField(field.id, { maxLength: value ? Number(value) : undefined })} />
              </div>
            </details>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#dadce0] pt-4 sm:gap-4">
              <button onClick={() => setFields(fields.filter((item) => item.id !== field.id))} className="rounded p-2 text-sm font-medium text-[#5f6368] hover:bg-[#f1f3f4]">Delete</button>
              <button onClick={() => setFields([...fields.slice(0, index + 1), { ...field, id: `field_${crypto.randomUUID().slice(0, 8)}`, label: `${field.label} copy` }, ...fields.slice(index + 1)])} className="rounded p-2 text-sm font-medium text-[#5f6368] hover:bg-[#f1f3f4]">Duplicate</button>
              <div className="h-6 w-px bg-[#dadce0]" />
              <label className="flex items-center gap-3 text-sm font-medium text-[#202124]">
                Required
                <span className={`relative h-6 w-11 rounded-full transition ${field.required ? "bg-[#673ab7]" : "bg-[#dadce0]"}`}>
                  <input type="checkbox" checked={field.required} onChange={(event) => updateField(field.id, { required: event.target.checked })} className="peer sr-only" />
                  <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${field.required ? "left-6" : "left-1"}`} />
                </span>
              </label>
            </div>
          </div>
        </div>
      ))}
      <button onClick={() => setFields([...fields, blankField()])} className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#673ab7] bg-white py-4 font-medium text-[#673ab7] hover:bg-[#f4effc]">
        <span className="text-xl">+</span> Add question
      </button>
    </div>
  );
}

function Control({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1 text-xs font-medium uppercase tracking-wide text-[#5f6368]">
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} className="w-full border-0 border-b border-[#dadce0] bg-transparent px-0 py-2 text-sm normal-case tracking-normal text-[#202124] outline-none focus:border-[#673ab7]" />
    </label>
  );
}

function Preview({ form, response, setResponse, errors, submitPreview }: { form: DynamicForm; response: Record<string, string | boolean>; setResponse: (response: Record<string, string | boolean>) => void; errors: Record<string, string>; submitPreview: (event: FormEvent) => void }) {
  return (
    <form onSubmit={submitPreview} className="mx-auto max-w-3xl space-y-3">
      <div className="overflow-hidden rounded-lg border border-[#dadce0] bg-white shadow-sm">
        <div className="h-3 bg-[#673ab7]" />
        <div className="p-4 sm:p-6">
          <h2 className="text-2xl font-normal text-[#202124] sm:text-3xl">{form.title}</h2>
          <p className="mt-3 text-sm text-[#5f6368]">{form.description}</p>
          <p className="mt-4 border-t border-[#dadce0] pt-3 text-sm text-rose-600">* Indicates required question</p>
        </div>
      </div>
      {form.fields.map((field) => (
        <DynamicField key={field.id} field={field} value={response[field.id] ?? ""} error={errors[field.id]} onChange={(value) => setResponse({ ...response, [field.id]: value })} />
      ))}
      <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
        <button className="rounded bg-[#673ab7] px-6 py-3 text-sm font-medium text-white hover:bg-[#5e35b1]">Submit</button>
        <button type="button" onClick={() => setResponse({})} className="rounded px-4 py-2 text-sm font-medium text-[#673ab7] hover:bg-[#f4effc]">Clear form</button>
      </div>
    </form>
  );
}

function DynamicField({ field, value, error, onChange }: { field: FieldConfig; value: string | boolean; error?: string; onChange: (value: string | boolean) => void }) {
  const base = "w-full border-0 border-b border-[#dadce0] bg-transparent px-0 py-2 text-sm text-[#202124] placeholder:text-[#5f6368] outline-none focus:border-[#673ab7]";
  return (
    <label className={`block rounded-lg border bg-white p-4 shadow-sm sm:p-6 ${error ? "border-rose-300" : "border-[#dadce0]"}`}>
      <span className="mb-4 block text-base font-normal text-[#202124]">{field.label} {field.required && <b className="text-rose-500">*</b>}</span>
      {field.type === "textarea" && <textarea value={String(value)} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} className={`${base} min-h-28`} />}
      {["text", "email", "number", "date"].includes(field.type) && <input type={field.type} value={String(value)} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} className={base} />}
      {field.type === "select" && <select value={String(value)} onChange={(event) => onChange(event.target.value)} className={`${base} !text-black`}><option className="!text-black" value="">Choose</option>{field.options?.map((option) => <option className="!text-black" key={option}>{option}</option>)}</select>}
      {field.type === "radio" && <div className="space-y-3">{field.options?.map((option) => <label key={option} className="flex items-center gap-3 text-sm"><input type="radio" checked={value === option} onChange={() => onChange(option)} className="h-5 w-5 accent-[#673ab7]" />{option}</label>)}</div>}
      {field.type === "checkbox" && <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} className="h-5 w-5 accent-[#673ab7]" /> {field.placeholder || "Yes"}</label>}
      {field.helpText && <p className="mt-3 text-sm font-normal text-[#5f6368]">{field.helpText}</p>}
      {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
    </label>
  );
}

function Submissions({ form, submissions }: { form: DynamicForm; submissions: Submission[] }) {
  function escapeCsv(value: unknown) {
    const stringValue = String(value ?? "");
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const headers = ["Submission ID", "Submitted At", ...form.fields.map((field) => field.label)];
    const rows = submissions.map((submission) => [
      submission.id,
      formatDateTime(submission.createdAt),
      ...form.fields.map((field) => submission.data[field.id] ?? ""),
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${form.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-responses.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="rounded-lg border border-[#dadce0] bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-4xl font-normal text-[#202124]">{submissions.length}</p>
            <p className="text-sm text-[#5f6368]">responses</p>
          </div>
          <div className="flex flex-1 flex-col gap-3 md:items-end">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#e8eaed]">
              <div className="h-full w-full max-w-full bg-[#673ab7]" />
            </div>
            <button disabled={submissions.length === 0} onClick={exportCsv} className="rounded bg-[#673ab7] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#dadce0]">
              Export CSV
            </button>
          </div>
        </div>
      </div>
      {submissions.length === 0 && <div className="rounded-lg border border-dashed border-[#dadce0] bg-white p-10 text-center text-[#5f6368]">No responses yet. Open Preview and submit a test response.</div>}
      {submissions.map((submission) => (
        <div key={submission.id} className="rounded-lg border border-[#dadce0] bg-white p-5 shadow-sm">
          <div className="mb-4 flex justify-between border-b border-[#dadce0] pb-3 text-sm text-[#5f6368]"><span>Response {submission.id}</span><span>{formatDateTime(submission.createdAt)}</span></div>
          <div className="space-y-4">{form.fields.map((field) => <div key={field.id}><p className="text-sm font-medium text-[#202124]">{field.label}</p><p className="mt-1 text-sm text-[#5f6368]">{String(submission.data[field.id] ?? "—")}</p></div>)}</div>
        </div>
      ))}
    </div>
  );
}

function SchemaViewer({ form }: { form: DynamicForm }) {
  return <pre className="overflow-auto rounded-sm border border-slate-200 bg-slate-950 p-5 text-sm leading-7 text-emerald-100">{JSON.stringify(form, null, 2)}</pre>;
}
