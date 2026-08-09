import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  Download,
  Lock,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  getDoc,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { PeriodEntry } from '@/types/period';
import { Page, PageHeader, SoftCard, PillButton } from '@/components/layout-primitives';
import {
  buildExportPayload,
  parseExportJson,
  previewImport,
  ImportPreview,
  EXPORT_VERSION,
} from '@/utils/dataExport';
import { loadUserPreferences } from '@/utils/preferences';
import { cn } from '@/lib/utils';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/support';

interface DataPrivacyProps {
  periodEntries: PeriodEntry[];
  onBack: () => void;
  onNavigate?: (tab: string) => void;
}

export default function DataPrivacy({
  periodEntries,
  onBack,
  onNavigate,
}: DataPrivacyProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [importing, setImporting] = useState(false);
  const [deleteStep, setDeleteStep] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const exportData = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const prefs = await loadUserPreferences(user.uid);
      let profile: Record<string, unknown> | undefined;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) profile = snap.data() as Record<string, unknown>;
      } catch {
        /* optional */
      }
      const payload = buildExportPayload({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        entries: periodEntries,
        preferences: prefs,
        profile,
      });
      const dataStr = JSON.stringify(payload, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const link = document.createElement('a');
      link.href = dataUri;
      link.download = `SyncCycle_export_v${EXPORT_VERSION}_${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      toast({ title: 'Exported', description: `Version ${EXPORT_VERSION} JSON downloaded.` });
    } catch {
      toast({ title: 'Export failed', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file: File) => {
    const text = await file.text();
    const { data, error } = parseExportJson(text);
    if (!data || error) {
      toast({ title: 'Invalid file', description: error || 'Could not read export.', variant: 'destructive' });
      setPreview(null);
      return;
    }
    setPreview(previewImport(data, periodEntries));
  };

  const runImport = async (includeDuplicates: boolean) => {
    if (!user || !preview) return;
    setImporting(true);
    try {
      const toAdd = includeDuplicates
        ? [...preview.validEntries, ...preview.duplicateEntries]
        : preview.validEntries;
      let added = 0;
      for (const entry of toAdd) {
        await addDoc(collection(db, 'periodEntries'), {
          ...entry,
          userId: user.uid,
          createdAt: new Date().toISOString(),
          importedAt: new Date().toISOString(),
        });
        added++;
      }
      toast({
        title: 'Import complete',
        description: `Added ${added} entr${added === 1 ? 'y' : 'ies'}.`,
      });
      setPreview(null);
    } catch {
      toast({ title: 'Import failed', variant: 'destructive' });
    } finally {
      setImporting(false);
    }
  };

  const deleteAllEntries = async () => {
    if (!user || deleteConfirm !== 'DELETE') return;
    setBusy(true);
    try {
      const q = query(collection(db, 'periodEntries'), where('userId', '==', user.uid));
      const snap = await getDocs(q);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      toast({ title: 'Deleted', description: 'All cycle entries removed from this account.' });
      setDeleteStep(0);
      setDeleteConfirm('');
    } catch {
      toast({ title: 'Delete failed', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <button
        type="button"
        onClick={onBack}
        className="quiet-ring mb-4 inline-flex items-center gap-1 text-[0.8125rem] font-bold text-muted-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Profile
      </button>
      <PageHeader
        eyebrow="Data & Privacy"
        title="Your cycle, your control"
        lede="Export, restore, delete. Sensitive fields stay user-only unless you share."
      />

      <SoftCard className="rise mb-4">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 text-primary" strokeWidth={1.75} />
          <div>
            <p className="text-[0.9375rem] font-bold">Privacy basics</p>
            <ul className="mt-2 space-y-1.5 text-[0.8125rem] text-muted-foreground">
              <li>Period logs live in your Firebase account.</li>
              <li>Partners only see what Care / connections already allow — not private notes or Phase 2 fields.</li>
              <li>Share Cycle defaults to day / phase / next period only.</li>
            </ul>
          </div>
        </div>
      </SoftCard>

      <SoftCard className="rise mb-4 !flex !flex-col gap-3 sm:!flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[0.9rem] font-bold">Export</p>
          <p className="mt-1 text-[0.75rem] text-muted-foreground">
            JSON v{EXPORT_VERSION} — entries + preferences.
          </p>
        </div>
        <PillButton onClick={exportData} disabled={busy} className="h-11">
          <Download className="mr-2 h-4 w-4" /> Export
        </PillButton>
      </SoftCard>

      <SoftCard className="rise mb-4">
        <p className="text-[0.9rem] font-bold">Import / restore</p>
        <p className="mt-1 text-[0.75rem] text-muted-foreground">
          Preview before writing. Duplicates detected by date + content.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
            e.target.value = '';
          }}
        />
        <PillButton className="mt-3 h-11" onClick={() => fileRef.current?.click()}>
          <Upload className="mr-2 h-4 w-4" /> Choose JSON
        </PillButton>

        {preview ? (
          <div className="mt-4 rounded-2xl bg-surface p-4">
            <p className="text-[0.8125rem] font-bold">
              Preview · v{preview.version} · {preview.entryCount} rows
            </p>
            <p className="mt-1 text-[0.75rem] text-muted-foreground">
              {preview.dateRange.from && preview.dateRange.to
                ? `${preview.dateRange.from} → ${preview.dateRange.to}`
                : 'No valid dates'}
            </p>
            <ul className="mt-3 space-y-1 text-[0.75rem]">
              <li>
                <span className="font-bold text-primary">{preview.newCount}</span> new
              </li>
              <li>
                <span className="font-bold">{preview.duplicateCount}</span> duplicates
              </li>
              <li>
                <span className="font-bold text-destructive">{preview.invalidCount}</span> invalid
              </li>
            </ul>
            {preview.warnings.map((w) => (
              <p key={w} className="mt-2 text-[0.7rem] text-peach">
                {w}
              </p>
            ))}
            <div className="mt-4 flex flex-col gap-2">
              <PillButton
                disabled={importing || preview.newCount === 0}
                onClick={() => runImport(false)}
              >
                Import {preview.newCount} new
              </PillButton>
              {preview.duplicateCount > 0 ? (
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => runImport(true)}
                  className="quiet-ring rounded-full py-2.5 text-[0.75rem] font-bold text-muted-foreground underline-offset-4 hover:underline"
                >
                  Also re-import duplicates ({preview.duplicateCount})
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="text-[0.75rem] font-bold text-muted-foreground"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </SoftCard>

      {onNavigate ? (
        <SoftCard className="rise mb-4 !flex !items-center !justify-between !gap-3">
          <div className="flex items-center gap-3">
            <Lock className="h-5 w-5 text-lavender" />
            <div>
              <p className="text-[0.9rem] font-bold">App Lock</p>
              <p className="text-[0.75rem] text-muted-foreground">PIN + biometric where supported</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('app-lock')}
            className="quiet-ring text-[0.75rem] font-bold text-primary"
          >
            Open
          </button>
        </SoftCard>
      ) : null}

      <SoftCard className="rise mb-4">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 text-lavender" />
          <div>
            <p className="text-[0.9rem] font-bold">Full account deletion</p>
            <p className="mt-1 text-[0.75rem] text-muted-foreground">
              Request account and associated data removal via in-app Live Chat or email{' '}
              <a className="font-semibold text-primary underline" href={SUPPORT_MAILTO}>
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </div>
        </div>
      </SoftCard>

      <SoftCard className="rise mb-4 border border-destructive/20 !bg-coral-soft/40">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="text-[0.9rem] font-bold">Delete all entries</p>
            <p className="mt-1 text-[0.75rem] text-muted-foreground">
              Removes period entries for this account. Irreversible. Export first.
            </p>
            {deleteStep === 0 ? (
              <button
                type="button"
                onClick={() => setDeleteStep(1)}
                className="mt-3 inline-flex items-center gap-1.5 text-[0.75rem] font-bold text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" /> Start delete
              </button>
            ) : (
              <div className="mt-3 space-y-2">
                <p className="text-[0.75rem] font-semibold">Type DELETE to confirm</p>
                <input
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-border bg-card px-3 text-[0.875rem]"
                  placeholder="DELETE"
                />
                <div className="flex gap-2">
                  <PillButton
                    disabled={busy || deleteConfirm !== 'DELETE'}
                    onClick={deleteAllEntries}
                    className={cn('!bg-destructive', deleteConfirm !== 'DELETE' && 'opacity-50')}
                  >
                    Confirm delete
                  </PillButton>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteStep(0);
                      setDeleteConfirm('');
                    }}
                    className="text-[0.75rem] font-bold text-muted-foreground"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </SoftCard>
    </Page>
  );
}
