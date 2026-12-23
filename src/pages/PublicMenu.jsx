import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Clock,
  Coffee,
  CupSoda,
  Flame,
  Loader2,
  Lock,
  MapPin,
  Package,
  Phone,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PratoDoDiaCard from '../components/PratoDoDiaCard';
import MenuItemCard from '../components/MenuItemCard';
import GreenLeaf from '../components/GreenLeaf';
import { isSupabaseConfigured, menuService } from '../lib/supabaseClient';
import { MENU_CATEGORIES, RESTAURANT_INFO } from '../lib/formatters';

const DIAS_DA_SEMANA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

const CATEGORY_META = {
  'Pratos Principais': {
    Icon: UtensilsCrossed,
    subtitle: 'Cozinha tradicional e grelhados na brasa',
    accent: 'from-[#E5383B] to-[#F59E0B]',
  },
  'Pequeno Almoço': {
    Icon: Coffee,
    subtitle: 'Para começar o dia com sabor',
    accent: 'from-[#F59E0B] to-[#FBBF24]',
  },
  Aperitivos: {
    Icon: Flame,
    subtitle: 'Petiscos e entradas preparados na hora',
    accent: 'from-[#EA580C] to-[#F59E0B]',
  },
  Bebidas: {
    Icon: CupSoda,
    subtitle: 'Refrescos, cervejas, vinhos e doses',
    accent: 'from-[#0284C7] to-[#38BDF8]',
  },
  'Café & Chás': {
    Icon: Coffee,
    subtitle: 'Cafetaria e infusões quentes',
    accent: 'from-[#B45309] to-[#F59E0B]',
  },
  'Sumos Naturais': {
    Icon: CupSoda,
    subtitle: 'Sumos frescos do dia',
    accent: 'from-[#16A34A] to-[#4ADE80]',
  },
  Sobremesas: {
    Icon: Sparkles,
    subtitle: 'Doces e tentações da casa',
    accent: 'from-[#DB2777] to-[#F472B6]',
  },
  Diversos: {
    Icon: Package,
    subtitle: 'Embalagens, jogos e complementos',
    accent: 'from-[#D97706] to-[#FBBF24]',
  },
};

