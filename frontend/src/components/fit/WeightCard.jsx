import { useCallback, useEffect, useState } from "react";
import { Scale, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, fmt, todayStr } from "@/lib/api";
import { PersonPicker } from "@/components/PersonPicker";

export const WeightCard = () => {
  const { me, base } = useCouple();
  const [who, setWho] = useState(me);
  const [rows, setRows] = useState([]);
  const [kg, setKg] = useState("");

  const load = useCallback(() => api.get(`${base}/weights`, { params: { person: who } }).then(({ data }) => setRows(data)).catch(() => {}), [base, who]);
  useEffect(() => { load(); }, [load]);

  const log = async (e) => {
    e.preventDefault();
    try {
      await api.post(`${base}/weights`, { person: me, date: todayStr(), kg: Number(kg) });
      toast.success("Weight saved for today"); setKg(""); setWho(me); load();
    } catch (err) { toast.error(errMsg(err)); }
  };
  const remove = async (d) => { await api.delete(`${base}/weights/${me}/${d}`).catch(() => {}); load(); };

  const latest = rows[rows.length - 1];
  const change = rows.length > 1 ? latest.kg - rows[0].kg : 0;
  const data = rows.map((r) => ({ ...r, label: r.date.slice(5) }));

  return (
    <section className="rounded-3xl bg-[var(--card)] border border-[var(--line)] p-5 space-y-4 shadow-sm" data-testid="weight-card">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-display text-lg font-bold"><Scale className="w-5 h-5 text-[var(--terra)]" /> Weight</p>
      </div>
      <PersonPicker value={who} onChange={setWho} testid="weight-person" size="sm" />
      {latest ? (
        <p data-testid="weight-latest"><span className="font-display text-4xl font-extrabold">{fmt(latest.kg)}</span> kg
          {rows.length > 1 && <span className={`ml-2 text-sm font-semibold ${change <= 0 ? "text-[var(--ok-text)]" : "text-[var(--terra)]"}`}>{change > 0 ? "+" : ""}{fmt(Math.round(change * 10) / 10)} kg since {rows[0].date.slice(5)}</span>}
        </p>
      ) : <p className="text-sm text-[var(--muted)]" data-testid="weight-empty">No weigh-ins yet.</p>}
      {rows.length > 1 && (
        <div className="h-40 -ml-4" data-testid="weight-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
              <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} width={40} />
              <Tooltip formatter={(v) => [`${v} kg`, "Weight"]} contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12 }} />
              <Line type="monotone" dataKey="kg" stroke="var(--terra)" strokeWidth={3} dot={{ r: 3, fill: "var(--terra)" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <form onSubmit={log} className="flex gap-2">
        <input data-testid="weight-input" type="number" inputMode="decimal" step="0.1" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="Today's kg"
          className="flex-1 min-w-0 h-14 rounded-2xl bg-[var(--sand)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)]" />
        <button data-testid="weight-save-button" disabled={!(Number(kg) > 20)} className="press px-5 h-14 rounded-2xl bg-[var(--terra)] text-white font-display font-bold disabled:opacity-40">Save</button>
      </form>
      {who === me && rows.length > 0 && (
        <ul className="text-sm divide-y divide-[var(--line)]" data-testid="weight-list">
          {rows.slice(-5).reverse().map((r) => (
            <li key={r.date} className="flex items-center justify-between py-1.5">
              <span>{r.date}</span><span className="font-semibold">{fmt(r.kg)} kg</span>
              <button data-testid={`delete-weight-${r.date}`} onClick={() => remove(r.date)} className="press w-9 h-9 rounded-lg text-red-500 grid place-items-center" aria-label="Delete weigh-in"><Trash2 className="w-4 h-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
