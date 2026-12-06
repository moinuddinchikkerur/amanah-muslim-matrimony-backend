import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { Toast } from "../types";

export function cls(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function Button(props: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "default" | "primary" | "danger";
  type?: "button" | "submit";
}) {
  return (
    <button
      type={props.type ?? "button"}
      className={cls(
        "btn",
        props.variant === "primary" && "btn-primary",
        props.variant === "danger" && "btn-danger"
      )}
      onClick={props.onClick}
      disabled={props.disabled}
    >
      {props.children}
    </button>
  );
}

export function InputField(props: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label>
      <span className="label">{props.label}</span>
      <input
        className="field"
        type={props.type ?? "text"}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

export function SelectField(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | { label: string; value: string }>;
}) {
  return (
    <label>
      <span className="label">{props.label}</span>
      <select
        className="field"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      >
        {props.options.map((option) => (
          <option
            key={typeof option === "string" ? option : option.value}
            value={typeof option === "string" ? option : option.value}
          >
            {typeof option === "string" ? option : option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const tone =
    value.includes("APPROVED") || value === "ACTIVE" || value === "PAID"
      ? "border-palm/20 bg-palm/10 text-palm"
      : value.includes("REJECT") || value === "BLOCKED" || value === "CLOSED"
        ? "border-rosewood/20 bg-rosewood/10 text-rosewood"
        : "border-saffron/20 bg-saffron/10 text-saffron";

  return (
    <span className={cls("inline-flex h-6 items-center rounded border px-2 text-xs font-medium", tone)}>
      {value}
    </span>
  );
}

export function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-0.5 truncate text-sm font-medium text-ink">{value}</div>
    </div>
  );
}

export function ToastBanner({ toast }: { toast: Toast | null }) {
  if (!toast) return null;
  return (
    <div
      className={cls(
        "mb-4 rounded border px-3 py-2 text-sm",
        toast.kind === "success"
          ? "border-palm/20 bg-palm/10 text-palm"
          : "border-rosewood/20 bg-rosewood/10 text-rosewood"
      )}
    >
      {toast.text}
    </div>
  );
}

export function Modal(props: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4">
      <div className="w-full max-w-2xl rounded border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold">{props.title}</h2>
          <button className="rounded p-1 hover:bg-slate-100" onClick={props.onClose}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4">{props.children}</div>
        {props.footer ? (
          <div className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3">
            {props.footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
