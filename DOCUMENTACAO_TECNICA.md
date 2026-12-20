# Documentação Técnica — Menu Digital Carrossel (4E&F, Lda)

Este documento descreve as **tecnologias**, **arquitetura** e **metodologias de engenharia** aplicadas no projeto **Menu Digital Carrossel — 4E&F, Lda**, evoluindo das funcionalidades básicas de exibição e gestão do cardápio até à **sincronização total em tempo real** entre múltiplas telas de TV.

---

## 1. Visão Geral da Arquitetura

A aplicação é uma **Single-Page Application (SPA)** dividida em quatro rotas principais configuradas em [`src/App.jsx`](src/App.jsx):

| Rota | Componente | Finalidade |
| --- | --- | --- |
| `/` | `CarouselMenu` | Painel principal para ecrãs e TVs do restaurante (Modos **Grelha 3×3**, **Vitrine Dupla**, **Cinema**, **Boas Festas**, reprodutor de música e sincronização multi-tela). |
| `/lista` | `PublicMenu` | Cardápio móvel acedido via **QR Code** nas mesas, com pesquisa, filtros e destaque do Prato do Dia. |
| `/login` | `Login` | Autenticação da gerência (Supabase Auth ou Modo Demonstração local). |
| `/admin` | `AdminDashboard` | Painel protegido para gestão de pratos, preços, stock, Prato do Dia e impressão de QR Codes. |

O roteamento em produção é suportado por [`vercel.json`](vercel.json) (reescrita `/(.*) -> /index.html` na Vercel) e [`public/_redirects`](public/_redirects) (para Netlify).

### Estrutura de Diretórios

```text
├── public/
│   ├── _redirects
│   └── images/                 # Ativos estáticos (pratos, bebidas, cartão festivo)
├── scripts/
│   ├── export-tv-media.mjs     # Exportação offline do menu Grelha 3×3 para vídeo/GIF
│   └── render_tv_video.py      # Renderizador de frames em Python (Pillow + FFmpeg)
├── src/
│   ├── components/
│   │   ├── carousel/           # Header, modos Vitrine/Cinema/Grelha/Festivo, QR, Música e Config
│   │   ├── AdminItemModal.jsx  # Formulário CRUD com pré-visualização e galeria local
│   │   ├── MenuItemCard.jsx    # Cartão do menu móvel
│   │   ├── Navbar.jsx          # Cabeçalho da vista /lista
│   │   ├── PratoDoDiaCard.jsx  # Destaque do Prato do Dia em /lista
│   │   └── QRCodeModal.jsx     # Gerador e exportador PNG de QR Code para impressão
│   ├── data/seedMenu.js        # Cardápio completo inicial + presets de fotos locais
│   ├── hooks/useYouTubeMusic.js# Motor de áudio YouTube IFrame API + sincronização de playlist
│   ├── lib/
│   │   ├── formatters.js       # Kwanzas (KZ), URLs LAN/públicas e link WhatsApp
│   │   ├── supabaseClient.js   # Cliente Supabase + fallback transparente para localStorage
│   │   ├── tvSyncService.js    # Motor híbrido de sincronização total multi-TV
│   │   ├── tvThemes.js         # Paletas, temas, paginação equilibrada e builders
│   │   └── youtubeMusic.js     # Parser de URLs YouTube, oEmbed e Data API v3
│   ├── pages/                  # Páginas das 4 rotas
│   ├── App.jsx
│   ├── index.css               # Tailwind v4 + keyframes CSS + escalamento fluido de TV
│   └── main.jsx
├── supabase/
│   ├── schema.sql              # Schema completo (menu_items + tv_sync_state + RLS)
│   └── tv_sync.sql             # Script dedicado para sincronização persistente entre TVs
└── vite.config.js              # Configuração Vite, Tailwind v4 e deteção automática de IP LAN
```

---

## 2. Stack Tecnológica

