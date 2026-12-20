import { createClient } from '@supabase/supabase-js';
import { SEED_MENU_ITEMS } from '../data/seedMenu';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Indica se as variáveis de ambiente reais do Supabase estão configuradas.
 * Quando não estiverem (ex: primeiro arranque local), a app funciona em Modo Demonstração
 * com persistência em localStorage usando o cardápio completo da 4E&F, Lda.
 */
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('seu-projeto.supabase.co') &&
    !supabaseAnonKey.includes('sua-chave-publica')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// --- Suporte transparente ao Modo Demonstração (localStorage) ---
const DEMO_STORAGE_KEY = '4ef_demo_menu_items_v1';
const DEMO_SESSION_KEY = '4ef_demo_session_v1';
const DEMO_CREDENTIALS_KEY = '4ef_demo_credentials_v1';
const DEFAULT_DEMO_CREDENTIALS = {
  email: 'gerencia@4ef.ao',
  password: 'demo1234',
};

function readDemoCredentials() {
  try {
    const raw = localStorage.getItem(DEMO_CREDENTIALS_KEY);
    if (!raw) return { ...DEFAULT_DEMO_CREDENTIALS };
    const parsed = JSON.parse(raw);
    return {
      email: parsed?.email ? String(parsed.email) : DEFAULT_DEMO_CREDENTIALS.email,
      password: parsed?.password ? String(parsed.password) : DEFAULT_DEMO_CREDENTIALS.password,
    };
  } catch {
    return { ...DEFAULT_DEMO_CREDENTIALS };
  }
}

function translateAuthError(message) {
  const msg = String(message || '');
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos. Verifique as suas credenciais.';
  }
  if (lower.includes('at least 6 characters') || lower.includes('password should be at least')) {
    return 'A nova senha deve ter pelo menos 6 caracteres.';
  }
  if (lower.includes('different from the old password')) {
    return 'A nova senha deve ser diferente da senha atual.';
  }
  if (lower.includes('already been registered') || lower.includes('already exists')) {
    return 'Este endereço de e-mail já está associado a outra conta.';
  }
  if (lower.includes('rate limit')) {
    return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid format')) {
    return 'Introduza um endereço de e-mail válido.';
  }
  return msg || 'Não foi possível atualizar as credenciais.';
}

function readDemoItems() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(SEED_MENU_ITEMS));
      return [...SEED_MENU_ITEMS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SEED_MENU_ITEMS];
  } catch {
    return [...SEED_MENU_ITEMS];
  }
}

function writeDemoItems(items) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(items));
}

/**
 * Serviço de Autenticação (Supabase Auth + fallback de demonstração)
 */
