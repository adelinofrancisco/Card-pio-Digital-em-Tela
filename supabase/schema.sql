-- ============================================================================
-- 4E&F, Lda — MENU DIGITAL
-- Script SQL completo para Supabase (Tabela, Índices, RLS e Dados Iniciais)
-- Localização: Lubango-Arimba em direção às Bombas de Combustível | WhatsApp: +244 940 901 354
-- ============================================================================

-- 1. Criação da tabela principal de itens do menu
create table if not exists public.menu_items (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  nome text not null,
  descricao text,
  preco numeric(12, 2) not null check (preco >= 0),
  categoria text not null,
  imagem_url text,
  prato_do_dia boolean not null default false,
  disponivel boolean not null default true
);

-- Índices úteis para filtragem rápida no menu público e no painel admin
create index if not exists idx_menu_items_categoria on public.menu_items (categoria);
create index if not exists idx_menu_items_disponivel on public.menu_items (disponivel);
create index if not exists idx_menu_items_prato_do_dia on public.menu_items (prato_do_dia) where prato_do_dia = true;

-- 2. Ativar Row Level Security (RLS)
alter table public.menu_items enable row level security;

-- Remover políticas antigas caso o script seja reexecutado
drop policy if exists "Leitura pública do menu" on public.menu_items;
drop policy if exists "Inserção restrita a utilizadores autenticados" on public.menu_items;
drop policy if exists "Atualização restrita a utilizadores autenticados" on public.menu_items;
drop policy if exists "Exclusão restrita a utilizadores autenticados" on public.menu_items;

-- Política de Leitura (Pública): qualquer utilizador anónimo ou autenticado pode ler o cardápio
create policy "Leitura pública do menu"
  on public.menu_items
  for select
  to anon, authenticated
  using (true);

-- Políticas de Escrita (Restritas): apenas administradores autenticados podem criar, editar ou apagar
create policy "Inserção restrita a utilizadores autenticados"
  on public.menu_items
  for insert
  to authenticated
  with check (true);

create policy "Atualização restrita a utilizadores autenticados"
  on public.menu_items
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Exclusão restrita a utilizadores autenticados"
  on public.menu_items
  for delete
  to authenticated
  using (true);

-- 3. Dados Iniciais (Seed SQL baseado no cardápio físico da 4E&F, Lda)
-- Nota: Se quiser reiniciar os dados, descomente a linha abaixo:
-- truncate table public.menu_items restart identity;