| Camada | Tecnologia / Biblioteca | Papel no Projeto |
| --- | --- | --- |
| **Interface Web** | **React 18.3** (`react`, `react-dom`) | Arquitetura baseada em componentes funcionais, hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`) e atualização reativa de estado. |
| **Roteamento** | **React Router DOM 6.30** | Navegação client-side sem recarregamentos entre `/`, `/lista`, `/login` e `/admin`. |
| **Build & Dev Server** | **Vite 6.2** (`@vitejs/plugin-react`) | Empacotamento rápido em produção (`npm run build`), HMR em desenvolvimento e injeção de variáveis em build-time (`__LAN_IP__`). |
| **Estilização** | **Tailwind CSS 4.1** (`@tailwindcss/vite`) + CSS3 nativo | Utilitários de layout combinados com animações `@keyframes`, variáveis CSS e unidades fluidas (`clamp`, `vw`, `vh`, `dvh`) em [`src/index.css`](src/index.css). |
| **Tipografia & Ícones** | **Google Fonts** (`Plus Jakarta Sans`, `Cormorant Garamond`, `Dancing Script`) e **Lucide React 0.487** | Contraste legível à distância em TVs, títulos editoriais e iconografia vetorial leve. |
| **Backend & Realtime** | **Supabase (`@supabase/supabase-js` 2.49)** | Base de dados PostgreSQL, Autenticação (`auth`), Row Level Security (RLS), `postgres_changes`, **Realtime Broadcast** e **Realtime Presence**. |
| **QR Codes** | **qrcode.react 4.2** (`QRCodeCanvas`) + **Canvas 2D API** | Renderização de QR Codes em tempo real no ecrã/rodapé e composição de cartões PNG (`900×1150` px) para impressão em mesa. |
| **Áudio Ambiente** | **YouTube IFrame Player API**, **YouTube oEmbed** e **YouTube Data API v3** | Reprodução contínua de vídeos/playlists do YouTube sem custos de alojamento de áudio, obtenção automática de títulos e pesquisa direta opcional. |
| **Exportação Offline (LED)** | **Node.js** + **Python 3 (Pillow + FFmpeg)** | Pipeline em [`scripts/export-tv-media.mjs`](scripts/export-tv-media.mjs) e [`scripts/render_tv_video.py`](scripts/render_tv_video.py) para gerar `.mp4` e `.gif` 1920×1080 destinados a painéis LED sem navegador. |

---

## 3. Funcionalidades Simples e Fundações da Aplicação

### 3.1 Formatação Monetária e Regras de Negócio ([`src/lib/formatters.js`](src/lib/formatters.js))
- **Formatação em Kwanzas (Angola):** `formatKwanza(value)` converte valores numéricos no padrão `1.500,00 KZ`.
- **Decomposição Tipográfica (`splitKwanzaParts`):** separa `{ integer, decimal, currency }` para permitir que o componente [`PriceDisplay.jsx`](src/components/carousel/PriceDisplay.jsx) exiba a parte inteira em tamanho gigante nas TVs e os cêntimos/moeda em escala proporcional secundária.
- **Ordenação Canónica de Categorias (`MENU_CATEGORIES`):** define a sequência padrão do restaurante (`Pratos Principais`, `Pequeno Almoço`, `Aperitivos`, `Bebidas`, `Café & Chás`, `Sumos Naturais`, `Sobremesas`, `Diversos`) preservando eventuais categorias personalizadas criadas no painel admin.

### 3.2 Cardápio Público Mobile (`/lista` — [`src/pages/PublicMenu.jsx`](src/pages/PublicMenu.jsx))
- Listagem otimizada para telemóveis com barra de pesquisa e filtro por categoria (`role="tablist"`), exibindo apenas itens marcados como `disponivel = true`.
- **Prato do Dia no topo (`PratoDoDiaCard.jsx`):** destacado automaticamente quando existe um item ativo com `prato_do_dia = true`.
- **Layout em Ziguezague (`MenuItemCard.jsx`):** alterna a fotografia circular (`align === 'left' | 'right'`) em prato de porcelana (`.ceramic-plate-rim`) para melhorar a leitura em listas longas.
- **Imagens Resilientes (`DishPhoto.jsx`):** se um prato não possuir imagem ou ocorrer erro de carregamento (`onError`), substitui automaticamente a foto por um ícone coerente com a categoria (`Coffee`, `CupSoda` ou `UtensilsCrossed`).

### 3.3 Painel Administrativo e Autenticação (`/login` e `/admin`)
- **Login protegido (`Login.jsx`):** utiliza `authService.signInWithPassword` e redireciona sessões válidas para `/admin`.
- **CRUD Completo (`AdminDashboard.jsx` e `AdminItemModal.jsx`):** criação, edição e eliminação de pratos, com suporte a **carregamento de fotos do dispositivo local** (arrastar/selecionar ficheiro via [`src/lib/imageUpload.js`](src/lib/imageUpload.js), com redimensionamento e compressão automática em WebP/JPEG para até ~900px, envio para o bucket `menu-images` no Supabase Storage ou fallback inline `data:image`), galeria rápida integrada (`LOCAL_PHOTO_PRESETS`) e criação dinâmica de novas categorias.
- **Controlo de Stock Não-Destrutivo (`toggleDisponibilidade`):** permite marcar itens como *Esgotado* (ocultando-os das vistas públicas `/lista` e `/` sem apagar os registos; se um item esgotado era Prato do Dia, o destaque é removido em conjunto).
- **Exclusividade do Prato do Dia (`setPratoDoDia`):** ao ativar um prato como destaque do dia, o serviço desativa primeiro qualquer outro item marcado com `prato_do_dia = true` e assegura `disponivel = true`.
- **Alteração de Credenciais dentro do Painel (`AdminCredentialsModal.jsx` + `authService.updateCredentials`):** botão **Credenciais** no cabeçalho de `/admin` que exige validação da senha atual antes de atualizar o e-mail ou a senha via `supabase.auth.updateUser` (com suporte a confirmação de e-mail do Supabase e fallback local no Modo Demonstração).

### 3.4 Descoberta Automática de Rede LAN e Impressão de QR Code
- **Plugin de Rede Local no Vite ([`vite.config.js`](vite.config.js)):** durante `npm run dev` (`command === 'serve'`), `getLocalNetworkIp()` consulta `os.networkInterfaces()`, ignora interfaces virtuais/Docker (`docker`, `br-`, `veth`, `virbr`, `lo`) e prioriza IPs Wi-Fi/LAN reais (`192.168.x.x`, `10.x.x.x`), expondo `__LAN_IP__`.
- **Resolução Inteligente de URL (`getPublicAppUrl`):** se a TV local aceder via `localhost`/`127.0.0.1`, o QR Code aponta automaticamente para o IP da rede Wi-Fi para que o telemóvel do cliente abra o cardápio na mesma rede; em produção (Vercel), utiliza `window.location.origin` (ou `VITE_PUBLIC_MENU_URL`).
- **Cartão PNG Pronto a Imprimir (`QRCodeModal.jsx`):** permite escolher o destino (`/lista` ou `/`) e desenha via HTML5 Canvas 2D um cartão completo `900×1150` px com moldura, nome do restaurante, QR Code de correção nível `H`, morada, horário e link.

---

## 4. Persistência, Segurança e Resiliência (Padrão Dual-Mode)

Para funcionar imediatamente em testes locais e com segurança máxima em produção, o ficheiro [`src/lib/supabaseClient.js`](src/lib/supabaseClient.js) implementa o **Padrão Dual-Mode**:

1. **Verificação de Ambiente (`isSupabaseConfigured`):** valida se `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` existem e não contêm valores de exemplo.
2. **Modo Produção (Supabase PostgreSQL + Auth + RLS):**
   - Definido em [`supabase/schema.sql`](supabase/schema.sql), com a tabela `public.menu_items`, índices de filtragem (`idx_menu_items_categoria`, `idx_menu_items_disponivel`) e índice parcial de desempenho para `prato_do_dia` (`where prato_do_dia = true`).
   - **Row Level Security (RLS):**
     - `SELECT`: público (`anon` e `authenticated`) para que clientes e TVs leiam o cardápio sem login.
     - `INSERT`, `UPDATE`, `DELETE`: restritos estritamente a utilizadores `authenticated`.
3. **Modo Demonstração / Offline (`localStorage`):**
   - Sem variáveis `.env` configuradas, a aplicação inicializa `4ef_demo_menu_items_v1` a partir de `SEED_MENU_ITEMS` (`78` produtos completos da 4E&F, Lda) e simula sessão em `4ef_demo_session_v1`, mantendo todo o CRUD e sincronização entre abas operacionais.

---

## 5. Ecrãs de TV (`/`): Modos Visuais, Design System e Metodologia Responsiva

### 5.1 Paginação Equilibrada (`chunkBalanced` em [`src/lib/tvThemes.js`](src/lib/tvThemes.js))
Em vez de um corte fixo simples (`slice`), `chunkBalanced(list, maxPerSlide)` distribui os produtos de forma uniforme entre páginas (`baseSize + (i < remainder ? 1 : 0)`). Isto evita páginas finais desequilibradas com apenas 1 cartão isolado, tanto na Vitrine (`maxPerSlide = 4`) como na Grelha 3×3 (`PAGE_SIZE = 9`).

### 5.2 Três Modos de Exibição + Cena Sazonal
1. **Grelha 3×3 (`CarouselGridSlide.jsx` — modo padrão):**
   - Grade fixa `3×3` limpa (sem barras/textos redundantes), focada em legibilidade à distância (foto circular, selo Prato do Dia, nome e pílula de preço).
   - **Metodologia de Animação Organizada (`createShuffledRanks`):** gera atrasos orgânicos entre linhas mantendo a progressão visual coluna a coluna (`.magic-col-0`, `.magic-col-1`, `.magic-col-2` entrando da direita `--enter-x: 105vw` para o centro com `magicCardBloom` e saindo à esquerda com `magicCardExit`), evitando que os cartões se sobreponham em movimento.
2. **Vitrine Dupla (`CarouselShowcaseSlide.jsx`):**
   - Inclui slide inaugural exclusivo para o **Prato do Dia** e vista dupla nas restantes categorias: foto em destaque à esquerda com movimento suave `.animate-ken-burns` + lista interativa de 3 a 4 pratos à direita (clicável para fixar o destaque).
3. **Modo Cinema (`CarouselCinemaSlide.jsx`):**
   - Formato *Digital Menu Board* com fotografia gigante em aro branco, selo inclinado de especialidade no canto superior direito, miniatura do próximo prato e preço com destaque em bloco e contorno branco.
4. **Cartão de Natal & Boas Festas (`CarouselFestiveSlide.jsx`):**
   - Apresentado automaticamente no fim de cada ciclo completo (quando `showFestiveSlide` está ativo) ou sob pedido em *Pré-visualizar*.
   - Combina fotografia natalícia com overlay direcional, 3 grupos de luzes cintilantes com halos radiais (`AMBIENT_TWINKLE_LIGHTS`, `TREE_FAIRY_LIGHTS`, `CANDLE_HALOS`), queda de neve CSS (`SNOWFLAKES`) e entrada cinética caractere a caractere (`KineticGlyphLine` parametrizada com `--lx`, `--ly`, `--ls`, `--lr`, `--lblur`, `--ldur`).

### 5.3 Sistema Dinâmico de Cores e Temas
- **Temas Fixos (`TV_THEMES`):** *Esmeralda & Coral* (`esmeralda`), *Brasa & Açafrão* (`bistro`), *Tropical & Esmeralda* (`tropical`) e *Creme Gourmet* (`creme`, modo claro para ambientes muito iluminados).
- **Cores Dinâmicas por Categoria (`CINEMA_PALETTES`):** nos modos **Grelha 3×3** e **Cinema**, quando `autoColorChange` está ativo, a cor sólida do palco, cartões e etiquetas adapta-se automaticamente à categoria em exibição (via `currentDynamicColorCategory` e `buildCinemaTheme()`), com transição CSS suave (`transition-colors duration-1000 ease-out`).
- **Congelamento de Cor (`Pausar cor` / `lockedColorCategory`):** permite fixar instantaneamente a paleta da categoria visível ou selecionar um tema estático (`getStaticThemeCinemaPalette`).

### 5.4 Escalamento Universal para Qualquer TV ([`src/index.css`](src/index.css))
Para suportar ecrãs desde portáteis/TVs HD (1366×768) até Android TVs com DPI escalado, Full HD e **Smart TVs 4K (82"+)** sem barras de rolagem (`100vh` / `100dvh`, `overflow: hidden`):
- Todas as dimensões críticas (`.tv-grid-title`, `.tv-grid-photo`, `.tv-cinema-title`, `.tv-festive-h2`, espaçamentos e pílulas de preço) usam funções **CSS fluidas híbridas**:
  ```css
  font-size: clamp(MINpx, min(Xvw, Yvh), MAXpx);
  ```
- O uso de `min(Xvw, Yvh)` garante limitação simultânea pela largura e pela altura do ecrã (evitando cortes verticais em ecrãs ultra-largos ou cortes horizontais em 16:9 / 16:10).
- Todas as animações respeitam `@media (prefers-reduced-motion: reduce)` e pausam de imediato via `animationPlayState: isPlaying ? 'running' : 'paused'` sem perder o progresso visual.

### 5.5 Operação Kiosk / Controlo Remoto
- **Parâmetros de URL suportados:** `?modo=` (`grid`/`grelha`/`vitrine`/`cinema`), `?tema=`, `?tempo=` (3–60s), `?categoria=`, `?kiosk=1`, `?barra=0`, `?cor=fixa`, `?fixo=1` (ecrã isolado) e `?sala=<nome>` (agrupamento por zona).
- **Atalhos de Teclado:** `←` / `→` (item), `PageUp` / `PageDown` (slide), `Espaço` (pausar/retomar carrossel), `M` (música), `F` (ecrã inteiro), `C` (pausar/retomar cor), `H` / `Esc` (ocultar/mostrar barra superior), além de **auto-atenuação dos controlos** após 4,5s sem interação (`autoDimControls`).

---

## 6. Integração de Música Ambiente YouTube

Implementada em [`src/lib/youtubeMusic.js`](src/lib/youtubeMusic.js), [`src/hooks/useYouTubeMusic.js`](src/hooks/useYouTubeMusic.js) e [`src/components/carousel/YouTubeMusicControl.jsx`](src/components/carousel/YouTubeMusicControl.jsx):

1. **Carregamento Único e Montagem Persistente:** `loadYouTubeIframeApi()` injeta o script oficial `https://www.youtube.com/iframe_api` exatamente uma vez em singleton. O `<div ref={music.playerHostRef} />` fica montado fora do cabeçalho em `CarouselMenu.jsx`, permitindo ocultar a barra superior (`H`) sem interromper a música.
2. **Parser Multi-Formato (`parseYouTubeInput`):** reconhece IDs diretos de vídeo (11 caracteres) ou playlist (`PL/UU/OL/FL`), URLs `youtu.be`, `/watch`, `/embed`, `/live`, `/shorts` e links de playlists completas.
3. **Metadados & Pesquisa Opcional:** novos links consultam o endpoint público `https://www.youtube.com/oembed` (com timeout de 3,5s e fallback seguro); caso `VITE_YOUTUBE_API_KEY` (ou chave guardada localmente) esteja presente, a pesquisa direta consulta a **YouTube Data API v3** filtrando `videoEmbeddable=true` e `videoCategoryId=10` (Música).
4. **Fila Inteligente e Recuperação de Falhas:**
   - O modo aleatório (`playedHistoryRef`) garante que todas as faixas da fila toquem antes de repetir uma estação.
   - Em caso de vídeo bloqueado/privado (`onError` códigos `100`, `101`, `150`, `2`), avança automaticamente com guarda anti-loop (`consecutiveFailuresRef` + janela temporal `lastTrackSyncAtRef`).
   - `scheduleAutoplayCheck` deteta se o navegador bloqueou reprodução automática com som após 1,8s e destaca o estado `"Ligar som"` (`autoplayBlocked`).

