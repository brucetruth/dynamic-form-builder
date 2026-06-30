"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type FieldType = "text" | "textarea" | "email" | "number" | "select" | "radio" | "checkbox" | "date";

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
  title: string;
  description: string;
  status: "Draft" | "Published";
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

function validateField(field: FieldConfig, value: string | boolean) {
  if (field.required) {
    if (field.type === "checkbox" && value !== true) return "This confirmation is required.";
    if (field.type !== "checkbox" && !String(value ?? "").trim()) return "This field is required.";
  }

  const stringValue = String(value ?? "").trim();
  if (!stringValue) return "";
  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(stringValue)) return "Enter a valid email address.";
  if (field.minLength && stringValue.length < field.minLength) return `Minimum ${field.minLength} characters required.`;
  if (field.maxLength && stringValue.length > field.maxLength) return `Maximum ${field.maxLength} characters allowed.`;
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

export default function RespondentFormPage() {
  const params = useParams<{ id: string }>();
  const formId = params.id;
  const [forms, setForms] = useState<DynamicForm[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [response, setResponse] = useState<Record<string, string | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function loadStore() {
      const localForms = loadJson<DynamicForm[]>(STORAGE_FORMS, []);
      const localSubmissions = loadJson<Submission[]>(STORAGE_SUBMISSIONS, []);

      try {
        const result = await fetch("/api/store", { cache: "no-store" });
        const store = (await result.json()) as { forms?: DynamicForm[]; submissions?: Submission[] };
        setForms(store.forms?.length ? store.forms : localForms);
        setSubmissions(store.submissions ?? localSubmissions);
      } catch {
        setForms(localForms);
        setSubmissions(localSubmissions);
      } finally {
        setLoading(false);
      }
    }

    loadStore();
  }, []);

  const form = useMemo(() => forms.find((item) => item.id === formId), [forms, formId]);

  async function submitForm(event: FormEvent) {
    event.preventDefault();
    if (!form) return;

    const nextErrors = Object.fromEntries(
      form.fields.map((field) => [field.id, validateField(field, response[field.id] ?? "")]).filter(([, error]) => error),
    ) as Record<string, string>;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const nextSubmissions = [
      {
        id: `sub_${crypto.randomUUID().slice(0, 8)}`,
        formId: form.id,
        data: response,
        createdAt: new Date().toISOString(),
      },
      ...submissions,
    ];

    setSubmissions(nextSubmissions);
    saveJson(STORAGE_SUBMISSIONS, nextSubmissions);
    await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ forms, submissions: nextSubmissions }),
    }).catch(() => undefined);
    setSubmitted(true);
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-[#f0ebf8] px-4 text-[#5f6368]">Loading form...</main>;
  }

  if (!form) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f0ebf8] px-4">
        <div className="max-w-lg rounded-lg border border-[#dadce0] bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-normal text-[#202124]">Form not found</h1>
          <p className="mt-3 text-sm text-[#5f6368]">The responder link is invalid or this form has been deleted.</p>
        </div>
      </main>
    );
  }

  if (form.status !== "Published") {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f0ebf8] px-4">
        <div className="max-w-lg rounded-lg border border-[#dadce0] bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-normal text-[#202124]">This form is not accepting responses</h1>
          <p className="mt-3 text-sm text-[#5f6368]">The form owner needs to publish it before respondents can submit answers.</p>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="min-h-screen bg-[#f0ebf8] px-4 py-8">
        <div className="mx-auto max-w-3xl overflow-hidden rounded-lg border border-[#dadce0] bg-white shadow-sm">
          <div className="h-3 bg-[#673ab7]" />
          <div className="p-6">
            <h1 className="text-3xl font-normal text-[#202124]">Response submitted</h1>
            <p className="mt-3 text-sm text-[#5f6368]">Thank you. Your response has been recorded.</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f0ebf8] px-3 py-6 sm:px-4 sm:py-8">
      <form onSubmit={submitForm} className="mx-auto max-w-3xl space-y-3">
        <div className="overflow-hidden rounded-lg border border-[#dadce0] bg-white shadow-sm">
          <div className="h-3 bg-[#673ab7]" />
          <div className="p-4 sm:p-6">
            <h1 className="text-2xl font-normal text-[#202124] sm:text-3xl">{form.title}</h1>
            <p className="mt-3 text-sm text-[#5f6368]">{form.description}</p>
            <p className="mt-4 border-t border-[#dadce0] pt-3 text-sm text-rose-600">* Indicates required question</p>
          </div>
        </div>

        {form.fields.map((field) => (
          <RespondentField
            key={field.id}
            field={field}
            value={response[field.id] ?? ""}
            error={errors[field.id]}
            onChange={(value) => setResponse({ ...response, [field.id]: value })}
          />
        ))}

        <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
          <button className="rounded bg-[#673ab7] px-6 py-3 text-sm font-medium text-white hover:bg-[#5e35b1]">Submit</button>
          <button type="button" onClick={() => setResponse({})} className="rounded px-4 py-2 text-sm font-medium text-[#673ab7] hover:bg-[#f4effc]">Clear form</button>
        </div>
      </form>
    </main>
  );
}

function RespondentField({ field, value, error, onChange }: { field: FieldConfig; value: string | boolean; error?: string; onChange: (value: string | boolean) => void }) {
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
