import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Flame,
  KeyRound,
  LayoutList,
  Loader2,
  LogOut,
  Megaphone,
  MonitorPlay,
  Music2,
  Pencil,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  Search,
  Trash2,
  Tv,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import AdminAnnouncementsPanel from '../components/admin/AdminAnnouncementsPanel';
import AdminCredentialsModal from '../components/AdminCredentialsModal';
import AdminItemModal from '../components/AdminItemModal';
import AdminMusicPanel from '../components/admin/AdminMusicPanel';
import AdminTvSettingsPanel from '../components/admin/AdminTvSettingsPanel';
import QRCodeModal from '../components/QRCodeModal';
import useYouTubeMusic from '../hooks/useYouTubeMusic';
import { authService, isSupabaseConfigured, menuService } from '../lib/supabaseClient';
import { formatKwanza, MENU_CATEGORIES, RESTAURANT_INFO } from '../lib/formatters';
import {
  pickSyncScene,
  TV_SCENE_STORAGE_KEY,
  TV_SETTINGS_STORAGE_KEY,
  tvSyncService,
} from '../lib/tvSyncService';
import {
  buildAllTvLayoutData,
  DEFAULT_TV_SETTINGS,
  loadSavedTvSettings,
  normalizeTvSettings,
  TV_INITIAL_SCENE,
} from '../lib/tvThemes';

const ADMIN_TABS = [
  { id: 'tv', label: 'Configurações da TV' },
  { id: 'ads', label: 'Anúncios' },
  { id: 'menu', label: 'Cardápio & Stock' },
  { id: 'music', label: 'Música & YouTube' },
];

const LAYOUT_LABELS = {
  grid: 'Grelha 3×3',
  vitrine: 'Vitrine Dupla',
  cinema: 'Cinema',
};