---

## 7. Da Sincronização Básica à Sincronização Total entre TVs

A sincronização do projeto evoluiu em **três níveis complementares**, desenhados para funcionar tanto em produção (vários televisores ligados à internet/Vercel) como em testes locais (várias abas do mesmo navegador), **mesmo sem configuração adicional na base de dados**.

```text
  [Tela A] ──(1) Realtime Broadcast (instantâneo)──────────► [Tela B / C / ...]
     │  ▲                                                           ▲
     │  └───────(2) Realtime Presence (líder + edição)──────────────┘
     │                                                              │
     ├──────────(3) BroadcastChannel + storage (abas locais)────────┤
     │                                                              │
     └──────────(4) PostgreSQL tv_sync_state (persistência opcional)┘
```

### 7.1 Atualização do Cardápio (Admin → TVs e Mesas)
Sempre que um gestor edita um item, alterna stock ou muda o Prato do Dia em `/admin`:
1. O Postgres emite eventos **`postgres_changes`** no canal `menu_items_live_sync` (`menuService.subscribeToChanges`).
2. O [`AdminDashboard.jsx`](src/pages/AdminDashboard.jsx) também emite um sinal imediato `menu_refresh` via `tvSyncService.publishMenuRefresh()`, garantindo atualização instantânea entre abas locais (Modo Demo) e contornando eventuais atrasos de replicação.
3. Como camada final de segurança, o ecrã de TV executa um polling silencioso a cada 30 segundos.

