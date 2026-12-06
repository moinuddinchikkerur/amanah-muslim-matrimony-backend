import { PauseCircle, PlayCircle, QrCode, RefreshCw, Send, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { Button, InputField, StatusBadge } from "../components/ui";
import type { WhatsAppStatus } from "../types";

export function WhatsAppView(props: {
  adminKey: string;
  loading: boolean;
  setLoading: (value: boolean) => void;
  setToast: (text: string, kind?: "success" | "error") => void;
}) {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [testPhone, setTestPhone] = useState("");

  async function loadStatus() {
    if (!props.adminKey) {
      props.setToast("Admin API key is required for WhatsApp actions", "error");
      return;
    }

    props.setLoading(true);
    try {
      const next = await api<WhatsAppStatus>("/whatsapp/qr-data", {
        adminKey: props.adminKey
      });
      setStatus(next);
    } catch (error) {
      props.setToast(
        error instanceof Error ? error.message : "Failed to load WhatsApp status",
        "error"
      );
    } finally {
      props.setLoading(false);
    }
  }

  async function connect() {
    if (!props.adminKey) {
      props.setToast("Admin API key is required for WhatsApp actions", "error");
      return;
    }

    props.setLoading(true);
    try {
      const next = await api<WhatsAppStatus>("/whatsapp/connect", {
        method: "POST",
        adminKey: props.adminKey
      });
      setStatus(next);
      props.setToast(
        next.connected
          ? "WhatsApp connected"
          : "WhatsApp service started. Scan the QR to finish linking."
      );
      if (!next.connected) {
        const refreshed = await api<WhatsAppStatus>("/whatsapp/qr-data", {
          adminKey: props.adminKey
        });
        setStatus(refreshed);
      }
    } catch (error) {
      props.setToast(
        error instanceof Error ? error.message : "Failed to connect WhatsApp",
        "error"
      );
    } finally {
      props.setLoading(false);
    }
  }

  async function sendTestMessage() {
    if (!props.adminKey) {
      props.setToast("Admin API key is required for WhatsApp actions", "error");
      return;
    }
    if (!testPhone.trim()) {
      props.setToast("Enter a WhatsApp number first", "error");
      return;
    }

    props.setLoading(true);
    try {
      await api("/whatsapp/test", {
        method: "POST",
        adminKey: props.adminKey,
        body: JSON.stringify({ to: testPhone.trim() })
      });
      props.setToast("Test message requested");
    } catch (error) {
      props.setToast(
        error instanceof Error ? error.message : "Failed to send test message",
        "error"
      );
    } finally {
      props.setLoading(false);
    }
  }

  async function setResponderState(mode: "pause" | "resume") {
    if (!props.adminKey) {
      props.setToast("Admin API key is required for WhatsApp actions", "error");
      return;
    }

    props.setLoading(true);
    try {
      const next = await api<WhatsAppStatus>(`/whatsapp/${mode}`, {
        method: "POST",
        adminKey: props.adminKey
      });
      setStatus(next);
      props.setToast(mode === "pause" ? "Responder paused" : "Responder resumed");
    } catch (error) {
      props.setToast(
        error instanceof Error ? error.message : `Failed to ${mode} responder`,
        "error"
      );
    } finally {
      props.setLoading(false);
    }
  }

  useEffect(() => {
    if (props.adminKey) {
      void loadStatus();
    }
  }, [props.adminKey]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-5">
      <section className="panel rounded border border-slate-200 p-4">
        <div className="mb-4 flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-palm" />
          <div>
            <h2 className="font-semibold">WhatsApp Connection</h2>
            <p className="text-sm text-slate-500">
              Connect the admin WhatsApp account, view pairing QR, and test delivery.
            </p>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-3">
          <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="text-xs text-slate-500">Delivery mode</div>
            <div className="mt-1">
              <StatusBadge value={status?.deliveryMode ?? "UNKNOWN"} />
            </div>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="text-xs text-slate-500">Connection</div>
            <div className="mt-1">
              <StatusBadge value={status?.connected ? "CONNECTED" : "NOT_CONNECTED"} />
            </div>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="text-xs text-slate-500">Responder</div>
            <div className="mt-1">
              <StatusBadge value={status?.responderEnabled ? "ENABLED" : "PAUSED"} />
            </div>
          </div>
        </div>

        <div className="mb-4 flex gap-2">
          <Button variant="primary" disabled={props.loading} onClick={() => void connect()}>
            <Smartphone className="h-4 w-4" /> Connect / Start
          </Button>
          <Button disabled={props.loading} onClick={() => void loadStatus()}>
            <RefreshCw className="h-4 w-4" /> Refresh status
          </Button>
          {status?.responderEnabled ? (
            <Button disabled={props.loading} onClick={() => void setResponderState("pause")}>
              <PauseCircle className="h-4 w-4" /> Pause responder
            </Button>
          ) : (
            <Button disabled={props.loading} onClick={() => void setResponderState("resume")}>
              <PlayCircle className="h-4 w-4" /> Resume responder
            </Button>
          )}
        </div>

        <div className="rounded border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center gap-2 font-medium text-ink">
            <QrCode className="h-4 w-4" />
            Pairing QR
          </div>
          {status?.connected ? (
            <div className="text-sm text-slate-600">
              WhatsApp is already connected{status.userJid ? ` as ${status.userJid}` : ""}.
            </div>
          ) : status?.qrDataUrl ? (
            <div>
              <p className="mb-3 text-sm text-slate-600">
                Open WhatsApp on the admin phone, go to Linked devices, and scan this QR.
              </p>
              <img
                src={status.qrDataUrl}
                alt="WhatsApp pairing QR"
                className="mx-auto w-full max-w-[320px] rounded border border-slate-200 bg-white p-3"
              />
            </div>
          ) : (
            <div className="text-sm text-slate-600">
              No QR available yet. Click <span className="font-medium">Connect / Start</span> and refresh after a few seconds.
            </div>
          )}
        </div>
      </section>

      <section className="panel rounded border border-slate-200 p-4">
        <div className="mb-3">
          <h2 className="font-semibold">Delivery Check</h2>
          <p className="text-sm text-slate-500">
            Send a direct test message before trying biodata sharing.
          </p>
        </div>
        <div className="space-y-3">
          <InputField
            label="WhatsApp number"
            value={testPhone}
            onChange={setTestPhone}
          />
          <Button variant="primary" disabled={props.loading} onClick={() => void sendTestMessage()}>
            <Send className="h-4 w-4" /> Send test message
          </Button>
        </div>

        <div className="mt-5 rounded border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
          Real delivery only works when `deliveryMode` is `baileys` and the QR has been scanned successfully. Pause the responder during testing to stop automatic replies without unlinking WhatsApp.
        </div>
      </section>
    </div>
  );
}
