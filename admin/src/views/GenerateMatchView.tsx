import { HeartHandshake, RefreshCw, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { Button, Info, SelectField, StatusBadge } from "../components/ui";
import type { Match, Profile } from "../types";

export function GenerateMatchView(props: {
  profiles: Profile[];
  selectedProfileId: string;
  setSelectedProfileId: (value: string) => void;
  onMatchesChanged: (matches: Match[]) => void;
  adminKey: string;
  refreshProfiles: () => Promise<void>;
  setToast: (text: string, kind?: "success" | "error") => void;
  loading: boolean;
  setLoading: (value: boolean) => void;
}) {
  const selectedProfile = props.profiles.find((profile) => profile.id === props.selectedProfileId);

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

  return (
    <section className="panel rounded border border-slate-200 p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Generate Matches</h2>
          <p className="text-sm text-slate-500">Select an active profile and generate two-sided matches through POST /matches/generate.</p>
        </div>
        <Button disabled={props.loading} onClick={() => void props.refreshProfiles()}>
          <RefreshCw className="h-4 w-4" /> Refresh profiles
        </Button>
      </div>

      <div className="grid grid-cols-[minmax(320px,520px)_1fr] gap-5">
        <div className="space-y-4">
          <SelectField
            label="Profile"
            value={props.selectedProfileId}
            onChange={props.setSelectedProfileId}
            options={props.profiles.map((profile) => ({
              value: profile.id,
              label: `${profile.fullName} (${profile.profileCode})`
            }))}
          />
          {selectedProfile ? (
            <div className="rounded border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{selectedProfile.fullName}</div>
                  <div className="text-sm text-slate-500">
                    {selectedProfile.profileCode} · {selectedProfile.gender} · {selectedProfile.city}
                  </div>
                </div>
                <StatusBadge value={selectedProfile.onboardingStatus} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Info label="Payment" value={selectedProfile.paymentStatus} />
                <Info label="Biodata" value={selectedProfile.biodataStatus} />
              </div>
            </div>
          ) : null}
          <div className="flex gap-2">
            <Button
              disabled={!selectedProfile || props.loading}
              onClick={() => void run(async () => {
                if (!selectedProfile) return;
                await api(`/profiles/${selectedProfile.id}/payment`, {
                  method: "PATCH",
                  body: JSON.stringify({ paymentStatus: "PAID", paymentAmount: 500 })
                });
                await props.refreshProfiles();
              }, "Payment marked paid")}
            >
              <ShieldCheck className="h-4 w-4" /> Mark paid
            </Button>
            <Button
              disabled={!selectedProfile || props.loading}
              onClick={() => void run(async () => {
                if (!selectedProfile) return;
                await api(`/profiles/${selectedProfile.id}/biodata`, {
                  method: "PATCH",
                  body: JSON.stringify({ biodataStatus: "APPROVED" })
                });
                await props.refreshProfiles();
              }, "Biodata approved")}
            >
              Approve biodata
            </Button>
            <Button
              variant="primary"
              disabled={!selectedProfile || props.loading}
              onClick={() => void run(async () => {
                if (!selectedProfile) return;
                await api(`/profiles/${selectedProfile.id}/activate`, { method: "PATCH" });
                await props.refreshProfiles();
              }, "Profile activated")}
            >
              Activate
            </Button>
          </div>
          <Button
            variant="primary"
            disabled={!selectedProfile || props.loading}
            onClick={() => void run(async () => {
              if (!selectedProfile) return;
              await api(`/matches/generate`, {
                method: "POST",
                body: JSON.stringify({ profileId: selectedProfile.id })
              });
              props.onMatchesChanged(
                await api<Match[]>(
                  props.adminKey ? "/admin/matches?limit=50" : "/matches?limit=50",
                  props.adminKey ? { adminKey: props.adminKey } : {}
                )
              );
            }, "Match generation complete")}
          >
            <HeartHandshake className="h-4 w-4" /> Generate matches
          </Button>
        </div>

        <div className="rounded border border-slate-200 bg-white p-4">
          <h3 className="font-medium">Activation Rules</h3>
          <div className="mt-3 space-y-2 text-sm text-slate-600">
            <p>Profile must have payment status `PAID` or `WAIVED`.</p>
            <p>Biodata must be `APPROVED`.</p>
            <p>Preferences and guardian phone must exist.</p>
            <p>Generated matches always store groom as profile A and bride as profile B.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