### 7.2 Arquitetura Híbrida do `tvSyncService` ([`src/lib/tvSyncService.js`](src/lib/tvSyncService.js))
A sincronização multi-TV combina **quatro canais**:

| Camada | Mecanismo | Função |
| --- | --- | --- |
| **Principal (Rede/Internet)** | **Supabase Realtime Broadcast** (`4ef_tv_broadcast_sync_v1`) | Envia e recebe atualizações instantâneas (`settings`, `scene`, `playlist`, `menu_refresh`, `request_state`) em milissegundos entre quaisquer TVs e redes, com `broadcast: { self: false }`. |
| **Coordenação** | **Supabase Realtime Presence** (`presence: { key: SCREEN_ID }`) | Mantém a lista viva das TVs conectadas, identifica quem é o líder de temporização e deteta se alguma TV está a editar configurações (`editing`). |
| **Local (Mesmo Navegador)** | **BroadcastChannel** + eventos `storage` | Sincroniza instantaneamente várias janelas/abas locais com `peer_heartbeat` / `peer_bye` quando o Supabase está offline ou em Modo Demo. |
| **Persistência (Opcional)** | Tabela **`public.tv_sync_state`** ([`supabase/tv_sync.sql`](supabase/tv_sync.sql)) | Guarda o último estado na base de dados (degradando graciosamente sem erros caso a tabela `PGRST205` ou a coluna `scene` `PGRST204` ainda não tenham sido criadas no Supabase). |

