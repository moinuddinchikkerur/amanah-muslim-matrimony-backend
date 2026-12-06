import { Copy, Eye, MessageSquareText, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "../api";
import { Button, Info, InputField, Modal, SelectField, StatusBadge } from "../components/ui";
import type { AdminMatchProfile, Match } from "../types";

type PreviewModalState = {
  matchId: string;
  recipient: "A" | "B";
  recipientName: string;
  phone: string;
  message: string;
} | null;

export function SendPreviewView(props: {
  matches: Match[];
  setMatches: (matches: Match[]) => void;
  adminKey: string;
  setToast: (text: string, kind?: "success" | "error") => void;
  loading: boolean;
  setLoading: (value: boolean) => void;
}) {
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [mockPhone, setMockPhone] = useState("9066633895");
  const [mockMessage, setMockMessage] = useState("1");
  const [previewModal, setPreviewModal] = useState<PreviewModalState>(null);

  const visibleMatches = useMemo(
    () => props.matches.filter((match) => !statusFilter || match.status === statusFilter),
    [props.matches, statusFilter]
  );
  const selectedMatch =
    props.matches.find((match) => match.matchId === selectedMatchId) ?? visibleMatches[0];

  async function run(action: () => Promise<void>, success: string) {
    props.setLoading(true);
    try {
      await action();
      props.setToast(success);
    } catch (error) {
      props.setToast(error instanceof Error ? error.message : "Action failed", "error");
    } finally {
      props.setLoading(false);
    }
  }

  async function refreshMatches() {
    props.setMatches(
      await api<Match[]>(
        props.adminKey ? "/admin/matches?limit=50" : "/matches?limit=50",
        props.adminKey ? { adminKey: props.adminKey } : {}
      )
    );
  }

  function getRecipientInfo(match: Match, recipient: "A" | "B") {
    const profile = recipient === "A" ? match.profileA : match.profileB;
    return {
      name: profile?.fullName ?? profile?.profileCode ?? `Profile ${recipient}`,
      phone: profile?.candidatePhone ?? profile?.guardianPhone ?? "Phone unavailable"
    };
  }

  async function preparePreview(recipient: "A" | "B") {
    if (!selectedMatch) return;
    await run(async () => {
      const result = await api<{ message: string }>(
        `/matches/${selectedMatch.matchId}/send-preview`,
        {
          method: "POST",
          body: JSON.stringify({ recipient })
        }
      );
      const recipientInfo = getRecipientInfo(selectedMatch, recipient);
      setPreviewModal({
        matchId: selectedMatch.matchId,
        recipient,
        recipientName: recipientInfo.name,
        phone: recipientInfo.phone,
        message: result.message
      });
      await refreshMatches();
    }, "Preview ready for admin approval");
  }

  async function approveAndSendPreview() {
    if (!previewModal) return;
    await run(async () => {
      await api(`/admin/matches/${previewModal.matchId}/approve-send-preview`, {
        method: "POST",
        adminKey: props.adminKey,
        body: JSON.stringify({ recipient: previewModal.recipient })
      });
      setPreviewModal(null);
      await refreshMatches();
    }, "Preview approved and mock-sent");
  }

  return (
    <div className="grid grid-cols-[minmax(360px,460px)_1fr] gap-5">
      <section className="panel rounded border border-slate-200">
        <div className="flex items-end gap-3 border-b border-slate-200 px-4 py-3">
          <SelectField
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={["", "CREATED", "PREVIEW_SENT_TO_A", "A_INTERESTED", "PREVIEW_SENT_TO_B", "B_INTERESTED", "MUTUAL_INTEREST", "ADMIN_APPROVED", "CONTACT_SHARED", "CLOSED"]}
          />
          <Button disabled={props.loading} onClick={() => void run(refreshMatches, "Matches refreshed")}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
        <div className="max-h-[760px] overflow-auto">
          {visibleMatches.map((match) => (
            <button
              key={match.matchId}
              className={`w-full border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50 ${selectedMatch?.matchId === match.matchId ? "bg-mist" : ""}`}
              onClick={() => setSelectedMatchId(match.matchId)}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">
                  {match.profileA?.fullName ?? match.profileA?.profileCode ?? "Profile A"} ↔{" "}
                  {match.profileB?.fullName ?? match.profileB?.profileCode ?? "Profile B"}
                </span>
                <span className="text-sm font-semibold text-palm">
                  {match.score} · {match.level}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {match.profileA?.profileCode} · {match.profileA?.city} ↔ {match.profileB?.profileCode} · {match.profileB?.city}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <StatusBadge value={match.status} />
                <StatusBadge value={match.adminStatus} />
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        {selectedMatch ? (
          <div className="panel rounded border border-slate-200 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">Send Preview</h2>
                <p className="text-sm text-slate-500">
                  {selectedMatch.matchId} · {selectedMatch.score} · {selectedMatch.level}
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button disabled={props.loading} onClick={() => void preparePreview("A")}>
                  <Eye className="h-4 w-4" /> Preview A
                </Button>
                <Button disabled={props.loading} onClick={() => void preparePreview("B")}>
                  <Eye className="h-4 w-4" /> Preview B
                </Button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <MatchProfile title="Profile A" profile={selectedMatch.profileA} response={selectedMatch.profileAResponse} />
              <MatchProfile title="Profile B" profile={selectedMatch.profileB} response={selectedMatch.profileBResponse} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4">
              <Info label="Preview A will send to" value={`${getRecipientInfo(selectedMatch, "A").name} · ${getRecipientInfo(selectedMatch, "A").phone}`} />
              <Info label="Preview B will send to" value={`${getRecipientInfo(selectedMatch, "B").name} · ${getRecipientInfo(selectedMatch, "B").phone}`} />
            </div>

            <div className="mt-4 grid grid-cols-[1fr_150px_150px] items-end gap-3 border-t border-slate-200 pt-4">
              <InputField label="Mock reply phone" value={mockPhone} onChange={setMockPhone} />
              <SelectField label="Reply" value={mockMessage} onChange={setMockMessage} options={["1", "2", "3"]} />
              <Button disabled={props.loading} onClick={() => void run(async () => {
                await api(`/webhooks/whatsapp/mock-reply`, {
                  method: "POST",
                  body: JSON.stringify({
                    phone: mockPhone,
                    matchId: selectedMatch.matchId,
                    message: mockMessage
                  })
                });
                await refreshMatches();
              }, "Reply recorded")}>
                <MessageSquareText className="h-4 w-4" /> Record
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
              <Button disabled={props.loading} onClick={() => void run(async () => {
                await api(`/matches/${selectedMatch.matchId}/mark-mutual-interest`, {
                  method: "POST",
                  adminKey: props.adminKey
                });
                await refreshMatches();
              }, "Mutual interest marked")}>
                Mark mutual
              </Button>
              <Button variant="primary" disabled={props.loading} onClick={() => void run(async () => {
                await api(`/admin/matches/${selectedMatch.matchId}/approve`, {
                  method: "POST",
                  adminKey: props.adminKey,
                  body: JSON.stringify({ adminNotes: "Approved from admin dashboard" })
                });
                await refreshMatches();
              }, "Match approved")}>
                <ShieldCheck className="h-4 w-4" /> Approve match
              </Button>
              <Button disabled={props.loading} onClick={() => void run(async () => {
                await api(`/admin/matches/${selectedMatch.matchId}/share-contact`, {
                  method: "POST",
                  adminKey: props.adminKey
                });
                await refreshMatches();
              }, "Contact shared")}>
                <Copy className="h-4 w-4" /> Share contact
              </Button>
            </div>
          </div>
        ) : null}
      </section>

      {previewModal ? (
        <Modal
          title={`Approve preview to ${previewModal.recipientName}`}
          onClose={() => setPreviewModal(null)}
          footer={
            <>
              <Button onClick={() => setPreviewModal(null)}>Cancel</Button>
              <Button variant="primary" disabled={props.loading || !props.adminKey} onClick={() => void approveAndSendPreview()}>
                <Send className="h-4 w-4" /> Approve and send
              </Button>
            </>
          }
        >
          <div className="mb-3 rounded border border-saffron/20 bg-saffron/10 px-3 py-2 text-sm text-ink">
            This message will be sent to <strong>{previewModal.phone}</strong>.
          </div>
          <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded border border-slate-200 bg-slate-50 p-3 text-sm leading-6">
            {previewModal.message}
          </pre>
        </Modal>
      ) : null}
    </div>
  );
}

function MatchProfile(props: {
  title: string;
  profile?: AdminMatchProfile;
  response?: string | null;
}) {
  if (!props.profile) return null;
  return (
    <div className="rounded border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">{props.profile.fullName ?? props.title}</h3>
        <StatusBadge value={props.response ?? "NO_RESPONSE"} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Info label="Code" value={props.profile.profileCode} />
        <Info label="Age" value={String(props.profile.age)} />
        <Info label="City" value={props.profile.city} />
        <Info label="Profession" value={props.profile.profession} />
        <Info label="Guardian" value={props.profile.guardianPhone ?? "Unavailable"} />
        <Info label="Candidate" value={props.profile.candidatePhone ?? "Fallback to guardian"} />
      </div>
      <p className="mt-3 text-sm text-slate-600">{props.profile.familySummary}</p>
    </div>
  );
}