insert into public.menu_items (nome, descricao, preco, categoria, imagem_url, prato_do_dia, disponivel) values
  ('1 Jogo de SNOOKER', 'Partida de snooker na mesa de jogos.', 500, 'Diversos', '/images/pratos/snooker.jpg', false, true),
  ('Água Preciosa Peq', 'Garrafa de água mineral fresca pequena.', 300, 'Bebidas', '/images/pratos/agua.jpg', false, true),
  ('Arroz com feijão frango frito', 'Frango frito estaladiço servido com arroz branco e feijão apurado.', 2500, 'Pratos Principais', '/images/pratos/frango-grelhado.jpg', false, true),
  ('Arroz com feijão peixe frito', 'Peixe frito dourado acompanhado de arroz solto e feijão caseiro.', 2500, 'Pratos Principais', '/images/pratos/carapau-frito.jpg', false, true),
  ('Arroz de cenoura com peixe frito', 'Peixe frito crocante servido com arroz de cenoura soltinho.', 2500, 'Pratos Principais', '/images/pratos/carapau-frito.jpg', false, true),
  ('Asinhas Panadas', 'Asinhas de frango panadas douradas e crocantes.', 3500, 'Aperitivos', '/images/pratos/asinhas-frango.jpg', false, true),
  ('Bitoque', 'Bife tenro grelhado servido com ovo estrelado, batatas fritas, arroz e salada.', 5000, 'Pratos Principais', '/images/pratos/bitoque.jpg', false, true),
  ('Booster Morango 1x250ml', 'Bebida refrescante Booster sabor a morango (250ml).', 500, 'Bebidas', '/images/bebidas/bebida-booster-morango.jpg', false, true),
  ('Cachorro Quente', 'Pão macio com salsicha grelhada e molhos da casa.', 2000, 'Pequeno Almoço', '/images/pratos/cachorro-quente.jpg', false, true),
  ('Caldo', 'Caldo caseiro tradicional bem quente e apurado.', 3000, 'Pratos Principais', '/images/pratos/caldo-verde.jpg', false, true),
  ('Caneca N''gola 500ml', 'Cerveja de pressão N''gola bem gelada em caneca de 500ml.', 1000, 'Bebidas', '/images/bebidas/bebida-fino-500ml.jpg', false, true),
  ('Caneca Tigra 500ml', 'Cerveja de pressão Tigra bem gelada em caneca de 500ml.', 800, 'Bebidas', '/images/bebidas/bebida-fino-500ml.jpg', false, true),
  ('Chouriço Caseiro c/ Batata', 'Chouriço caseiro grelhado servido com batata frita.', 4500, 'Pratos Principais', '/images/pratos/chourico-caseiro.jpg', false, true),
  ('Chouriço Caseiro Simples', 'Chouriço tradicional grelhado servido simples.', 6000, 'Pratos Principais', '/images/pratos/chourico-caseiro.jpg', false, true),
  ('Churrasco Nacional C/ Batata', 'Churrasco na brasa servido com batatas fritas douradas.', 6000, 'Pratos Principais', '/images/pratos/grelhado-misto.jpg', false, true),
  ('Coxa de Frango', 'Coxa de frango grelhada suculenta com tempero da casa.', 3500, 'Pratos Principais', '/images/pratos/frango-grelhado.jpg', false, true),
  ('Coxa de Frango C/ Batata Frita', 'Coxa de frango grelhada acompanhada de batata frita.', 2500, 'Pratos Principais', '/images/pratos/frango-quarto.jpg', false, true),
  ('Dobradinha', 'Dobradinha tradicional lentamente guisada com temperos aromáticos.', 3000, 'Pratos Principais', '/images/pratos/dobradinhas.jpg', false, true),
  ('Dose Batata Frita', 'Porção estaladiça de batata frita na hora.', 500, 'Aperitivos', '/images/pratos/dose-batata-frita.jpg', false, true),
  ('Dose de Ginguba', 'Porção de ginguba torrada fresca.', 500, 'Aperitivos', '/images/pratos/dose-ginguba.jpg', false, true),
  ('Dose de Tremoço', 'Porção de tremoços temperados bem frescos.', 500, 'Aperitivos', '/images/pratos/dose-tremoco.jpg', false, true),
  ('Duplo 1920', 'Dose dupla de aguardente 1920.', 1200, 'Bebidas', '/images/bebidas/bebida-1920.jpg', false, true),
  ('Duplo Amarula', 'Dose dupla de licor cremoso Amarula.', 1250, 'Bebidas', '/images/bebidas/bebida-amarula-dose.jpg', false, true),
  ('Duplo Black Label', 'Dose dupla de whisky Johnnie Walker Black Label.', 4000, 'Bebidas', '/images/bebidas/bebida-black-label-dose.jpg', false, true),
  ('Duplo Constantino', 'Dose dupla de aguardente Constantino.', 1000, 'Bebidas', '/images/bebidas/bebida-constantino.jpg', false, true),
  ('Duplo Gin Gordon', 'Dose dupla de Gin Gordon tradicional.', 1200, 'Bebidas', '/images/bebidas/bebida-gordons-tradicional-dose.jpg', false, true),
  ('Duplo Gin Gordons Pink', 'Dose dupla de Gin Gordons Pink.', 1200, 'Bebidas', '/images/bebidas/bebida-gordons-pink-dose.jpg', false, true),
  ('Duplo J & B', 'Dose dupla de whisky J&B.', 2000, 'Bebidas', '/images/bebidas/bebida-jb.jpg', false, true),
  ('Duplo Jameson', 'Dose dupla de whisky irlandês Jameson.', 2500, 'Bebidas', '/images/bebidas/bebida-jameson-dose.jpg', false, true),
  ('Duplo Red Label', 'Dose dupla de whisky Johnnie Walker Red Label.', 2500, 'Bebidas', '/images/bebidas/bebida-red-label.jpg', false, true),
  ('Duplo Tanqueray', 'Dose dupla de Gin Tanqueray.', 2000, 'Bebidas', '/images/bebidas/bebida-duplo-tanqueray.jpg', false, true),
  ('Duplo Tequila', 'Dose dupla de Tequila servida com limão e sal.', 2000, 'Bebidas', '/images/pratos/licor-shot.jpg', false, true),
  ('Fino Tigra 350ml', 'Fino de cerveja Tigra bem gelado (350ml).', 600, 'Bebidas', '/images/bebidas/bebida-fino-330ml.jpg', false, true),
  ('Funge com calulu de carne seca', 'Funge tradicional acompanhado de calulu de carne seca.', 3000, 'Pratos Principais', '/images/pratos/calulu.jpg', false, true),
  ('Funge com frango frito', 'Funge quentinho servido com frango frito dourado.', 2500, 'Pratos Principais', '/images/pratos/frango-grelhado.jpg', false, true),
  ('Funge com peito alto', 'Funge tradicional servido com peito alto guisado.', 3000, 'Pratos Principais', '/images/pratos/prato-cheio.jpg', false, true),
  ('Funge com peixe frito', 'Funge acompanhado de peixe frito crocante.', 2500, 'Pratos Principais', '/images/pratos/carapau-frito.jpg', false, true),
  ('Gin Gordons Lata', 'Lata de Gin & Tonic Gordons pronta a beber bem gelada.', 800, 'Bebidas', '/images/bebidas/bebida-gordons-tradicional-dose.jpg', false, true),
  ('Hambúrguer', 'Carne grelhada suculenta em pão tostado com alface e tomate.', 2500, 'Pequeno Almoço', '/images/pratos/hamburguer-simples.jpg', false, true),
  ('Hamburguer c/ Batata Frita', 'Hambúrguer completo acompanhado de porção de batata frita.', 3000, 'Pequeno Almoço', '/images/pratos/hamburguer-composto.jpg', false, true),
  ('Lambreta Tigra 200ml', 'Lambreta de cerveja Tigra bem gelada (200ml).', 300, 'Bebidas', '/images/bebidas/bebida-fino-200ml.jpg', false, true),
  ('Mão de Vaca', 'Mão de vaca guisada em molho caseiro (dose).', 1500, 'Pratos Principais', '/images/pratos/mao-de-vaca.jpg', false, true),
  ('Mão de Vaca_', 'Prato completo tradicional de mão de vaca guisada.', 3000, 'Pratos Principais', '/images/pratos/mao-de-vaca.jpg', false, true),
  ('Mirinda 1x250ml', 'Refrigerante Mirinda bem gelado (250ml).', 250, 'Bebidas', '/images/bebidas/bebida-mirinda.jpg', false, true),
  ('Ovo Fervido', 'Ovo cozido preparado na hora.', 300, 'Aperitivos', '/images/pratos/ovo-fervido.jpg', false, true),
  ('Pacote Choriço Caseiro', 'Pacote de chouriço caseiro preparado na cozinha da 4E&F, Lda.', 3500, 'Aperitivos', '/images/pratos/pacote-chourico.jpg', false, true),
  ('Pão Carcaça de 50G', 'Pão carcaça fresco (50g).', 100, 'Pequeno Almoço', '/images/pratos/pao-carcaca.jpg', false, true),
  ('Peixe Frito', 'Peixe fresco frito estaladiço.', 1500, 'Pratos Principais', '/images/pratos/carapau-frito.jpg', false, true),
  ('Peixe Grelhado', 'Peixe fresco grelhado na brasa com limão e tempero.', 2000, 'Pratos Principais', '/images/pratos/peixe-grelhado.jpg', false, true),
  ('Pica Pau', 'Iscas de carne tenra salteadas com alho e molho.', 2000, 'Aperitivos', '/images/pratos/pica-pau.jpg', false, true),
  ('Posta de Corvina Frita com Molho de Escabeche', 'Posta de corvina dourada envolvida em molho tradicional de escabeche.', 2000, 'Pratos Principais', '/images/pratos/cozido-corvina.jpg', false, true),
  ('Prato do Dia', 'Sugestão especial do dia preparada na cozinha da 4E&F, Lda.', 2500, 'Pratos Principais', '/images/pratos/prato-cheio.jpg', true, true),
  ('Prego no Pão', 'Pão fresco estaladiço recheado com bife grelhado na chapa com alho.', 3000, 'Pequeno Almoço', '/images/pratos/prego-pao.jpg', false, true),
  ('Prego no Prato', 'Bife grelhado com alho acompanhado de arroz, batata frita e salada.', 4500, 'Pratos Principais', '/images/pratos/prego-no-prato.jpg', false, true),
  ('Simples 1920', 'Dose simples de aguardente 1920.', 600, 'Bebidas', '/images/bebidas/bebida-1920.jpg', false, true),
  ('Simples Amarula', 'Dose simples de licor Amarula.', 650, 'Bebidas', '/images/bebidas/bebida-amarula-dose.jpg', false, true),
  ('Simples Black Label', 'Dose simples de whisky Black Label.', 2000, 'Bebidas', '/images/bebidas/bebida-black-label-dose.jpg', false, true),
  ('Simples Constantino', 'Dose simples de aguardente Constantino.', 500, 'Bebidas', '/images/bebidas/bebida-constantino.jpg', false, true),
  ('Simples Gin Gordon', 'Dose simples de Gin Gordon tradicional.', 600, 'Bebidas', '/images/bebidas/bebida-gordons-tradicional-dose.jpg', false, true),
  ('Simples Gin Gordons Pink', 'Dose simples de Gin Gordons Pink.', 600, 'Bebidas', '/images/bebidas/bebida-gordons-pink-dose.jpg', false, true),
  ('Simples J & B', 'Dose simples de whisky J&B.', 1000, 'Bebidas', '/images/bebidas/bebida-jb.jpg', false, true),
  ('Simples Jameson', 'Dose simples de whisky Jameson.', 1250, 'Bebidas', '/images/bebidas/bebida-jameson-dose.jpg', false, true),
  ('Simples Red Label', 'Dose simples de whisky Red Label.', 1250, 'Bebidas', '/images/bebidas/bebida-red-label.jpg', false, true),
  ('Simples Tanqueray', 'Dose simples de Gin Tanqueray.', 1000, 'Bebidas', '/images/pratos/drink.jpg', false, true),
  ('Simples Tequila', 'Dose simples de Tequila.', 1000, 'Bebidas', '/images/pratos/licor-shot.jpg', false, true),
  ('Sopa', 'Sopa caseira quente preparada com legumes e feijão.', 1750, 'Pratos Principais', '/images/pratos/sopa-feijao.jpg', false, true),
  ('Sumol Ananás garrafa 1x250ml', 'Refrigerante Sumol de Ananás em garrafa (250ml).', 400, 'Bebidas', '/images/bebidas/bebida-sumol-ananas.jpg', false, true),
  ('Sumol Manga 1x330ml', 'Refrigerante Sumol de Manga em lata (330ml).', 700, 'Bebidas', '/images/bebidas/bebida-sumol.jpg', false, true),
  ('Tekaway', 'Embalagem padrão para viagem (takeaway).', 150, 'Diversos', '/images/pratos/tekaway.jpg', false, true),
  ('Tekaway3 aluminiun', 'Embalagem de alumínio tamanho 3 para viagem.', 500, 'Diversos', '/images/pratos/tekaway3-aluminiun.jpg', false, true),
  ('Vinho a Copo 0.25L', 'Copo de vinho servido fresco (0,25L).', 1000, 'Bebidas', '/images/pratos/vinho-tinto.jpg', false, true),
  ('Vinho a Copo 0.5L', 'Copo ou jarro de vinho (0,5L).', 2000, 'Bebidas', '/images/pratos/vinho-tinto.jpg', false, true),
  ('Vinho Gazela Girafa', 'Garrafa grande (Girafa) de vinho branco Gazela bem fresco.', 6500, 'Bebidas', '/images/bebidas/bebida-gazela.jpg', false, true),
  ('Vinho Tinto 0,75cl Vinha da Festa', 'Garrafa de Vinho Tinto Vinha da Festa (0,75L).', 1100, 'Bebidas', '/images/pratos/vinho-tinto.jpg', false, true),
  ('Vinho Tinto 0,75cl Pias Class', 'Garrafa de Vinho Tinto Pias Class (0,75L).', 1100, 'Bebidas', '/images/pratos/vinho-tinto.jpg', false, true),
  ('Vinho Tinto 0,75cl Reserva da Fazenda', 'Garrafa de Vinho Tinto Reserva da Fazenda (0,75L).', 1100, 'Bebidas', '/images/pratos/vinho-tinto.jpg', false, true),
  ('Vinho Valmonte 1x250ml / Garrafa', 'Vinho Valmonte 250ml em garrafa.', 750, 'Bebidas', '/images/pratos/vinho-tinto.jpg', false, true),
  ('Vinho Tinto 0,75cl Mil Caminhos', 'Garrafa de Vinho Tinto Mil Caminhos (0,75L).', 1600, 'Bebidas', '/images/pratos/vinho-tinto.jpg', false, true);

