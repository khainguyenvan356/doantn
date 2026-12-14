import { useEffect, useId, useRef } from 'react';
import { LoaderCircle } from 'lucide-react';

export default function DeleteConfirmation({ title, children, busy, error, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={event => { event.preventDefault(); if (!busy) onCancel(); }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-950/40">
      <form onSubmit={event => { event.preventDefault(); if (!busy) onConfirm(); }} aria-busy={busy} className="p-5 sm:p-6">
        <h2 id={titleId} className="text-lg font-bold text-slate-900">{title}</h2>
        <p id={descriptionId} className="mt-2 break-words text-sm leading-6 text-slate-600">{children}</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus disabled={busy} onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Hủy</button>
          <button type="submit" disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
            {busy && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}
            {busy ? 'Đang xóa…' : 'Xác nhận xóa'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
