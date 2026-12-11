import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, FileText, Folder, FolderOpen, Info, Loader2,
  LockKeyhole, Power, RefreshCw, ShieldCheck, Trash2,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { desktopBridge, isDesktopApp } from '@/src/lib/desktop';

type Workspace = { id: string; name: string };
type Entry = { name: string; kind: 'file' | 'directory' | 'blocked'; size: number | null };
type Activity = { at: number; action: string; outcome: 'allowed' | 'denied' | 'cancelled' | 'error'; target?: string };

export function LocalBridgePanel() {
  const desktop = isDesktopApp();
  const [enabled, setEnabled] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [relativePath, setRelativePath] = useState('');
  const [filePreview, setFilePreview] = useState<{ path: string; content: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const bridge = desktopBridge();
    if (!bridge) return;
    const status = await bridge.localBridge.status();
    setEnabled(status.enabled);
    setWorkspaces(status.workspaces || []);
    setActivity(status.activity || []);
    if (!status.enabled) {
      setSelectedId('');
      setEntries([]);
      setFilePreview(null);
    } else if (selectedId && !status.workspaces.some((item) => item.id === selectedId)) {
      setSelectedId('');
      setEntries([]);
    }
  }, [selectedId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const loadDirectory = async (id: string, nextPath = '') => {
    const bridge = desktopBridge();
    if (!bridge) return;
    setBusy(true);
    setFeedback(null);
    setFilePreview(null);
    try {
      const result = await bridge.localBridge.listWorkspace(id, nextPath);
      if (!result.ok) throw new Error(result.reason || 'No se pudo listar la carpeta.');
      setSelectedId(id);
      setRelativePath(nextPath);
      setEntries(result.entries || []);
      const status = await bridge.localBridge.status();
      setActivity(status.activity || []);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Error al consultar la carpeta.');
    } finally {
      setBusy(false);
    }
  };

  const toggleBridge = async () => {
    const bridge = desktopBridge();
    if (!bridge) return;
    setBusy(true);
    setFeedback(null);
    try {
      const result = await bridge.localBridge.setEnabled(!enabled);
      if (!result.ok) throw new Error(result.reason || 'No se pudo cambiar el estado.');
      await refresh();
      setFeedback(result.enabled ? 'Puente local activado. No hay carpetas autorizadas.' : 'Puente desactivado y autorizaciones revocadas.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo cambiar el estado.');
    } finally {
      setBusy(false);
    }
  };

  const addWorkspace = async () => {
    const bridge = desktopBridge();
    if (!bridge) return;
    setBusy(true);
    setFeedback(null);
    try {
      const result = await bridge.localBridge.selectWorkspace();
      if (!result.ok || !result.workspace) {
        if (result.reason && result.reason !== 'Selección cancelada.') setFeedback(result.reason);
        return;
      }
      await refresh();
      setSelectedId(result.workspace.id);
      await loadDirectory(result.workspace.id);
      setFeedback(`Carpeta autorizada: ${result.workspace.name}`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo autorizar la carpeta.');
    } finally {
      setBusy(false);
    }
  };

  const revokeWorkspace = async (id: string) => {
    const bridge = desktopBridge();
    if (!bridge) return;
    setBusy(true);
    try {
      await bridge.localBridge.revokeWorkspace(id);
      if (selectedId === id) {
        setSelectedId('');
        setEntries([]);
        setFilePreview(null);
      }
      await refresh();
      setFeedback('Autorización de carpeta revocada.');
    } finally {
      setBusy(false);
    }
  };

  const readFile = async (entry: Entry) => {
    const bridge = desktopBridge();
    if (!bridge || !selectedId) return;
    const target = relativePath ? `${relativePath}/${entry.name}` : entry.name;
    setBusy(true);
    setFeedback(null);
    try {
      const result = await bridge.localBridge.readWorkspaceFile(selectedId, target);
      if (!result.ok || typeof result.content !== 'string') throw new Error(result.reason || 'No se pudo leer el archivo.');
      setFilePreview({ path: result.path || target, content: result.content });
      const status = await bridge.localBridge.status();
      setActivity(status.activity || []);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo leer el archivo.');
    } finally {
      setBusy(false);
    }
  };

  if (!desktop) {
    return <div className="p-6 md:p-10 max-w-4xl mx-auto"><div className="card p-6"><div className="flex items-center gap-2 text-brand-cyan"><Info size={16} /><h2 className="panel-header">Puente local</h2></div><p className="mt-3 text-sm text-gray-400">El puente local requiere la edición de escritorio de Navegador X (Electron). La versión web no tiene acceso al sistema de archivos local.</p></div></div>;
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-6">
      <section className="card relative overflow-hidden p-6 md:p-8 space-y-5">
        <div className={cn('absolute left-0 top-0 h-1 w-full', enabled ? 'bg-emerald-500' : 'bg-white/10')} />
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-brand-cyan"><ShieldCheck size={17} /><h2 className="panel-header">ChatGPT Local Bridge</h2></div>
            <p className="max-w-2xl text-sm leading-relaxed text-gray-400">Broker local de capacidades para operaciones explícitamente autorizadas. Esta primera fase funciona dentro de Navegador X; todavía no conecta automáticamente el sitio de ChatGPT con el PC.</p>
            <span className={cn('inline-flex items-center gap-2 rounded border px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest', enabled ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-white/15 bg-white/5 text-gray-500')}>
              <span className={cn('h-1.5 w-1.5 rounded-full', enabled ? 'bg-emerald-400' : 'bg-gray-500')} />
              {enabled ? 'Broker habilitado · solo dentro de la app' : 'Desactivado por defecto'}
            </span>
          </div>
          <button type="button" onClick={() => void toggleBridge()} disabled={busy} className={cn('flex items-center gap-2 rounded-xl border px-4 py-3 text-[11px] font-bold uppercase tracking-wider', enabled ? 'border-amber-500/40 bg-amber-500/10 text-amber-300' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300', busy && 'opacity-50')}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Power size={14} />}
            {enabled ? 'Desactivar y revocar todo' : 'Activar puente local'}
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4"><LockKeyhole size={16} className="text-brand-cyan" /><p className="mt-2 text-xs font-bold text-gray-200">Permiso por carpeta</p><p className="mt-1 text-[11px] text-gray-500">Solo directorios que elijas mediante el selector nativo.</p></div>
          <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4"><FileText size={16} className="text-brand-cyan" /><p className="mt-2 text-xs font-bold text-gray-200">Lectura confirmada</p><p className="mt-1 text-[11px] text-gray-500">Cada archivo requiere confirmación nativa. Máximo 256 KiB.</p></div>
          <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4"><AlertTriangle size={16} className="text-amber-400" /><p className="mt-2 text-xs font-bold text-gray-200">Sin terminal ni escritura</p><p className="mt-1 text-[11px] text-gray-500">No ejecuta comandos ni modifica archivos en esta fase.</p></div>
        </div>
      </section>

      <section className="card p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="text-sm font-bold text-gray-200">Carpetas autorizadas en esta sesión</h3><p className="mt-1 text-[11px] text-gray-500">Las autorizaciones se borran al desactivar el puente o cerrar Navegador X.</p></div>
          <button type="button" onClick={() => void addWorkspace()} disabled={!enabled || busy} className="flex items-center gap-2 rounded-lg border border-brand-cyan/30 bg-brand-cyan/10 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-brand-cyan disabled:opacity-40"><FolderOpen size={13} /> Autorizar carpeta</button>
        </div>
        {workspaces.length === 0 ? <p className="rounded-lg border border-dashed border-white/10 p-5 text-center text-xs text-gray-500">{enabled ? 'Todavía no autorizaste ninguna carpeta.' : 'Activa el puente para seleccionar una carpeta.'}</p> : (
          <div className="space-y-2">
            {workspaces.map((workspace) => <div key={workspace.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-3">
              <button type="button" onClick={() => void loadDirectory(workspace.id)} className="flex min-w-0 items-center gap-2 text-left text-xs text-gray-200 hover:text-brand-cyan"><Folder size={15} className="shrink-0 text-brand-cyan" /><span className="truncate">{workspace.name}</span></button>
              <div className="flex items-center gap-2"><button type="button" onClick={() => void loadDirectory(workspace.id)} className="rounded border border-white/10 px-2 py-1 text-[9px] text-gray-400 hover:text-white">Explorar</button><button type="button" onClick={() => void revokeWorkspace(workspace.id)} disabled={busy} aria-label={`Revocar ${workspace.name}`} className="rounded border border-red-500/20 p-1.5 text-red-300 hover:bg-red-500/10"><Trash2 size={12} /></button></div>
            </div>)}
          </div>
        )}
      </section>

      <section className="card p-5 md:p-6 space-y-3">
        <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-bold text-gray-200">Registro de actividad</h3><p className="mt-1 text-[11px] text-gray-500">Últimas operaciones; solo metadatos, nunca contenido de archivos.</p></div><span className="font-mono text-[9px] text-gray-600">{activity.length} / 20</span></div>
        {activity.length === 0 ? <p className="text-xs text-gray-600">Sin actividad registrada en esta sesión.</p> : <div className="space-y-1">
          {activity.map((item, index) => <div key={`${item.at}-${index}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 py-2 text-[10px]">
            <div className="min-w-0"><span className="font-mono text-gray-300">{item.action}</span>{item.target && <span className="ml-2 truncate text-gray-600">{item.target}</span>}</div>
            <div className="flex shrink-0 items-center gap-2"><span className="text-gray-600">{new Date(item.at).toLocaleTimeString()}</span><span className={cn('uppercase tracking-wider', item.outcome === 'allowed' ? 'text-emerald-400' : item.outcome === 'denied' || item.outcome === 'error' ? 'text-red-400' : 'text-amber-400')}>{item.outcome}</span></div>
          </div>)}
        </div>}
      </section>

      {selectedId && <section className="card p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-bold text-gray-200">Explorador de carpeta</h3><p className="mt-1 font-mono text-[10px] text-gray-500">/{relativePath}</p></div><button type="button" onClick={() => void loadDirectory(selectedId, relativePath)} className="rounded-lg border border-white/10 p-2 text-gray-400 hover:text-white"><RefreshCw size={13} /></button></div>
        {relativePath && <button type="button" onClick={() => void loadDirectory(selectedId, relativePath.split('/').slice(0, -1).join('/'))} className="text-[10px] text-brand-cyan">← Carpeta superior</button>}
        <div className="divide-y divide-white/5 rounded-lg border border-white/10">
          {entries.map((entry) => <div key={entry.name} className="flex items-center justify-between gap-3 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">{entry.kind === 'directory' ? <Folder size={14} className="shrink-0 text-brand-cyan" /> : <FileText size={14} className="shrink-0 text-gray-500" />}<span className={cn('truncate text-xs', entry.kind === 'blocked' ? 'text-gray-600' : 'text-gray-300')}>{entry.name}</span></div>
            {entry.kind === 'directory' ? <button type="button" onClick={() => void loadDirectory(selectedId, relativePath ? `${relativePath}/${entry.name}` : entry.name)} className="text-[10px] text-brand-cyan">Abrir</button> : entry.kind === 'file' ? <button type="button" onClick={() => void readFile(entry)} disabled={busy} className="text-[10px] text-gray-400 hover:text-brand-cyan">Leer…</button> : <span className="text-[9px] uppercase tracking-wider text-gray-600">Bloqueado</span>}
          </div>)}
          {entries.length === 0 && <p className="p-4 text-center text-xs text-gray-500">Carpeta vacía.</p>}
        </div>
        {filePreview && <div className="space-y-2"><div className="flex items-center justify-between gap-3"><p className="truncate font-mono text-[10px] text-brand-cyan">{filePreview.path}</p><button type="button" onClick={() => setFilePreview(null)} className="text-[10px] text-gray-500">Cerrar</button></div><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-[10px] text-gray-300">{filePreview.content}</pre></div>}
      </section>}

      {feedback && <p role="status" className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-xs text-gray-300"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-cyan" />{feedback}</p>}
      <p className="text-[10px] leading-relaxed text-gray-600">Importante: esta interfaz no concede acceso a páginas web remotas ni a ChatGPT en la nube. Es la base local segura; la conexión externa requerirá un adaptador compatible, autenticado y emparejado por separado.</p>
    </div>
  );
}
