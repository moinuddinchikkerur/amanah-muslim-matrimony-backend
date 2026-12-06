import { RefreshCw } from "lucide-react";
import { Button } from "../components/ui";
import type { AuditLog } from "../types";

export function AuditLogsView(props: {
  logs: AuditLog[];
  onRefresh: () => void;
  loading: boolean;
}) {
  return (
    <section className="panel rounded border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="font-semibold">Audit Logs</h2>
          <p className="text-sm text-slate-500">Latest important state changes from the backend.</p>
        </div>
        <Button onClick={props.onRefresh} disabled={props.loading}>
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>
      <div className="overflow-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Metadata</th>
            </tr>
          </thead>
          <tbody>
            {props.logs.map((log) => (
              <tr key={log.id} className="border-t border-slate-100">
                <td className="px-4 py-3 text-slate-600">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3">{log.actorType}</td>
                <td className="px-4 py-3 font-medium">{log.action}</td>
                <td className="px-4 py-3">
                  {log.entityType} · {log.entityId.slice(0, 8)}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {JSON.stringify(log.metadata ?? {})}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
