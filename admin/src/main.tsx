import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  HeartHandshake,
  KeyRound,
  ListChecks,
  MessageSquareText,
  RefreshCw,
  Smartphone,
  Text,
  UserPlus,
  Users
} from "lucide-react";
import { api } from "./api";
import { Button, ToastBanner, cls } from "./components/ui";
import "./styles.css";
import type { AuditLog, Match, Profile, Toast } from "./types";
import { AuditLogsView } from "./views/AuditLogsView";
import { CreateProfileView } from "./views/CreateProfileView";
import { GenerateMatchView } from "./views/GenerateMatchView";
import { ProfilesView } from "./views/ProfilesView";
import { SendPreviewView } from "./views/SendPreviewView";
import { WhatsAppView } from "./views/WhatsAppView";
import { MessageTemplatesView } from "./views/MessageTemplatesView";

const tabs = [
  { id: "profiles", label: "Profiles", icon: Users },
  { id: "create", label: "Create Profile", icon: UserPlus },
  { id: "whatsapp", label: "WhatsApp", icon: Smartphone },
  { id: "templates", label: "Templates", icon: Text },
  { id: "generate", label: "Generate Match", icon: HeartHandshake },
  { id: "preview", label: "Send Preview", icon: MessageSquareText },
  { id: "audit", label: "Audit Logs", icon: Activity }
] as const;

type TabId = (typeof tabs)[number]["id"];

function App() {
  const [activeTab, setActiveTab] = useState<TabId>("profiles");
  const [adminKey, setAdminKey] = useState(() => localStorage.getItem("adminApiKey") ?? "");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToastState] = useState<Toast | null>(null);

  useEffect(() => {
    localStorage.setItem("adminApiKey", adminKey);
  }, [adminKey]);

  useEffect(() => {
    void refreshCoreData();
  }, []);

  function setToast(text: string, kind: "success" | "error" = "success") {
    setToastState({ text, kind });
  }

  async function run(action: () => Promise<void>, success?: string) {
    setLoading(true);
    setToastState(null);
    try {
      await action();
      if (success) setToast(success);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Action failed", "error");
    } finally {
      setLoading(false);
    }
  }

  async function refreshProfiles() {
    const profileData = await api<Profile[]>("/profiles");
    setProfiles(profileData);
    if (!selectedProfileId && profileData[0]) {
      setSelectedProfileId(profileData[0].id);
    }
  }

  async function refreshMatches() {
    setMatches(
      await api<Match[]>(
        adminKey ? "/admin/matches?limit=50" : "/matches?limit=50",
        adminKey ? { adminKey } : {}
      )
    );
  }

  async function refreshAuditLogs() {
    if (!adminKey) {
      setToast("Admin API key is required for audit logs", "error");
      return;
    }
    setAuditLogs(await api<AuditLog[]>("/admin/audit-logs?limit=50", { adminKey }));
  }

  async function refreshCoreData() {
    await run(async () => {
      await Promise.all([refreshProfiles(), refreshMatches()]);
      if (adminKey) {
        await refreshAuditLogs();
      }
    });
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Matrimony Admin</h1>
            <p className="text-sm text-slate-600">
              Focused admin workflow for profiles, matching, previews, and audit logs
            </p>
          </div>
          <div className="flex w-[560px] items-end gap-2">
            <label className="flex-1">
              <span className="label">Admin API key</span>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  className="field pl-9"
                  type="password"
                  value={adminKey}
                  onChange={(event) => setAdminKey(event.target.value)}
                  placeholder="x-admin-api-key"
                />
              </div>
            </label>
            <Button disabled={loading} onClick={() => void refreshCoreData()}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1500px] grid-cols-[230px_1fr] gap-5 px-5 py-5">
        <aside className="self-start border-r border-slate-200 pr-4">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  className={cls(
                    "flex h-10 w-full items-center gap-2 rounded px-3 text-left text-sm font-medium",
                    activeTab === tab.id
                      ? "bg-palm text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <Metric label="Profiles" value={profiles.length} />
            <Metric label="Matches" value={matches.length} />
          </div>
          <div className="mt-4 rounded border border-slate-200 bg-white p-3 text-sm text-slate-600">
            <div className="mb-2 flex items-center gap-2 font-medium text-ink">
              <ListChecks className="h-4 w-4" />
              Flow
            </div>
            Create profile, activate it, generate matches, prepare preview, approve send.
          </div>
        </aside>

        <section className="min-w-0">
          <ToastBanner toast={toast} />
          {activeTab === "profiles" ? <ProfilesView profiles={profiles} /> : null}
          {activeTab === "create" ? (
            <CreateProfileView
              loading={loading}
              setLoading={setLoading}
              setToast={setToast}
              onCreated={(profile) => {
                setProfiles((current) => [profile, ...current]);
                setSelectedProfileId(profile.id);
              }}
            />
          ) : null}
          {activeTab === "whatsapp" ? (
            <WhatsAppView
              adminKey={adminKey}
              loading={loading}
              setLoading={setLoading}
              setToast={setToast}
            />
          ) : null}
          {activeTab === "templates" ? (
            <MessageTemplatesView
              adminKey={adminKey}
              loading={loading}
              setLoading={setLoading}
              setToast={setToast}
            />
          ) : null}
          {activeTab === "generate" ? (
            <GenerateMatchView
              profiles={profiles}
              selectedProfileId={selectedProfileId}
              setSelectedProfileId={setSelectedProfileId}
              onMatchesChanged={setMatches}
              adminKey={adminKey}
              refreshProfiles={refreshProfiles}
              loading={loading}
              setLoading={setLoading}
              setToast={setToast}
            />
          ) : null}
          {activeTab === "preview" ? (
            <SendPreviewView
              matches={matches}
              setMatches={setMatches}
              adminKey={adminKey}
              loading={loading}
              setLoading={setLoading}
              setToast={setToast}
            />
          ) : null}
          {activeTab === "audit" ? (
            <AuditLogsView
              logs={auditLogs}
              loading={loading}
              onRefresh={() => void run(refreshAuditLogs, "Audit logs refreshed")}
            />
          ) : null}
        </section>
      </main>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-slate-200 bg-white p-3">
      <div className="text-lg font-semibold text-ink">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
