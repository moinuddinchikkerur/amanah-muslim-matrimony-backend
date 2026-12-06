import { Search } from "lucide-react";
import { Info, StatusBadge } from "../components/ui";
import type { Profile } from "../types";

export function ProfilesView({ profiles }: { profiles: Profile[] }) {
  return (
    <section className="panel rounded border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="font-semibold">Profiles</h2>
          <p className="text-sm text-slate-500">Private admin list with masked phone numbers.</p>
        </div>
        <Search className="h-4 w-4 text-slate-400" />
      </div>
      <div className="overflow-auto">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Profile</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Education</th>
              <th className="px-4 py-3">Profession</th>
              <th className="px-4 py-3">Phones</th>
              <th className="px-4 py-3">State</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((profile) => (
              <tr key={profile.id} className="border-t border-slate-100">
                <td className="px-4 py-3">
                  <div className="font-medium">{profile.fullName}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge value={profile.profileCode} />
                    <span className="text-xs text-slate-500">
                      {profile.gender} · {profile.age}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">{profile.city}</td>
                <td className="px-4 py-3">{profile.education}</td>
                <td className="px-4 py-3">{profile.profession}</td>
                <td className="px-4 py-3">
                  <div>{profile.guardianPhone}</div>
                  <div className="text-xs text-slate-500">{profile.candidatePhone ?? "No candidate phone"}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge value={profile.onboardingStatus} />
                    <StatusBadge value={profile.paymentStatus} />
                    <StatusBadge value={profile.biodataStatus} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid grid-cols-3 gap-3 border-t border-slate-200 p-4">
        <Info label="Total profiles" value={String(profiles.length)} />
        <Info label="Active" value={String(profiles.filter((profile) => profile.onboardingStatus === "ACTIVE").length)} />
        <Info label="Needs activation" value={String(profiles.filter((profile) => profile.onboardingStatus !== "ACTIVE").length)} />
      </div>
    </section>
  );
}