-- 4. Tabela de sincronização total partilhada entre múltiplas telas TV (cenas, cores, formato e playlist)
create table if not exists public.tv_sync_state (
  id text primary key default 'default',
  updated_at timestamptz not null default now(),
  updated_by text,
  settings jsonb,
  settings_updated_at bigint not null default 0,
  scene jsonb,
  scene_updated_at bigint not null default 0,
  playlist jsonb,
  playlist_updated_at bigint not null default 0
);

alter table public.tv_sync_state enable row level security;

drop policy if exists "Leitura pública do estado TV" on public.tv_sync_state;
drop policy if exists "Inserção pública do estado TV" on public.tv_sync_state;
drop policy if exists "Atualização pública do estado TV" on public.tv_sync_state;

create policy "Leitura pública do estado TV"
  on public.tv_sync_state
  for select
  to anon, authenticated
  using (true);

create policy "Inserção pública do estado TV"
  on public.tv_sync_state
  for insert
  to anon, authenticated
  with check (true);

create policy "Atualização pública do estado TV"
  on public.tv_sync_state
  for update
  to anon, authenticated
  using (true)
  with check (true);

insert into public.tv_sync_state (id)
values ('default')
on conflict (id) do nothing;

-- 5. Bucket opcional no Supabase Storage para guardar fotos carregadas do dispositivo
do $$
begin
  insert into storage.buckets (id, name, public)
  values ('menu-images', 'menu-images', true)
  on conflict (id) do update set public = true;

  drop policy if exists "Leitura pública de fotos do menu" on storage.objects;
  drop policy if exists "Upload autenticado de fotos do menu" on storage.objects;
  drop policy if exists "Atualização autenticada de fotos do menu" on storage.objects;
  drop policy if exists "Exclusão autenticada de fotos do menu" on storage.objects;

  create policy "Leitura pública de fotos do menu"
    on storage.objects
    for select
    to anon, authenticated
    using (bucket_id = 'menu-images');

  create policy "Upload autenticado de fotos do menu"
    on storage.objects
    for insert
    to authenticated
    with check (bucket_id = 'menu-images');

  create policy "Atualização autenticada de fotos do menu"
    on storage.objects
    for update
    to authenticated
    using (bucket_id = 'menu-images')
    with check (bucket_id = 'menu-images');

  create policy "Exclusão autenticada de fotos do menu"
    on storage.objects
    for delete
    to authenticated
    using (bucket_id = 'menu-images');
exception
  when others then
    null;
end $$;
