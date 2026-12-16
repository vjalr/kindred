import { useEffect, useState } from "react";
import { toast } from "sonner";
import { UserPlus, Trash2, Sun, Moon, Smartphone, Download } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCouple } from "@/lib/CoupleContext";
import { api, errMsg, todayStr } from "@/lib/api";
import { colorOf, memberIds, MAX_MEMBERS } from "@/lib/people";
import { getThemePref, setThemePref } from "@/lib/theme";
import { InstallHint } from "./InstallHint";

const Label = ({ children }) => <p className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">{children}</p>;
const inputCls = "w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] px-4 text-lg font-semibold outline-none focus:border-[var(--terra)] transition-colors";

export const SettingsSheet = ({ open, onOpenChange }) => {
  const { state, me, base, mutate, setSession, session } = useCouple();
  const [names, setNames] = useState(state.names);
  const [newName, setNewName] = useState("");
  const [removing, setRemoving] = useState(null);
  const [theme, setTheme] = useState(getThemePref);
  const [exporting, setExporting] = useState(false);
  const ids = memberIds(state);

  useEffect(() => {
    if (open) setNames(state.names);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = async () => {
    try {
      await mutate(() => api.put(`${base}/settings`, { names }));
      toast.success("Saved");
      onOpenChange(false);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const addPerson = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const { data } = await mutate(() => api.post(`${base}/members`, { name: newName.trim() }));
      setNames((n) => ({ ...n, [data.id]: data.name }));
      toast.success(`${data.name} added. They can join with code ${session.code}.`);
      setNewName("");
    } catch (err) { toast.error(errMsg(err)); }
  };

  const remove = async () => {
    const p = removing;
    setRemoving(null);
    try {
      await mutate(() => api.delete(`${base}/members/${p}`));
      toast.success(`${state.names[p]} removed`);
    } catch (err) { toast.error(errMsg(err)); }
  };

  const pickTheme = (t) => { setTheme(t); setThemePref(t); };

  const download = async () => {
    setExporting(true);
    try {
      const { data } = await api.get(`${base}/export`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `kindred-backup-${session.code}-${todayStr()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast.success("Backup downloaded");
    } catch (err) { toast.error(errMsg(err)); }
    finally { setExporting(false); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--sand)] max-h-[92vh] overflow-y-auto" data-testid="settings-sheet">
        <SheetHeader><SheetTitle className="font-display text-2xl text-left">Settings</SheetTitle></SheetHeader>
        <div className="mt-6 space-y-7 max-w-md mx-auto pb-6">
          <section>
            <Label>People in this space</Label>
            <div className="space-y-2.5">
              {ids.map((p, i) => (
                <div key={p} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ background: colorOf(state, p) }} />
                  <input data-testid={`settings-name-${p}`} aria-label={`Name for ${state.names[p]}`} className={inputCls} value={names[p] ?? ""} maxLength={24}
                    onChange={(e) => setNames({ ...names, [p]: e.target.value })} />
                  {p !== "me" && p !== "partner" && p !== me && (
                    <button data-testid={`remove-member-${p}`} onClick={() => setRemoving(p)} className="press w-12 h-12 shrink-0 rounded-2xl text-red-500 hover:bg-red-500/10 grid place-items-center" aria-label={`Remove ${state.names[p]}`}>
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button data-testid="settings-save-button" onClick={save} className="press mt-3 w-full h-14 rounded-2xl bg-[var(--terra)] text-white font-display text-lg font-bold shadow-md">Save names</button>
            {ids.length < MAX_MEMBERS && (
              <form onSubmit={addPerson} className="mt-3 flex gap-2">
                <input data-testid="add-member-input" value={newName} maxLength={24} onChange={(e) => setNewName(e.target.value)} placeholder="Add a person (e.g. Mum, Jamie)" className={inputCls} />
                <button data-testid="add-member-button" type="submit" disabled={!newName.trim()} className="press w-14 h-14 shrink-0 rounded-2xl bg-[var(--inkbg)] text-white grid place-items-center disabled:opacity-40" aria-label="Add person"><UserPlus className="w-5 h-5" /></button>
              </form>
            )}
            <p className="mt-2 text-xs text-[var(--muted)]">Up to {MAX_MEMBERS} people. Each person opens Kindred on their phone, enters code <b>{session.code}</b> and picks their name.</p>
          </section>

          <section>
            <Label>Appearance</Label>
            <div className="grid grid-cols-3 gap-2" data-testid="theme-picker">
              {[["system", "Auto", Smartphone], ["light", "Light", Sun], ["dark", "Dark", Moon]].map(([v, l, Icon]) => (
                <button key={v} data-testid={`theme-${v}`} onClick={() => pickTheme(v)}
                  className={`press min-h-[56px] rounded-2xl font-display font-bold border-2 flex items-center justify-center gap-2 ${theme === v ? "bg-[var(--inkbg)] text-white border-[var(--inkbg)]" : "bg-[var(--card)] border-[var(--line)]"}`}>
                  <Icon className="w-4 h-4" /> {l}
                </button>
              ))}
            </div>
          </section>

          <section>
            <Label>Backup</Label>
            <button data-testid="export-button" disabled={exporting} onClick={download} className="press w-full h-14 rounded-2xl bg-[var(--card)] border-2 border-[var(--line)] font-display font-bold flex items-center justify-center gap-2 disabled:opacity-50">
              <Download className="w-5 h-5 text-[var(--terra)]" /> {exporting ? "Preparing..." : "Download all our data"}
            </button>
            <p className="mt-2 text-xs text-[var(--muted)]">Saves every habit log, workout, weigh-in, message and movie as a file. Worth doing once a month.</p>
          </section>

          <InstallHint />

          <div className="rounded-2xl bg-[var(--card-70)] p-4 text-sm">
            <p className="text-[var(--muted)] mb-2">Habit goals (water, walking, sleep, calories...) are edited from the pencil on your habit list.</p>
            <p data-testid="settings-session-info">Space code <b className="tracking-wider">{session.code}</b> · this phone is <b>{state.names[me]}</b></p>
            <button data-testid="switch-profile-button" onClick={() => setSession(null)} className="press mt-3 h-11 px-4 rounded-xl border-2 border-[var(--line)] font-semibold">Switch profile or code</button>
          </div>
        </div>

        <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
          <AlertDialogContent className="rounded-3xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {removing && state.names[removing]}?</AlertDialogTitle>
              <AlertDialogDescription>Their habits, logs, workouts and weigh-ins will be deleted for good. Download a backup first if you want to keep them.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep</AlertDialogCancel>
              <AlertDialogAction data-testid="remove-member-confirm" onClick={remove} className="bg-red-500 hover:bg-red-600">Remove</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
};