export default function PublicMenu() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchTerm, setSearchTerm] = useState('');

  const diaDaSemanaAtual = useMemo(() => {
    const hoje = new Date().getDay();
    return DIAS_DA_SEMANA[hoje] || 'hoje';
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchMenu() {
      try {
        setLoading(true);
        setError('');
        const data = await menuService.listItems({ onlyAvailable: true });
        if (active) setItems(data);
      } catch (err) {
        if (active) {
          setError(
            err?.message || 'Não foi possível carregar o menu neste momento.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchMenu();
    const unsubscribe = menuService.subscribeToChanges(fetchMenu);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const pratoDoDia = useMemo(
    () => items.find((item) => item.prato_do_dia && item.disponivel) || null,
    [items]
  );

  const categories = useMemo(() => {
    const present = new Set(items.map((item) => item.categoria).filter(Boolean));
    const ordered = MENU_CATEGORIES.filter((cat) => present.has(cat));
    const extras = Array.from(present).filter((cat) => !MENU_CATEGORIES.includes(cat));
    return ['Todos', ...ordered, ...extras];
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Todos' || item.categoria === selectedCategory;
      const matchesSearch =
        !query ||
        item.nome.toLowerCase().includes(query) ||
        (item.descricao || '').toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [items, selectedCategory, searchTerm]);

  const groupedItems = useMemo(() => {
    if (selectedCategory !== 'Todos') {
      return [{ category: selectedCategory, list: filteredItems }];
    }

    const groups = new Map();
    const orderList = categories.filter((c) => c !== 'Todos');
    orderList.forEach((cat) => groups.set(cat, []));

    filteredItems.forEach((item) => {
      if (!groups.has(item.categoria)) groups.set(item.categoria, []);
      groups.get(item.categoria).push(item);
    });

    return Array.from(groups.entries())
      .filter(([, list]) => list.length > 0)
      .map(([category, list]) => ({ category, list }));
  }, [filteredItems, selectedCategory, categories]);

  return (
    <div className="min-h-screen bg-restaurant-warm text-[#fff8f0]">
      <Navbar />

      <main className="relative mx-auto max-w-2xl px-4 pb-20 pt-5 sm:px-6 sm:pt-7">
        {/* Aviso de Modo Demonstração */}
        {!isSupabaseConfigured && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-[#2d120f]/85 px-4 py-2.5 text-xs text-amber-100 backdrop-blur">
            <span>
              <strong>Modo Demonstração:</strong> a exibir o cardápio local.
            </span>
            <Link
              to="/admin"
              className="font-bold text-amber-300 underline underline-offset-2 hover:text-amber-200"
            >
              Testar Painel Admin →
            </Link>
          </div>
        )}

        {/* Título com toque gastronómico caloroso e harmonioso */}
        <div className="mb-7 text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-300">
            {RESTAURANT_INFO.socialHandle || '4E&F, Lda'}
          </span>
          <h2 className="mt-1 font-sans text-3xl font-black uppercase tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] sm:text-5xl">
            Cardápio de
          </h2>
          <p className="bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-300 bg-clip-text font-sans text-2xl font-black capitalize tracking-tight text-transparent drop-shadow-md sm:text-4xl">
            {selectedCategory === 'Todos' ? diaDaSemanaAtual : selectedCategory}
          </p>
        </div>

        {/* Prato do Dia (mantido no topo) */}
        {!loading && !error && pratoDoDia && !searchTerm && (
          <div className="mb-9">
            <PratoDoDiaCard item={pratoDoDia} />
          </div>
        )}

        {/* Barra de Pesquisa + Abas de Categorias com cores vibrantes de restaurante */}
        <section className="sticky top-0 z-30 -mx-4 mb-8 border-b border-amber-500/20 bg-[#1d0908]/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
          <div className="relative mx-auto max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-300/70" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar prato, bebida ou café..."
              aria-label="Pesquisar no cardápio"
              className="w-full rounded-2xl border border-amber-500/25 bg-[#2d120f]/90 py-2.5 pl-10 pr-10 text-sm text-stone-100 placeholder-stone-400 outline-none transition focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Limpar pesquisa"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Botões das Abas em degradê vermelho paprika e âmbar */}
          <div
            className="no-scrollbar mx-auto mt-2.5 flex max-w-xl items-center gap-1.5 overflow-x-auto pb-0.5"
            role="tablist"
            aria-label="Categorias do menu"
          >
            {categories.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide transition sm:text-sm ${
                    active
                      ? 'bg-gradient-to-r from-[#E5383B] to-[#F59E0B] text-white shadow-md ring-1 ring-amber-200/40'
                      : 'border border-amber-500/20 bg-[#2a110e] text-[#ebd6c3] hover:border-amber-400/50 hover:text-amber-200'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </section>

        {/* Estados de carregamento / erro / vazio */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-amber-200/60">
            <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            <p className="text-sm font-medium">A carregar o cardápio...</p>
          </div>
        ) : error ? (
          <div className="mx-auto max-w-md rounded-2xl border border-red-500/40 bg-red-950/40 p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-red-400" />
            <h3 className="mt-3 text-base font-bold text-red-100">
              Erro ao carregar o menu
            </h3>
            <p className="mt-1 text-sm text-red-200/80">{error}</p>
          </div>
        ) : groupedItems.length === 0 ? (
          <div className="mx-auto max-w-md rounded-3xl border border-amber-900/40 bg-[#22130b]/90 p-10 text-center">
            <UtensilsCrossed className="mx-auto h-10 w-10 text-amber-400/60" />
            <h3 className="mt-4 text-lg font-bold text-white">
              Nenhum item encontrado
            </h3>
            <p className="mt-1 text-sm text-[#baa99b]">
              Tente outra pesquisa ou explore as categorias.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('Todos');
              }}
              className="mt-5 rounded-xl border border-amber-600/40 bg-[#2a170d] px-4 py-2 text-sm font-bold text-amber-300 shadow hover:bg-[#341d10]"
            >
              Ver todo o cardápio
            </button>
          </div>
        ) : (
          /* Listagem dos itens com transição em cartão grande por categoria */
          <div className="space-y-12 sm:space-y-14">
            {groupedItems.map(({ category, list }, groupIdx) => {
              const catMeta = CATEGORY_META[category] || {
                Icon: UtensilsCrossed,
                subtitle: 'Seleção da casa 4E&F, Lda',
                accent: 'from-[#E5383B] to-[#F59E0B]',
              };
              const CatIcon = catMeta.Icon;

              return (
                <section key={category} aria-label={category} className="relative scroll-mt-36">
                  {/* Cartão grande de transição de categoria */}
                  <div className="relative mb-5 overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#3e1410] via-[#270d0a] to-[#190807] p-5 shadow-xl shadow-black/65 sm:mb-6 sm:p-7">
                    <div
                      className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br ${catMeta.accent} opacity-20 blur-3xl`}
                      aria-hidden="true"
                    />
                    <div
                      className={`absolute inset-y-4 left-0 w-1.5 rounded-r-full bg-gradient-to-b ${catMeta.accent}`}
                      aria-hidden="true"
                    />

                    <div className="relative flex flex-wrap items-center justify-between gap-4 pl-2">
                      <div className="flex min-w-0 items-center gap-3.5 sm:gap-5">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${catMeta.accent} text-white shadow-lg ring-1 ring-white/25 sm:h-14 sm:w-14`}
                        >
                          <CatIcon className="h-6 w-6 sm:h-7 sm:w-7" />
                        </div>

                        <div className="min-w-0">
                          <span className="block text-[10px] font-extrabold uppercase tracking-[0.24em] text-amber-300/90 sm:text-xs">
                            {groupIdx > 0 && selectedCategory === 'Todos'
                              ? 'Nova Categoria'
                              : 'Categoria'}
                          </span>
                          <h3 className="mt-0.5 font-sans text-2xl font-black uppercase leading-tight tracking-tight text-white drop-shadow-sm sm:text-4xl">
                            {category}
                          </h3>
                          <p className="mt-0.5 text-xs font-medium text-[#ebd6c3]/90 sm:text-sm">
                            {catMeta.subtitle}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex shrink-0 items-center rounded-full border border-amber-300/35 bg-amber-400/15 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-amber-200 shadow-sm sm:text-sm">
                        {list.length} {list.length === 1 ? 'opção' : 'opções'}
                      </span>
                    </div>
                  </div>

                  {/* Lista em ziguezague alternado com respiro */}
                  <div className="divide-y divide-amber-500/10">
                    {list.map((item, index) => (
                      <MenuItemCard
                        key={item.id}
                        item={item}
                        align={index % 2 === 0 ? 'left' : 'right'}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* RODAPÉ: A MESA DE MADEIRA RÚSTICA E ACOLHEDORA */}
      <footer className="relative mt-12">
        <div className="bg-wood-tabletop relative px-4 pb-12 pt-10 sm:px-6 sm:pb-14">
          <div className="pointer-events-none absolute left-6 top-3 hidden sm:block">
            <GreenLeaf className="h-9 w-9" rotate={-45} />
          </div>
          <div className="pointer-events-none absolute right-8 top-4">
            <GreenLeaf className="h-11 w-11" rotate={35} />
          </div>

          <div className="mx-auto max-w-xl">
            {/* Placa marfim com tipografia quente e nítida */}
            <div className="relative rounded-3xl border border-[#ded0c1] bg-[#fbf7f2] p-5 text-center text-[#22130a] shadow-2xl shadow-black/80 sm:p-6">
              <div className="absolute -right-2 -top-3">
                <GreenLeaf className="h-7 w-7" rotate={20} />
              </div>

              <img
                src="/images/logo-4ef.png"
                alt={`${RESTAURANT_INFO.shortName} — Comércio e Prestação de Serviços`}
                className="mx-auto h-16 w-auto object-contain sm:h-20"
              />

              <div className="mt-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-[#543b2d] sm:text-sm">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#E5383B]" />
                  <span>{RESTAURANT_INFO.location}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>{RESTAURANT_INFO.hours}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#1a0f0a] sm:text-base">
                  <Phone className="h-4 w-4 text-[#16A34A]" />
                  <span>{RESTAURANT_INFO.phoneDisplay}</span>
                </div>
              </div>

              <div className="mt-4 border-t border-[#e2d5c5] pt-3 text-[11px] text-[#735a49]">
                Preços e pratos sujeitos a confirmação no atendimento presencial
              </div>
            </div>

            {/* Acesso discreto ao painel administrativo */}
            <div className="mt-5 flex items-center justify-center gap-2">
              <Link
                to="/admin"
                title="Área Administrativa"
                aria-label="Aceder à área administrativa"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/50 bg-[#1c1109]/80 px-3 py-1 text-[11px] font-semibold text-amber-200/70 transition hover:border-amber-600/50 hover:text-white"
              >
                <Lock className="h-3 w-3" />
                <span>Gestão</span>
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
