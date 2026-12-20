import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { authService, isSupabaseConfigured } from '../lib/supabaseClient';

export default function AdminCredentialsModal({
  isOpen,
  onClose,
  currentEmail,
  onUpdated,
}) {
  const [newEmail, setNewEmail] = useState(currentEmail || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [pendingNotice, setPendingNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setNewEmail(currentEmail || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPwd(false);
    setShowNewPwd(false);
    setError('');
    setPendingNotice('');
  }, [isOpen, currentEmail]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPendingNotice('');

    if (!currentPassword) {
      setError('Introduza a sua senha atual para confirmar.');
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('A confirmação da nova senha não coincide.');
      return;
    }

    const emailChanged =
      Boolean(newEmail.trim()) &&
      newEmail.trim().toLowerCase() !== String(currentEmail || '').toLowerCase();

    if (!emailChanged && !newPassword) {
      setError('Altere o e-mail ou preencha uma nova senha.');
      return;
    }

    try {
      setSaving(true);
      const result = await authService.updateCredentials({
        currentPassword,
        newEmail: newEmail.trim(),
        newPassword,
      });

      onUpdated?.(result);

      if (result.pendingEmail) {
        setPendingNotice(
          result.passwordUpdated
            ? `A senha foi alterada com sucesso. Foi enviado um link de confirmação para ${result.pendingEmail} (e para o e-mail atual, se ativo) para concluir a troca de e-mail.`
            : `Foi enviado um link de confirmação para ${result.pendingEmail} (e para o e-mail atual, se ativo). O novo e-mail passa a vigorar após confirmar.`
        );
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        return;
      }

      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível atualizar as credenciais.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credentials-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-stone-800 bg-[#191f1b] shadow-2xl">
        {/* Cabeçalho */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-800 bg-[#191f1b]/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="credentials-modal-title"
                className="text-base font-bold text-stone-50"
              >
                Credenciais de Acesso
              </h2>
              <p className="text-xs text-stone-400">
                Altere o e-mail ou a senha da gerência
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de credenciais"
            className="rounded-xl p-2 text-stone-400 transition hover:bg-stone-800 hover:text-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200">
              Modo Demonstração ativo: as novas credenciais ficam guardadas localmente neste navegador.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs font-medium text-red-200"
            >
              {error}
            </div>
          )}

          {pendingNotice && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-xs leading-relaxed text-emerald-100"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{pendingNotice}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="cred-new-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-300"
            >
              E-mail de acesso
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                id="cred-new-email"
                type="email"
                required
                autoComplete="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-xl border border-stone-700 bg-stone-900/90 py-2.5 pl-10 pr-4 text-sm text-stone-100 placeholder-stone-500 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cred-current-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-300"
            >
              Senha atual *
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                id="cred-current-password"
                type={showCurrentPwd ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Introduza a senha atual"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/90 py-2.5 pl-10 pr-10 text-sm text-stone-100 placeholder-stone-500 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPwd((prev) => !prev)}
                aria-label={showCurrentPwd ? 'Ocultar senha atual' : 'Mostrar senha atual'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition hover:text-stone-200"
              >
                {showCurrentPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="border-t border-stone-800 pt-3">
            <label
              htmlFor="cred-new-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-300"
            >
              Nova senha <span className="font-normal lowercase text-stone-500">(opcional se alterar só o e-mail)</span>
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                id="cred-new-password"
                type={showNewPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/90 py-2.5 pl-10 pr-10 text-sm text-stone-100 placeholder-stone-500 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
              <button
                type="button"
                onClick={() => setShowNewPwd((prev) => !prev)}
                aria-label={showNewPwd ? 'Ocultar nova senha' : 'Mostrar nova senha'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition hover:text-stone-200"
              >
                {showNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="cred-confirm-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-300"
            >
              Confirmar nova senha
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                id="cred-confirm-password"
                type={showNewPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
                className="w-full rounded-xl border border-stone-700 bg-stone-900/90 py-2.5 pl-10 pr-4 text-sm text-stone-100 placeholder-stone-500 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-700 px-4 py-2.5 text-sm font-semibold text-stone-300 transition hover:bg-stone-800"
            >
              {pendingNotice ? 'Fechar' : 'Cancelar'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-stone-950 transition hover:bg-amber-400 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>A atualizar...</span>
                </>
              ) : (
                <span>Guardar Credenciais</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