export const authService = {
  getDemoLoginEmail() {
    if (isSupabaseConfigured) return '';
    return readDemoCredentials().email;
  },

  hasCustomDemoCredentials() {
    if (isSupabaseConfigured) return false;
    try {
      return Boolean(localStorage.getItem(DEMO_CREDENTIALS_KEY));
    } catch {
      return false;
    }
  },

  async getSession() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data.session;
    }

    const demoSession = localStorage.getItem(DEMO_SESSION_KEY);
    return demoSession ? JSON.parse(demoSession) : null;
  },

  async signInWithPassword(email, password) {
    const cleanEmail = String(email || '').trim();
    const cleanPassword = String(password || '');

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });
      if (error) throw new Error(translateAuthError(error.message));
      return data.session;
    }

    // Em modo demonstração, valida quando já foram definidas credenciais personalizadas ou padrão
    if (!cleanEmail || !cleanPassword) {
      throw new Error('Introduza o e-mail e a senha para entrar.');
    }

    const hasCustom = this.hasCustomDemoCredentials();
    if (hasCustom) {
      const saved = readDemoCredentials();
      if (
        cleanEmail.toLowerCase() !== saved.email.toLowerCase() ||
        cleanPassword !== saved.password
      ) {
        throw new Error('E-mail ou senha incorretos. Verifique as suas credenciais.');
      }
    } else {
      localStorage.setItem(
        DEMO_CREDENTIALS_KEY,
        JSON.stringify({ email: cleanEmail, password: cleanPassword })
      );
    }

    const fakeSession = {
      user: { email: cleanEmail, role: 'authenticated' },
      demo: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(fakeSession));
    return fakeSession;
  },

  async updateCredentials({ currentPassword, newEmail, newPassword }) {
    const cleanCurrentPassword = String(currentPassword || '');
    const cleanNewEmail = String(newEmail || '').trim();
    const cleanNewPassword = String(newPassword || '');

    if (!cleanCurrentPassword) {
      throw new Error('Introduza a sua senha atual para confirmar a alteração.');
    }

    if (cleanNewPassword && cleanNewPassword.length < 6) {
      throw new Error('A nova senha deve ter pelo menos 6 caracteres.');
    }

    if (cleanNewEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanNewEmail)) {
      throw new Error('Introduza um endereço de e-mail válido.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      const currentEmail = sessionData?.session?.user?.email;
      if (sessionErr || !currentEmail) {
        throw new Error('Sessão expirada. Inicie sessão novamente.');
      }

      const emailChanged =
        Boolean(cleanNewEmail) &&
        cleanNewEmail.toLowerCase() !== currentEmail.toLowerCase();
      const passwordChanged = Boolean(cleanNewPassword);

      if (!emailChanged && !passwordChanged) {
        throw new Error('Altere o e-mail ou introduza uma nova senha diferente da atual.');
      }

      const { error: reauthErr } = await supabase.auth.signInWithPassword({
        email: currentEmail,
        password: cleanCurrentPassword,
      });
      if (reauthErr) {
        throw new Error('A senha atual está incorreta.');
      }

      const updates = {};
      if (emailChanged) updates.email = cleanNewEmail;
      if (passwordChanged) updates.password = cleanNewPassword;

      const emailRedirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;

      const { data, error } = await supabase.auth.updateUser(
        updates,
        emailRedirectTo ? { emailRedirectTo } : undefined
      );
      if (error) {
        throw new Error(translateAuthError(error.message));
      }

      const updatedUser = data?.user;
      const confirmedEmail = updatedUser?.email || currentEmail;
      const pendingEmail =
        updatedUser?.new_email &&
        updatedUser.new_email.toLowerCase() !== confirmedEmail.toLowerCase()
          ? updatedUser.new_email
          : emailChanged && confirmedEmail.toLowerCase() !== cleanNewEmail.toLowerCase()
            ? cleanNewEmail
            : null;

      return {
        email: confirmedEmail,
        pendingEmail,
        passwordUpdated: passwordChanged,
        emailUpdated: emailChanged && !pendingEmail,
      };
    }

    // Fallback local (Modo Demonstração)
    const rawSession = localStorage.getItem(DEMO_SESSION_KEY);
    const parsedSession = rawSession ? JSON.parse(rawSession) : null;
    const saved = readDemoCredentials();
    const currentEmail = parsedSession?.user?.email || saved.email;

    if (cleanCurrentPassword !== saved.password) {
      throw new Error('A senha atual está incorreta.');
    }

    const emailChanged =
      Boolean(cleanNewEmail) &&
      cleanNewEmail.toLowerCase() !== currentEmail.toLowerCase();
    const passwordChanged = Boolean(cleanNewPassword);

    if (!emailChanged && !passwordChanged) {
      throw new Error('Altere o e-mail ou introduza uma nova senha diferente da atual.');
    }

    const nextCreds = {
      email: emailChanged ? cleanNewEmail : currentEmail,
      password: passwordChanged ? cleanNewPassword : saved.password,
    };
    localStorage.setItem(DEMO_CREDENTIALS_KEY, JSON.stringify(nextCreds));

    const nextSession = {
      user: { email: nextCreds.email, role: 'authenticated' },
      demo: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(nextSession));

    return {
      email: nextCreds.email,
      pendingEmail: null,
      passwordUpdated: passwordChanged,
      emailUpdated: emailChanged,
    };
  },

  async signOut() {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return;
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
  },

  onAuthStateChange(callback) {
    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        callback(session);
      });
      return () => subscription.unsubscribe();
    }
    return () => {};
  },
};

/**
 * Serviço CRUD da tabela `menu_items`
 */