### 7.3 O Que É Sincronizado na "Sincronização Total"
No início, apenas formato e playlist eram partilhados — o que fazia duas TVs ligadas em momentos diferentes exibirem slides diferentes e, consequentemente, **cores de categoria diferentes**. Na implementação atual, **todo o estado visual e sonoro é sincronizado**:

1. **Configurações Globais (`pickSyncSettings` — persistidas em `localStorage`):**
   - `layout` (`grid`, `vitrine`, `cinema`), `themeId` (tema fixo), `autoColorChange` (cor dinâmica por categoria), `lockedColorCategory` (`Pausar cor` / `Cor fixa`), `intervalSeconds`, `enabledCategories`, `showQrBadge`, `autoDimControls`, `hideHeader` e `showFestiveSlide`.
2. **Cena Viva Exata (`pickSyncScene` — persistida em `sessionStorage` para refresh local):**
   - `slideIndex` e `activeItemIndex` (Vitrine Dupla), `cinemaFlatIndex` (Cinema), `gridSlideIndex` (Grelha 3×3), `isPlaying` (Pausar/Retomar carrossel) e `manualTick` (reinício coordenado da barra de progresso e cancelamento de timers antigos).
   - Isto garante que **todas as TVs mostram o mesmo prato/página, a mesma cor dinâmica ou congelada e a mesma cena festiva "Boas Festas" ao mesmo tempo**.
