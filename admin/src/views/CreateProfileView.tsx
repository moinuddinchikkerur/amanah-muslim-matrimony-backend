import { UserPlus } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { initialProfileForm, sampleProfileJson, type ProfileForm } from "../constants";
import { Button, InputField, Modal, SelectField } from "../components/ui";
import { buildProfilePayload, joinList, profileFormFromJson, splitCsv } from "../profile-form";
import type { Preference, Profile } from "../types";

export function CreateProfileView(props: {
  onCreated: (profile: Profile) => void;
  setToast: (text: string, kind?: "success" | "error") => void;
  loading: boolean;
  setLoading: (value: boolean) => void;
}) {
  const [profileForm, setProfileForm] = useState<ProfileForm>(initialProfileForm);
  const [profileJson, setProfileJson] = useState(sampleProfileJson);
  const [pendingBody, setPendingBody] = useState<unknown | null>(null);
  const [pendingSuccess, setPendingSuccess] = useState("");
  const [shareGeneratedBiodata, setShareGeneratedBiodata] = useState(true);

  const setField = (key: keyof ProfileForm, value: string | number) => {
    setProfileForm((current) => ({ ...current, [key]: value }));
  };

  const updatePreference = (key: keyof Preference, value: string | number | string[]) => {
    setProfileForm((current) => ({
      ...current,
      preference: { ...current.preference, [key]: value }
    }));
  };

  async function runCreate(body: unknown, success: string) {
    props.setLoading(true);
    try {
      const profile = await api<Profile>("/profiles", {
        method: "POST",
        body: JSON.stringify(body)
      });
      props.onCreated(profile);
      props.setToast(success);
    } catch (error) {
      props.setToast(error instanceof Error ? error.message : "Create profile failed", "error");
    } finally {
      props.setLoading(false);
    }
  }

  function openCreateConfirm(body: unknown, success: string) {
    setPendingBody(body);
    setPendingSuccess(success);
  }

  async function confirmCreate() {
    if (!pendingBody) {
      return;
    }

    const body =
      typeof pendingBody === "object" && pendingBody !== null
        ? { ...pendingBody, shareGeneratedBiodata }
        : pendingBody;

    setPendingBody(null);
    await runCreate(body, pendingSuccess);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_440px] gap-5">
      <section className="panel rounded border border-slate-200 p-4">
        <div className="mb-4 flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-palm" />
          <div>
            <h2 className="font-semibold">Create Profile Form</h2>
            <p className="text-sm text-slate-500">Creates a real profile and optional preference through POST /profiles.</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3">
          <SelectField label="Gender" value={profileForm.gender} onChange={(value) => setField("gender", value)} options={["GROOM", "BRIDE"]} />
          <InputField label="Full name" value={profileForm.fullName} onChange={(value) => setField("fullName", value)} />
          <InputField label="Age" type="number" value={profileForm.age} onChange={(value) => setField("age", Number(value))} />
          <InputField label="Height" value={profileForm.height} onChange={(value) => setField("height", value)} />
          <InputField label="City" value={profileForm.city} onChange={(value) => setField("city", value)} />
          <InputField label="Native place" value={profileForm.nativePlace} onChange={(value) => setField("nativePlace", value)} />
          <InputField label="Education" value={profileForm.education} onChange={(value) => setField("education", value)} />
          <InputField label="Profession" value={profileForm.profession} onChange={(value) => setField("profession", value)} />
          <InputField label="Income range" value={profileForm.incomeRange} onChange={(value) => setField("incomeRange", value)} />
          <InputField label="Marital status" value={profileForm.maritalStatus} onChange={(value) => setField("maritalStatus", value)} />
          <InputField label="Community" value={profileForm.community} onChange={(value) => setField("community", value)} />
          <InputField label="Religious practice" value={profileForm.religiousPractice} onChange={(value) => setField("religiousPractice", value)} />
          <InputField label="Guardian phone" value={profileForm.guardianPhone} onChange={(value) => setField("guardianPhone", value)} />
          <InputField label="Candidate phone" value={profileForm.candidatePhone} onChange={(value) => setField("candidatePhone", value)} />
          <label className="col-span-2">
            <span className="label">Family summary</span>
            <textarea className="field-area" value={profileForm.familySummary} onChange={(event) => setField("familySummary", event.target.value)} />
          </label>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-3 border-t border-slate-200 pt-4">
          <InputField label="Age min" type="number" value={profileForm.preference.preferredAgeMin} onChange={(value) => updatePreference("preferredAgeMin", Number(value))} />
          <InputField label="Age max" type="number" value={profileForm.preference.preferredAgeMax} onChange={(value) => updatePreference("preferredAgeMax", Number(value))} />
          <InputField label="Cities" value={joinList(profileForm.preference.preferredCities)} onChange={(value) => updatePreference("preferredCities", splitCsv(value))} />
          <InputField label="Education" value={joinList(profileForm.preference.preferredEducation)} onChange={(value) => updatePreference("preferredEducation", splitCsv(value))} />
          <InputField label="Professions" value={joinList(profileForm.preference.preferredProfessions)} onChange={(value) => updatePreference("preferredProfessions", splitCsv(value))} />
          <InputField label="Minimum income" value={profileForm.preference.minimumIncomeRange ?? ""} onChange={(value) => updatePreference("minimumIncomeRange", value)} />
          <InputField label="Communities" value={joinList(profileForm.preference.preferredCommunities)} onChange={(value) => updatePreference("preferredCommunities", splitCsv(value))} />
          <InputField label="Deal breakers" value={joinList(profileForm.preference.dealBreakers)} onChange={(value) => updatePreference("dealBreakers", splitCsv(value))} />
        </div>

        <div className="mt-4 flex justify-end">
          <Button
            variant="primary"
            disabled={props.loading}
            onClick={() => openCreateConfirm(buildProfilePayload(profileForm), "Profile created from form")}
          >
            <UserPlus className="h-4 w-4" /> Create from form
          </Button>
        </div>
      </section>

      <section className="panel rounded border border-slate-200 p-4">
        <div className="mb-3">
          <h2 className="font-semibold">Create Profile JSON</h2>
          <p className="text-sm text-slate-500">Paste the exact JSON body for POST /profiles.</p>
        </div>
        <textarea
          className="min-h-[560px] w-full resize-y rounded border border-slate-300 bg-white p-3 font-mono text-xs leading-5 text-ink outline-none focus:border-palm focus:ring-2 focus:ring-palm/15"
          spellCheck={false}
          value={profileJson}
          onChange={(event) => setProfileJson(event.target.value)}
        />
        <div className="mt-3 flex justify-end gap-2">
          <Button disabled={props.loading} onClick={() => {
            try {
              setProfileJson(JSON.stringify(JSON.parse(profileJson) as unknown, null, 2));
              props.setToast("JSON formatted");
            } catch (error) {
              props.setToast(error instanceof Error ? error.message : "Invalid JSON", "error");
            }
          }}>
            Format
          </Button>
          <Button disabled={props.loading} onClick={() => {
            try {
              setProfileForm(profileFormFromJson(JSON.parse(profileJson) as unknown));
              props.setToast("JSON loaded into form");
            } catch (error) {
              props.setToast(error instanceof Error ? error.message : "Invalid JSON", "error");
            }
          }}>
            Load to form
          </Button>
          <Button variant="primary" disabled={props.loading} onClick={() => {
            try {
              openCreateConfirm(JSON.parse(profileJson) as unknown, "Profile created from JSON");
            } catch (error) {
              props.setToast(error instanceof Error ? error.message : "Invalid JSON", "error");
            }
          }}>
            <UserPlus className="h-4 w-4" /> Create from JSON
          </Button>
        </div>
      </section>

      {pendingBody ? (
        <Modal
          title="Confirm Profile Creation"
          onClose={() => setPendingBody(null)}
          footer={
            <>
              <Button onClick={() => setPendingBody(null)}>Cancel</Button>
              <Button variant="primary" disabled={props.loading} onClick={() => void confirmCreate()}>
                <UserPlus className="h-4 w-4" /> Create profile
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              This will create the profile now. You can also have Aamanah generate a biodata card and share it with the user immediately.
            </p>
            <label className="flex items-start gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-3">
              <input
                className="mt-1"
                type="checkbox"
                checked={shareGeneratedBiodata}
                onChange={(event) => setShareGeneratedBiodata(event.target.checked)}
              />
              <span className="text-sm text-ink">
                Share an Aamanah-generated biodata with the user after profile creation
              </span>
            </label>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