export const menuService = {
  /**
   * Lista todos os itens (ou apenas os disponíveis para o menu público)
   */
  async listItems({ onlyAvailable = false } = {}) {
    if (isSupabaseConfigured && supabase) {
      let query = supabase
        .from('menu_items')
        .select('*')
        .order('categoria', { ascending: true })
        .order('nome', { ascending: true });

      if (onlyAvailable) {
        query = query.eq('disponivel', true);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }

    const items = readDemoItems();
    return onlyAvailable ? items.filter((item) => item.disponivel) : items;
  },

  /**
   * Cria um novo item no menu
   */
  async createItem(payload) {
    const cleanPayload = {
      nome: payload.nome.trim(),
      descricao: payload.descricao?.trim() || null,
      preco: Number(payload.preco),
      categoria: payload.categoria.trim(),
      imagem_url: payload.imagem_url?.trim() || null,
      prato_do_dia: Boolean(payload.prato_do_dia),
      disponivel: payload.disponivel !== false,
    };

    if (isSupabaseConfigured && supabase) {
      // Se o novo item for marcado como Prato do Dia, desativar os restantes primeiro
      if (cleanPayload.prato_do_dia) {
        const { error: resetErr } = await supabase
          .from('menu_items')
          .update({ prato_do_dia: false })
          .eq('prato_do_dia', true);
        if (resetErr) throw resetErr;
      }

      const { data, error } = await supabase
        .from('menu_items')
        .insert([cleanPayload])
        .select()
        .single();

      if (error) throw error;
      return data;
    }

    const items = readDemoItems();
    const nextId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
    const updatedBase = cleanPayload.prato_do_dia
      ? items.map((item) => ({ ...item, prato_do_dia: false }))
      : items;

    const newItem = {
      id: nextId,
      created_at: new Date().toISOString(),
      ...cleanPayload,
    };
    writeDemoItems([newItem, ...updatedBase]);
    return newItem;
  },

  /**
   * Atualiza os dados de um item existente
   */
  async updateItem(id, payload) {
    const cleanPayload = {
      nome: payload.nome.trim(),
      descricao: payload.descricao?.trim() || null,
      preco: Number(payload.preco),
      categoria: payload.categoria.trim(),
      imagem_url: payload.imagem_url?.trim() || null,
      prato_do_dia: Boolean(payload.prato_do_dia),
      disponivel: Boolean(payload.disponivel),
    };

    if (isSupabaseConfigured && supabase) {
      if (cleanPayload.prato_do_dia) {
        const { error: resetErr } = await supabase
          .from('menu_items')
          .update({ prato_do_dia: false })
          .neq('id', id)
          .eq('prato_do_dia', true);
        if (resetErr) throw resetErr;
      }

      const { data, error } = await supabase
        .from('menu_items')
        .update(cleanPayload)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    }

    const items = readDemoItems();
    const updated = items.map((item) => {
      if (item.id === id) {
        return { ...item, ...cleanPayload };
      }
      if (cleanPayload.prato_do_dia && item.prato_do_dia) {
        return { ...item, prato_do_dia: false };
      }
      return item;
    });
    writeDemoItems(updated);
    return updated.find((item) => item.id === id);
  },

  /**
   * Toggle exclusivo do Prato do Dia:
   * - Se enable = true: desativa todos os outros pratos do dia e ativa o escolhido (garantindo disponibilidade).
   * - Se enable = false: desativa o prato escolhido (permitindo ficar sem prato do dia).
   */
  async setPratoDoDia(id, enable) {
    if (isSupabaseConfigured && supabase) {
      if (enable) {
        const { error: resetErr } = await supabase
          .from('menu_items')
          .update({ prato_do_dia: false })
          .eq('prato_do_dia', true);
        if (resetErr) throw resetErr;

        const { error: activateErr } = await supabase
          .from('menu_items')
          .update({ prato_do_dia: true, disponivel: true })
          .eq('id', id);
        if (activateErr) throw activateErr;
      } else {
        const { error: disableErr } = await supabase
          .from('menu_items')
          .update({ prato_do_dia: false })
          .eq('id', id);
        if (disableErr) throw disableErr;
      }
      return;
    }

    const items = readDemoItems();
    const updated = items.map((item) => {
      if (enable) {
        if (item.id === id) {
          return { ...item, prato_do_dia: true, disponivel: true };
        }
        return item.prato_do_dia ? { ...item, prato_do_dia: false } : item;
      }
      return item.id === id ? { ...item, prato_do_dia: false } : item;
    });
    writeDemoItems(updated);
  },

  /**
   * Controlo rápido de stock (Ativo / Esgotado)
   */
  async toggleDisponibilidade(id, disponivel) {
    if (isSupabaseConfigured && supabase) {
      const updates = disponivel
        ? { disponivel: true }
        : { disponivel: false, prato_do_dia: false };

      const { error } = await supabase
        .from('menu_items')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
      return;
    }

    const items = readDemoItems();
    const updated = items.map((item) => {
      if (item.id !== id) return item;
      return disponivel
        ? { ...item, disponivel: true }
        : { ...item, disponivel: false, prato_do_dia: false };
    });
    writeDemoItems(updated);
  },

  /**
   * Exclui permanentemente um item do cardápio
   */
  async deleteItem(id) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('menu_items').delete().eq('id', id);
      if (error) throw error;
      return;
    }

    const items = readDemoItems().filter((item) => item.id !== id);
    writeDemoItems(items);
  },

  /**
   * Restaura o cardápio inicial (disponível apenas em modo demonstração)
   */
  resetDemoData() {
    if (!isSupabaseConfigured) {
      writeDemoItems(SEED_MENU_ITEMS);
    }
  },

  /**
   * Subscreve atualizações em tempo real do cardápio (Supabase Realtime ou localStorage entre abas)
   */
  subscribeToChanges(onChange) {
    if (isSupabaseConfigured && supabase) {
      const channel = supabase
        .channel('menu_items_live_sync')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'menu_items' },
          () => onChange()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }

    const handleStorage = (event) => {
      if (event.key === DEMO_STORAGE_KEY) {
        onChange();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  },
};