3. **Playlist e Reprodução YouTube (`pickSyncPlaylist`):**
   - Sincroniza `tracks`, `activeTrackId`, `ytPlaylistIndex` (índice da música dentro de links que são playlists completas do YouTube), `isShuffled` e `wantAutoPlay`.
   - **Isolamento intencional de áudio por aparelho:** `volume` e `isMuted` permanecem **locais** em cada TV, permitindo, por exemplo, manter o som ativo na TV do salão e silenciado na TV da esplanada ou entrada.

### 7.4 Metodologias Aplicadas para Zero Conflitos e Zero Deriva

1. **Eleição Determinística de Líder + Failover Automático:**
   - Se várias TVs corressem temporizadores independentes e transmitissem mudanças ao mesmo tempo, a latência de rede provocaria avanços duplos (`+2` slides) e desvios visuais.
   - Com `recomputeLeaderState()`, todas as TVs ordenam a lista de pares vivos pelo par `(joinedAt, screenId)`. A **única TV líder** conduz o `setTimeout` automático em `CarouselMenu.jsx` e transmite cada avanço às restantes.
   - Se a TV líder for desligada, a Presence remove-a automaticamente e a segunda TV assume a liderança de forma imediata sem interromper a exibição.
2. **Controlo Bidirecional (`Follower → Leader`):**
   - Qualquer ação manual efetuada **em qualquer TV** (clicar em próximo/anterior, selecionar um prato específico na Vitrine ou no Cinema, pausar/retomar, mudar tema/cor, pré-visualizar Boas Festas ou trocar de música) aplica-se localmente de imediato e é transmitida a todas as outras.
   - O incremento de `manualTick` recebido pelo líder reinicia o temporizador do líder a partir de zero, evitando que um avanço automático dispare logo após uma interação manual noutra TV.
