import { RefreshCw, Save, Text } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { Button, InputField, SelectField } from "../components/ui";
import type { MessageTemplate } from "../types";

export function MessageTemplatesView(props: {
  adminKey: string;
  loading: boolean;
  setLoading: (value: boolean) => void;
  setToast: (text: string, kind?: "success" | "error") => void;
}) {
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [selectedKey, setSelectedKey] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [draftBody, setDraftBody] = useState("");

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.key === selectedKey) ?? templates[0],
    [templates, selectedKey]
  );

  useEffect(() => {
    if (selectedTemplate) {
      setSelectedKey(selectedTemplate.key);
      setDraftTitle(selectedTemplate.title);
      setDraftDescription(selectedTemplate.description ?? "");
      setDraftBody(selectedTemplate.body);
    }
  }, [selectedTemplate?.id]);

  async function loadTemplates() {
    if (!props.adminKey) {
      props.setToast("Admin API key is required for message templates", "error");
      return;
    }

    props.setLoading(true);
    try {
      const next = await api<MessageTemplate[]>("/admin/message-templates", {
        adminKey: props.adminKey
      });
      setTemplates(next);
      if (!selectedKey && next[0]) {
        setSelectedKey(next[0].key);
      }
    } catch (error) {
      props.setToast(
        error instanceof Error ? error.message : "Failed to load message templates",
        "error"
      );
    } finally {
      props.setLoading(false);
    }
  }

  async function saveTemplate() {
    if (!props.adminKey || !selectedTemplate) {
      props.setToast("Template cannot be saved right now", "error");
      return;
    }

    props.setLoading(true);
    try {
      const updated = await api<MessageTemplate>(
        `/admin/message-templates/${selectedTemplate.key}`,
        {
          method: "PUT",
          adminKey: props.adminKey,
          body: JSON.stringify({
            title: draftTitle,
            description: draftDescription,
            body: draftBody
          })
        }
      );
      setTemplates((current) =>
        current.map((template) => (template.id === updated.id ? updated : template))
      );
      props.setToast("Template updated");
    } catch (error) {
      props.setToast(
        error instanceof Error ? error.message : "Failed to save template",
        "error"
      );
    } finally {
      props.setLoading(false);
    }
  }

  useEffect(() => {
    if (props.adminKey) {
      void loadTemplates();
    }
  }, [props.adminKey]);

  return (
    <div className="grid grid-cols-[320px_minmax(0,1fr)] gap-5">
      <section className="panel rounded border border-slate-200 p-4">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Text className="h-5 w-5 text-palm" />
            <div>
              <h2 className="font-semibold">Message Templates</h2>
              <p className="text-sm text-slate-500">Manage WhatsApp message copy from admin.</p>
            </div>
          </div>
          <Button disabled={props.loading} onClick={() => void loadTemplates()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>

        <SelectField
          label="Template"
          value={selectedTemplate?.key ?? ""}
          onChange={setSelectedKey}
          options={templates.map((template) => ({
            value: template.key,
            label: template.title
          }))}
        />

        {selectedTemplate ? (
          <div className="mt-4 rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
            <div className="font-medium text-ink">{selectedTemplate.key}</div>
            <div className="mt-1">{selectedTemplate.description ?? "No description"}</div>
          </div>
        ) : null}
      </section>

      <section className="panel rounded border border-slate-200 p-4">
        {selectedTemplate ? (
          <>
            <div className="grid grid-cols-1 gap-3">
              <InputField label="Title" value={draftTitle} onChange={setDraftTitle} />
              <label>
                <span className="label">Description</span>
                <textarea
                  className="field-area"
                  value={draftDescription}
                  onChange={(event) => setDraftDescription(event.target.value)}
                />
              </label>
              <label>
                <span className="label">Message body</span>
                <textarea
                  className="min-h-[420px] w-full resize-y rounded border border-slate-300 bg-white p-3 font-mono text-sm leading-6 text-ink outline-none transition focus:border-palm focus:ring-2 focus:ring-palm/15"
                  value={draftBody}
                  onChange={(event) => setDraftBody(event.target.value)}
                />
              </label>
            </div>

            <div className="mt-4 flex justify-between gap-3">
              <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                Use placeholders exactly as documented in the template description.
              </div>
              <Button variant="primary" disabled={props.loading} onClick={() => void saveTemplate()}>
                <Save className="h-4 w-4" /> Save template
              </Button>
            </div>
          </>
        ) : (
          <div className="text-sm text-slate-500">No templates available.</div>
        )}
      </section>
    </div>
  );
}