function loadInitialAdminScene() {
  if (typeof window === 'undefined') return { ...TV_INITIAL_SCENE };
  try {
    const raw = window.sessionStorage.getItem(TV_SCENE_STORAGE_KEY);
    if (raw) {
      const clean = pickSyncScene(JSON.parse(raw));
      if (clean) return { ...clean, isPlaying: true };
    }
  } catch {
    // Ignora erro de sessionStorage
  }
  return { ...TV_INITIAL_SCENE };
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [authChecking, setAuthChecking] = useState(true);
  const [userEmail, setUserEmail] = useState('');
  const [activeTab, setActiveTab] = useState('tv');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [stockFilter, setStockFilter] = useState('all'); // all | available | out

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [credentialsModalOpen, setCredentialsModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Estado sincronizado das TVs e Música YouTube (gerido exclusivamente no painel autenticado)
  const [tvSettings, setTvSettings] = useState(() =>
    loadSavedTvSettings(TV_SETTINGS_STORAGE_KEY)
  );
  const [tvScene, setTvScene] = useState(loadInitialAdminScene);
  const [syncStatus, setSyncStatus] = useState('local');
  const [leaderState, setLeaderState] = useState(() => tvSyncService.getLeaderState());

  const handlePublishPlaylist = useCallback((nextMusicState) => {
    tvSyncService.publishPlaylist(nextMusicState);
  }, []);

  const handlePublishMusicCommand = useCallback((command) => {
    tvSyncService.publishMusicCommand(command);
  }, []);

  const music = useYouTubeMusic({
    onSyncPublish: handlePublishPlaylist,
    onSyncCommand: handlePublishMusicCommand,
    attachPlayer: false,
  });

  const tvSettingsRef = useRef(tvSettings);
  tvSettingsRef.current = tvSettings;

  const tvSceneRef = useRef(tvScene);
  tvSceneRef.current = tvScene;

  const musicRef = useRef(music);
  musicRef.current = music;

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  }, []);

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      const data = await menuService.listItems({ onlyAvailable: false });
      setItems(data);
    } catch (err) {
      showToast(err?.message || 'Erro ao carregar os itens do menu.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // Verificação de sessão obrigatória
  useEffect(() => {
    let mounted = true;

    async function checkAuth() {
      try {
        const session = await authService.getSession();
        if (!mounted) return;
        if (!session) {
          navigate('/login', { replace: true });
          return;
        }
        setUserEmail(session.user?.email || 'Gerência');
        setAuthChecking(false);
        loadItems();
      } catch {
        if (mounted) navigate('/login', { replace: true });
      }
    }

    checkAuth();

    const unsubscribe = authService.onAuthStateChange((session) => {
      if (!session) {
        navigate('/login', { replace: true });
      } else if (session.user?.email) {
        setUserEmail(session.user.email);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [navigate, loadItems]);

  // Ligação passiva ao barramento de sincronização das TVs (apenas quando autenticado)
  useEffect(() => {
    if (authChecking) return undefined;
    return tvSyncService.subscribe(
      {
        onSettingsChange: (remoteSettings) => {
          const merged = normalizeTvSettings(remoteSettings, DEFAULT_TV_SETTINGS);
          tvSettingsRef.current = merged;
          setTvSettings(merged);
        },
        onSceneChange: (remoteScene) => {
          const mergedScene = {
            ...TV_INITIAL_SCENE,
            ...remoteScene,
          };
          tvSceneRef.current = mergedScene;
          setTvScene(mergedScene);
        },
        onPlaylistChange: (remotePlaylist) => {
          musicRef.current.applyRemotePlaylist(remotePlaylist);
        },
        onMusicProgress: (progress) => {
          musicRef.current.applyRemoteProgress(progress);
        },
        getSnapshot: () => ({
          settings: tvSettingsRef.current,
          scene: tvSceneRef.current,
          music: {
            tracks: musicRef.current.tracks,
            activeTrackId: musicRef.current.activeTrack?.id,
            ytPlaylistIndex: musicRef.current.ytPlaylistIndex,
            isShuffled: musicRef.current.isShuffled,
            wantAutoPlay: musicRef.current.wantAutoPlay,
            volume: musicRef.current.volume,
            isMuted: musicRef.current.isMuted,
          },
        }),
        onStatusChange: (status) => {
          setSyncStatus(status);
        },
        onLeaderChange: (nextLeader) => {
          setLeaderState(nextLeader);
        },
      },
      { passive: true }
    );
  }, [authChecking]);

  const categories = useMemo(() => {
    const present = new Set(items.map((item) => item.categoria).filter(Boolean));
    const ordered = MENU_CATEGORIES.filter((cat) => present.has(cat));
    const extras = Array.from(present).filter((cat) => !MENU_CATEGORIES.includes(cat));
    return ['Todas', ...ordered, ...extras];
  }, [items]);

  const tvLayoutData = useMemo(
    () => buildAllTvLayoutData(items, tvSettings),
    [items, tvSettings]
  );

  const currentColorCategory = useMemo(() => {
    const { layout } = tvSettings;
    if (layout === 'cinema') {
      const idx =
        tvLayoutData.cinemaItems.length > 0
          ? tvScene.cinemaFlatIndex % tvLayoutData.cinemaItems.length
          : 0;
      const item = tvLayoutData.cinemaItems[idx] || tvLayoutData.cinemaItems[0];
      return item?.prato_do_dia ? 'Prato do Dia' : item?.categoria || 'Pratos Principais';
    }
    if (layout === 'grid') {
      const slide =
        tvLayoutData.gridSlides[tvScene.gridSlideIndex] || tvLayoutData.gridSlides[0];
      return slide?.leadCategory || 'Pratos Principais';
    }
    return 'Pratos Principais';
  }, [tvSettings, tvLayoutData, tvScene.cinemaFlatIndex, tvScene.gridSlideIndex]);

  const updateTvScene = useCallback((updater) => {
    const prev = tvSceneRef.current;
    const patch = typeof updater === 'function' ? updater(prev) : updater;
    if (!patch || typeof patch !== 'object') return prev;
    const next = { ...prev, ...patch };
    tvSceneRef.current = next;
    setTvScene(next);
    try {
      window.sessionStorage.setItem(TV_SCENE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignora erro de sessionStorage
    }
    tvSyncService.publishScene(next);
    return next;
  }, []);

  const updateTvSettings = useCallback((patch, scenePatch = null) => {
    const next = normalizeTvSettings({ ...tvSettingsRef.current, ...patch });
    tvSettingsRef.current = next;
    setTvSettings(next);
    try {
      localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignora erro de persistência
    }

    let derivedScenePatch = scenePatch;
    if (!derivedScenePatch && ('enabledCategories' in patch || 'showFestiveSlide' in patch)) {
      const curr = tvSceneRef.current;
      if ('enabledCategories' in patch) {
        derivedScenePatch = {
          slideIndex: 0,
          activeItemIndex: 0,
          cinemaFlatIndex: 0,
          gridSlideIndex: 0,
          manualTick: curr.manualTick + 1,
        };
      } else {
        derivedScenePatch = { manualTick: curr.manualTick + 1 };
      }
    }

    if (derivedScenePatch) {
      const nextScene = { ...tvSceneRef.current, ...derivedScenePatch };
      tvSceneRef.current = nextScene;
      setTvScene(nextScene);
      try {
        window.sessionStorage.setItem(TV_SCENE_STORAGE_KEY, JSON.stringify(nextScene));
      } catch {
        // Ignora
      }
      tvSyncService.publishSettings(next, { scene: nextScene });
    } else {
      tvSyncService.publishSettings(next);
    }
  }, []);

  const handleTvStepSlide = useCallback(
    (direction) => {
      const curr = tvSceneRef.current;
      const layout = tvSettingsRef.current.layout;
      const tick = curr.manualTick + 1;

      if (layout === 'cinema') {
        const total = tvLayoutData.totalCinemaSteps;
        if (total === 0) return;
        updateTvScene({
          cinemaFlatIndex: (curr.cinemaFlatIndex + direction + total) % total,
          manualTick: tick,
        });
        return;
      }

      if (layout === 'grid') {
        const total = tvLayoutData.totalGridSteps;
        if (total === 0) return;
        updateTvScene({
          gridSlideIndex: (curr.gridSlideIndex + direction + total) % total,
          manualTick: tick,
        });
        return;
      }

      const total = tvLayoutData.slides.length;
      if (total === 0) return;
      const safeIdx = Math.min(curr.slideIndex, total - 1);
      updateTvScene({
        slideIndex: (safeIdx + direction + total) % total,
        activeItemIndex: 0,
        manualTick: tick,
      });
    },
    [tvLayoutData, updateTvScene]
  );

  const handleToggleTvColorLock = useCallback(() => {
    if (!tvSettingsRef.current.autoColorChange || tvSettingsRef.current.lockedColorCategory) {
      updateTvSettings({ autoColorChange: true, lockedColorCategory: null });
    } else {
      updateTvSettings({
        autoColorChange: true,
        lockedColorCategory: currentColorCategory,
      });
    }
  }, [currentColorCategory, updateTvSettings]);

  const handlePreviewFestiveOnTvs = useCallback(
    (targetAnnouncementId = null) => {
      const curr = tvSceneRef.current;
      const layout = tvSettingsRef.current.layout;
      let scenePatch = { manualTick: curr.manualTick + 1 };

      if (layout === 'cinema' && tvLayoutData.cinemaItems.length > 0) {
        scenePatch = {
          cinemaFlatIndex: tvLayoutData.cinemaItems.length,
          manualTick: curr.manualTick + 1,
        };
      } else if (layout === 'grid' && tvLayoutData.gridSlides.length > 0) {
        scenePatch = {
          gridSlideIndex: tvLayoutData.gridSlides.length,
          manualTick: curr.manualTick + 1,
        };
      } else if (tvLayoutData.baseSlides.length > 0) {
        scenePatch = {
          slideIndex: tvLayoutData.baseSlides.length,
          activeItemIndex: 0,
          manualTick: curr.manualTick + 1,
        };
      }

      const patch = { showFestiveSlide: true };
      if (typeof targetAnnouncementId === 'string' && targetAnnouncementId.trim()) {
        patch.activeAnnouncementId = targetAnnouncementId.trim();
      }
      updateTvSettings(patch, scenePatch);
      showToast('Poste de anúncio exibido nas TVs!');
    },
    [tvLayoutData, updateTvSettings, showToast]
  );

  const handleResetTvDefaults = useCallback(() => {
    updateTvSettings(
      { ...DEFAULT_TV_SETTINGS },
      { ...TV_INITIAL_SCENE, manualTick: tvSceneRef.current.manualTick + 1 }
    );
    showToast('Configurações padrão das TVs restauradas!');
  }, [updateTvSettings, showToast]);

  const pratoDoDiaAtual = useMemo(
    () => items.find((item) => item.prato_do_dia && item.disponivel) || null,
    [items]
  );

  const stats = useMemo(() => {
    const total = items.length;
    const disponiveis = items.filter((item) => item.disponivel).length;
    const esgotados = total - disponiveis;
    return { total, disponiveis, esgotados };
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Todas' || item.categoria === selectedCategory;
      const matchesSearch =
        !query ||
        item.nome.toLowerCase().includes(query) ||
        (item.descricao || '').toLowerCase().includes(query);
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'available' && item.disponivel) ||
        (stockFilter === 'out' && !item.disponivel);

      return matchesCategory && matchesSearch && matchesStock;
    });
  }, [items, selectedCategory, searchTerm, stockFilter]);

  // Toggle exclusivo do Prato do Dia
  const handleTogglePratoDoDia = async (item) => {
    const nextState = !item.prato_do_dia;
    try {
      setBusyId(item.id);
      await menuService.setPratoDoDia(item.id, nextState);
      tvSyncService.publishMenuRefresh();
      await loadItems();
      showToast(
        nextState
          ? `"${item.nome}" definido como Prato do Dia!`
          : `"${item.nome}" removido do destaque Prato do Dia.`
      );
    } catch (err) {
      showToast(err?.message || 'Erro ao atualizar Prato do Dia.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  // Controlo rápido de stock (Ativo / Esgotado)
  const handleToggleStock = async (item) => {
    const nextDisponivel = !item.disponivel;
    try {
      setBusyId(item.id);
      await menuService.toggleDisponibilidade(item.id, nextDisponivel);
      tvSyncService.publishMenuRefresh();
      await loadItems();
      showToast(
        nextDisponivel
          ? `"${item.nome}" voltou a ficar disponível no menu.`
          : `"${item.nome}" marcado como Esgotado (oculto no menu).`
      );
    } catch (err) {
      showToast(err?.message || 'Erro ao atualizar stock.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  // Criar ou editar item
  const handleSaveItem = async (payload) => {
    if (editingItem) {
      await menuService.updateItem(editingItem.id, payload);
      showToast(`"${payload.nome}" atualizado com sucesso!`);
    } else {
      await menuService.createItem(payload);
      showToast(`"${payload.nome}" adicionado ao cardápio!`);
    }
    tvSyncService.publishMenuRefresh();
    await loadItems();
  };

  // Excluir item
  const handleDeleteItem = async (item) => {
    const confirmed = window.confirm(
      `Tem a certeza que deseja excluir permanentemente "${item.nome}" do cardápio?`
    );
    if (!confirmed) return;

    try {
      setBusyId(item.id);
      await menuService.deleteItem(item.id);
      tvSyncService.publishMenuRefresh();
      await loadItems();
      showToast(`"${item.nome}" excluído do cardápio.`);
    } catch (err) {
      showToast(err?.message || 'Erro ao excluir item.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    await authService.signOut();
    navigate('/login', { replace: true });
  };

  const handleResetDemo = async () => {
    menuService.resetDemoData();
    tvSyncService.publishMenuRefresh();
    await loadItems();
    showToast('Cardápio inicial restaurado.');
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-chalkboard text-stone-300">
        <Loader2 className="h-7 w-7 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-chalkboard pb-16 text-stone-100">
      {/* Toast de confirmação */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-2xl ${
            toast.type === 'error'
              ? 'border-red-500/40 bg-red-950/95 text-red-100'
              : 'border-emerald-500/40 bg-[#16271d]/95 text-emerald-100'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Cabeçalho Administrativo Organizado */}
      <header className="sticky top-0 z-30 border-b border-amber-500/20 bg-[#1a0b0a]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E5383B] to-[#F59E0B] text-white shadow-md">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-stone-50 sm:text-lg">
                  Gestão {RESTAURANT_INFO.shortName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    syncStatus === 'connected'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  <Radio className="h-2.5 w-2.5" />
                  <span>{syncStatus === 'connected' ? 'TVs Online' : 'Sync Local'}</span>
                </span>
                {!isSupabaseConfigured && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Demo
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-400">{userEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-gradient-to-r from-[#E5383B]/20 to-[#F59E0B]/20 px-3 py-2 text-xs font-bold text-amber-200 transition hover:brightness-125 sm:text-sm"
            >
              <Tv className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">Abrir Ecrã TV</span>
            </Link>

            <Link
              to="/lista"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-300 sm:text-sm"
            >
              <LayoutList className="h-4 w-4" />
              <span className="hidden sm:inline">Menu Lista</span>
            </Link>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20 sm:text-sm"
            >
              <QrCode className="h-4 w-4" />
              <span>QR Code</span>
            </button>

            <button
              type="button"
              onClick={() => setCredentialsModalOpen(true)}
              title="Alterar e-mail ou senha de acesso"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-xs font-semibold text-stone-200 transition hover:border-amber-500/50 hover:text-amber-300 sm:text-sm"
            >
              <KeyRound className="h-4 w-4 text-amber-400" />
              <span className="hidden md:inline">Credenciais</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Terminar Sessão"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-stone-900/60 px-3 py-2 text-xs font-semibold text-stone-400 transition hover:border-red-500/40 hover:text-red-300 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Barra de Navegação por Secções da Área Administrativa */}
        <div className="mx-auto max-w-6xl border-t border-stone-800/70 px-4 py-2.5 sm:px-6">
          <nav
            role="tablist"
            aria-label="Secções da área administrativa"
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              {ADMIN_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'border-amber-400 bg-amber-400 text-stone-950 shadow-md'
                        : 'border-stone-800 bg-stone-900/70 text-stone-300 hover:border-stone-600 hover:text-white'
                    }`}
                  >
                    {tab.id === 'menu' && <UtensilsCrossed className="h-4 w-4" />}
                    {tab.id === 'tv' && <MonitorPlay className="h-4 w-4" />}
                    {tab.id === 'ads' && <Megaphone className="h-4 w-4" />}
                    {tab.id === 'music' && <Music2 className="h-4 w-4" />}
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                        active ? 'bg-stone-950/15 text-stone-950' : 'bg-black/40 text-stone-300'
                      }`}
                    >
                      {tab.id === 'menu'
                        ? stats.total
                        : tab.id === 'tv'
                          ? LAYOUT_LABELS[tvSettings.layout] || 'TV'
                          : tab.id === 'ads'
                            ? tvSettings.showFestiveSlide === false
                              ? 'Oculto'
                              : tvSettings.activeAnnouncementId &&
                                  tvSettings.activeAnnouncementId !== 'natal'
                                ? (tvSettings.announcements || []).find(
                                    (a) => a.id === tvSettings.activeAnnouncementId
                                  )?.tag || 'Anúncio'
                                : 'Natal'
                            : music.wantAutoPlay
                              ? 'A tocar'
                              : 'Pausa'}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'menu' && (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setItemModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-stone-950 shadow-md shadow-amber-900/30 transition hover:bg-amber-400 sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Novo Item</span>
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {activeTab === 'tv' ? (
          <AdminTvSettingsPanel
            settings={tvSettings}
            scene={tvScene}
            syncStatus={syncStatus}
            peerCount={leaderState.peerCount}
            allCategories={tvLayoutData.allAvailableCategories}
            currentColorCategory={currentColorCategory}
            onUpdateSettings={updateTvSettings}
            onTogglePlay={() => updateTvScene((prev) => ({ isPlaying: !prev.isPlaying }))}
            onPrevSlide={() => handleTvStepSlide(-1)}
            onNextSlide={() => handleTvStepSlide(1)}
            onToggleColorLock={handleToggleTvColorLock}
            onPreviewFestive={() => handlePreviewFestiveOnTvs()}
            onOpenAnnouncementsTab={() => setActiveTab('ads')}
            onResetDefaults={handleResetTvDefaults}
          />
        ) : activeTab === 'ads' ? (
          <AdminAnnouncementsPanel
            settings={tvSettings}
            syncStatus={syncStatus}
            peerCount={leaderState.peerCount}
            onUpdateSettings={updateTvSettings}
            onPreviewActiveAd={(adId) => handlePreviewFestiveOnTvs(adId)}
            onToast={showToast}
          />
        ) : activeTab === 'music' ? (
          <AdminMusicPanel
            music={music}
            syncStatus={syncStatus}
            peerCount={leaderState.peerCount}
          />
        ) : (
          <>
            {/* Cartões de Resumo do Cardápio */}
            <section className="grid gap-3.5 sm:grid-cols-3">
              {/* Prato do Dia atual */}
              <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-br from-[#231d15] to-[#1a1f1c] p-4 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-600/20 text-red-400 ring-1 ring-red-500/30">
                      <Flame className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                        Prato do Dia Ativo
                      </span>
                      {pratoDoDiaAtual ? (
                        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5">
                          <h2 className="text-lg font-extrabold text-stone-50">
                            {pratoDoDiaAtual.nome}
                          </h2>
                          <span className="text-sm font-bold text-amber-400">
                            {formatKwanza(pratoDoDiaAtual.preco)}
                          </span>
                        </div>
                      ) : (
                        <p className="mt-0.5 text-sm text-stone-400">
                          Nenhum prato marcado — a secção fica oculta no menu público.
                        </p>
                      )}
                    </div>
                  </div>

                  {pratoDoDiaAtual && (
                    <button
                      type="button"
                      disabled={busyId === pratoDoDiaAtual.id}
                      onClick={() => handleTogglePratoDoDia(pratoDoDiaAtual)}
                      className="rounded-xl border border-stone-700 bg-stone-900/70 px-3 py-1.5 text-xs font-semibold text-stone-300 transition hover:border-red-500/50 hover:text-red-300"
                    >
                      Desativar destaque
                    </button>
                  )}
                </div>
              </div>

              {/* Métricas de Stock */}
              <div className="flex items-center justify-around rounded-2xl border border-stone-800 bg-[#191f1b] p-4 text-center">
                <div>
                  <span className="block text-2xl font-extrabold text-stone-50">
                    {stats.total}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    Total
                  </span>
                </div>
                <div className="h-8 w-px bg-stone-800" />
                <div>
                  <span className="block text-2xl font-extrabold text-emerald-400">
                    {stats.disponiveis}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    Ativos
                  </span>
                </div>
                <div className="h-8 w-px bg-stone-800" />
                <div>
                  <span className="block text-2xl font-extrabold text-red-400">
                    {stats.esgotados}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    Esgotados
                  </span>
                </div>
              </div>
            </section>

            {/* Barra de Filtros */}
            <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-stone-800 bg-[#191f1b] p-4 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filtrar por nome do prato ou descrição..."
                  className="w-full rounded-xl border border-stone-700 bg-stone-900/80 py-2.5 pl-10 pr-9 text-sm text-stone-100 placeholder-stone-500 outline-none focus:border-amber-500"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-400 hover:text-stone-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  aria-label="Filtrar por categoria"
                  className="rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-500"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value)}
                  aria-label="Filtrar por disponibilidade"
                  className="rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-500"
                >
                  <option value="all">Todo o stock</option>
                  <option value="available">Apenas disponíveis</option>
                  <option value="out">Apenas esgotados</option>
                </select>

                {!isSupabaseConfigured && (
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    title="Restaurar cardápio inicial de demonstração"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2.5 text-xs font-semibold text-stone-300 transition hover:border-amber-500/50 hover:text-amber-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Repor Demo</span>
                  </button>
                )}
              </div>
            </section>

            {/* Lista de Itens */}
            <section className="mt-5">
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-stone-400">
                  <Loader2 className="h-7 w-7 animate-spin text-amber-500" />
                  <p className="text-sm">A carregar itens...</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-stone-800 bg-[#191f1b] p-12 text-center">
                  <p className="text-base font-bold text-stone-200">
                    Nenhum item encontrado com estes filtros.
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Ajuste a pesquisa ou adicione um novo item ao menu.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredItems.map((item) => {
                    const isBusy = busyId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col gap-4 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                          item.prato_do_dia
                            ? 'border-amber-500/50 bg-[#211d16]'
                            : item.disponivel
                              ? 'border-stone-800 bg-[#191f1b]'
                              : 'border-stone-800/70 bg-[#151816] opacity-75'
                        }`}
                      >
                        {/* Foto + Nome + Preço */}
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-amber-500/30 bg-stone-900">
                            {item.imagem_url ? (
                              <img
                                src={item.imagem_url}
                                alt={item.nome}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-stone-600">
                                <UtensilsCrossed className="h-6 w-6" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-base font-bold text-stone-100">
                                {item.nome}
                              </h3>
                              <span className="rounded-full border border-stone-700 bg-stone-900 px-2 py-0.5 text-[11px] font-medium text-stone-300">
                                {item.categoria}
                              </span>
                              {!item.disponivel && (
                                <span className="rounded-full bg-red-600/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                                  Esgotado
                                </span>
                              )}
                            </div>

                            {item.descricao && (
                              <p className="mt-0.5 line-clamp-1 text-xs text-stone-400">
                                {item.descricao}
                              </p>
                            )}

                            <p className="mt-1 text-sm font-extrabold text-amber-400">
                              {formatKwanza(item.preco)}
                            </p>
                          </div>
                        </div>

                        {/* Controlos rápidos: Prato do Dia, Stock, Editar, Excluir */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-800/80 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTogglePratoDoDia(item)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                              item.prato_do_dia
                                ? 'bg-red-600 text-white shadow-md shadow-red-950/40 hover:bg-red-500'
                                : 'border border-stone-700 bg-stone-900/80 text-stone-300 hover:border-amber-500/60 hover:text-amber-300'
                            }`}
                          >
                            <Flame
                              className={`h-3.5 w-3.5 ${
                                item.prato_do_dia ? 'fill-amber-300 text-amber-300' : ''
                              }`}
                            />
                            <span>
                              {item.prato_do_dia ? 'Prato do Dia' : 'Definir do Dia'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStock(item)}
                            aria-pressed={item.disponivel}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                              item.disponivel
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                                : 'border-stone-700 bg-stone-900 text-stone-400 hover:border-stone-600 hover:text-stone-200'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                item.disponivel ? 'bg-emerald-400' : 'bg-red-500'
                              }`}
                            />
                            <span>{item.disponivel ? 'Disponível' : 'Esgotado'}</span>
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setItemModalOpen(true);
                              }}
                              title="Editar item"
                              aria-label={`Editar ${item.nome}`}
                              className="rounded-xl border border-stone-700 bg-stone-900/80 p-2 text-stone-300 transition hover:border-amber-500/60 hover:text-amber-300"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteItem(item)}
                              title="Excluir item"
                              aria-label={`Excluir ${item.nome}`}
                              className="rounded-xl border border-stone-700 bg-stone-900/80 p-2 text-stone-400 transition hover:border-red-500/60 hover:bg-red-950/40 hover:text-red-300 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Modais */}
      <AdminItemModal
        isOpen={itemModalOpen}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        editingItem={editingItem}
        existingCategories={categories.filter((c) => c !== 'Todas')}
      />

      <QRCodeModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
      />

      <AdminCredentialsModal
        isOpen={credentialsModalOpen}
        onClose={() => setCredentialsModalOpen(false)}
        currentEmail={userEmail}
        onUpdated={(result) => {
          if (result?.email) {
            setUserEmail(result.email);
          }
          if (!result?.pendingEmail) {
            showToast(
              result?.passwordUpdated && result?.emailUpdated
                ? 'E-mail e senha atualizados com sucesso!'
                : result?.passwordUpdated
                  ? 'Senha de acesso atualizada com sucesso!'
                  : 'E-mail de acesso atualizado com sucesso!'
            );
          }
        }}
      />
    </div>
  );
}