3. **Suspensão Coordenada Durante Edição (`anyEditing`):**
   - Ao abrir o modal *Configurações do Ecrã TV* em qualquer ecrã, `tvSyncService.setEditing(true)` propaga `editing: true` via Presence. O líder deteta `leaderState.anyEditing` e suspende avanços automáticos em todas as telas enquanto o utilizador configura cores, categorias ou velocidades.
4. **Resolução Last-Write-Wins (LWW) Resistente a Desvio de Relógio (*Clock Skew*):**
   - Cada domínio (`settings`, `scene`, `playlist`) mantém o seu próprio timestamp lógico. Ao publicar, gera-se `Math.max(Date.now(), currentTimestamp + 1)`. Ao receber um pacote remoto com `incomingAt > currentTimestamp`, o recetor adota `incomingAt` como novo piso lógico — garantindo que publicações subsequentes a partir dessa TV superem o timestamp anterior mesmo que os relógios dos aparelhos não estejam sincronizados ao milissegundo.
5. **Publicação Atómica e Debounce de Limites (*Bounds Clamping*):**
   - Ações que alteram simultaneamente regras e posição (como filtrar `enabledCategories`, alternar `layout`, clicar em *Repor Padrão* ou *Pré-visualizar Boas Festas*) publicam `{ settings, scene }` num único pacote `tv_sync`. Assim, o React processa ambos no mesmo ciclo de renderização e o reajuste defensivo de índices em `CarouselMenu.jsx` aguarda `240ms` para nunca anular uma atualização recém-chegada.
6. **Handshake `request_state` para Entradas Tardias:**
   - Quando uma TV nova liga a meio do serviço (ou após limpeza de cache), envia `request_state` assim que o WebSocket entra em `'SUBSCRIBED'` (com nova tentativa aos `1.500ms` caso não receba resposta). Os pares ativos respondem com `sendCurrentSnapshotToPeers()` após um *jitter* aleatório (`80–260ms` para evitar colisões), entregando `settings`, `scene` e `playlist` atuais de imediato.
7. **Isolamento Opcional (`?fixo=1` e `?sala=`):**
   - Telas abertas com `?fixo=1` operam com `{ passive: true }` (não elegíveis a líder e imunes a comandos globais de cena/configuração), ideais para monitores dedicados a uma única categoria.
   - Telas com `?sala=nome` criam canais independentes (ex.: `?sala=esplanada`), permitindo separar grupos de TVs sem infraestrutura adicional.

---

## 8. Metodologia de Verificação e Qualidade

- **Compilação de Produção:** validada com `npm run build` (Vite), verificando empacotamento completo de todos os módulos JS/CSS.
- **Testes End-to-End Multi-Ecrã Automatizados:** validação em dois navegadores Firefox headless independentes ligados ao projeto real no Supabase Realtime, testando em conjunto:
  - Mudança de formato (`Grelha 3×3`, `Vitrine Dupla`, `Cinema`) e espelhamento instantâneo;
  - Sincronização de cor dinâmica da categoria em Grelha e Cinema, congelamento de cor (`Pausar cor` / `Cor fixa`) e temas fixos (`Creme Gourmet`);
  - Pausa/retoma sincronizada do carrossel, seleção direta de pratos/slides e controlo bidirecional (`Tela B → Tela A`);
  - Avanço automático conduzido apenas pelo líder em sincronia entre as telas;
  - Pré-visualização sincronizada do cartão **Boas Festas**;
  - Troca de faixas na playlist YouTube mantendo `mudo` independente por tela;
  - Limpeza completa de `localStorage` e `sessionStorage` na `Tela B` e recarregamento a frio comprovando recuperação exata da página, cor, pausa e playlist via `request_state`.

---

## 9. Variáveis de Ambiente e Publicação

O ficheiro `.env` é excluído do controlo de versões ([`.gitignore`](.gitignore)) e de uploads diretos ([`.vercelignore`](.vercelignore)). Em produção (ex.: Vercel), as seguintes variáveis (documentadas em [`.env.example`](.env.example)) devem estar configuradas no projeto:

- `VITE_SUPABASE_URL` — URL do projeto Supabase.
- `VITE_SUPABASE_ANON_KEY` — Chave pública `anon` do Supabase.
- `VITE_YOUTUBE_API_KEY` *(opcional)* — Chave da YouTube Data API v3 para pesquisa ao vivo de músicas dentro do leitor das TVs.
