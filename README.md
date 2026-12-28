# Dia

PWA para organizar as tarefas da casa entre duas pessoas, em pedaços pequenos ao longo da semana, para o fim de semana ficar livre.

Publicado em https://neybarao.github.io/home-org/ pelo GitHub Actions a cada push na `main`.

## Como funciona

- **Hoje** mostra só as tarefas do dia. Toque no círculo para marcar como feita e em "Assumir" para avisar que a tarefa é sua.
- O que não foi feito aparece em **Ficou pra trás**. Tarefas diárias não acumulam, a de hoje substitui a de ontem.
- Quando tem mais tarefa do que o limite combinado, o app **sugere** quais passar para os próximos dias da semana (segunda a sábado). Quem decide é vocês.
- **Só um de nós hoje** corta o limite pela metade e sugere o que é prioridade.
- **Tarefa especial** (ex.: cortar a grama) fica fora do limite do dia.
- **Fechamento do dia** é a rotina curta de antes de dormir (pia limpa, brinquedos no cesto, mochila pronta). Fica fora do limite e não acumula.
- **Por onde começo?** mostra uma tarefa só: primeiro as suas, depois as livres, importantes e mais antigas na frente.
- Cada tarefa pode ter um **dono fixo**. Ela já aparece como dele, mas dá pra passar pro outro no dia.
- **Progresso** mostra dois anéis por dia, no estilo do Fitness: "Pra hoje" e "Fechamento". A semana aparece em mini anéis e, abaixo, o que foi feito em cada dia e por quem. Não tem placar entre os dois nem sequência que zera.
- **Tarefa extra**: coisa que apareceu no dia (ex.: lavar o edredom), adicionada direto em Hoje. Não tem frequência e tem anel próprio em Progresso (Extras), fora do anel Pra hoje, do limite e da reorganização. Se não for feita, aparece em "Ficou pra trás".
- **Pular**: nos detalhes de uma tarefa de Pra hoje ou Ficou pra trás, "Pular hoje" tira ela da contagem (ex.: não tinha lixo para tirar). Ela fica apagada no fim da lista e dá para desfazer.
- **Limpar tarefas atrasadas** (Ajustes > Dados): tira as atrasadas da rotina da lista de Hoje, nos dois celulares. Não apaga nada: elas voltam na próxima vez e continuam contando como não feitas no Progresso. Extras atrasadas ficam, porque são de uma vez só. No banco é `skipped_on` preenchido sem `skipped_by`.
- **Puxar tarefa pra hoje**: no fim de "Pra hoje". Lista a próxima vez de cada tarefa da rotina nos próximos 14 dias. Ao puxar, a rotina muda junto: era toda quinta e fizeram no domingo, a próxima vem no domingo seguinte. Nos detalhes dá para devolver pro dia antigo enquanto não foi feita.
- **Feita em outro dia muda a rotina**: marcar uma tarefa de "Ficou pra trás" (ou passada pra frente) num dia diferente do da rotina passa a rotina para esse dia da semana. Desmarcar desfaz. Diárias e extras não mudam. O histórico de antes fica onde estava (a frequência guarda as versões antigas em `history`, no mesmo jsonb do banco).
- **Deslizar pra esquerda** numa tarefa de Hoje tira ela só do dia (igual a "Pular hoje"), sem mexer na rotina. Numa tarefa pulada, deslizar traz de volta. Numa extra, apaga (pede confirmação). Feitas e fechamento do dia não deslizam.
- Tocar numa tarefa em **Hoje** abre os **detalhes**: nota, quando, frequência, quem cuida e quem está com ela, com os botões de marcar como feita, assumir, editar e apagar.
- **Conquistas**: 60 selos para o casal, em oito grupos (Primeiros passos, Sequência, Constância, Mãos à obra, Ritmo da casa, Cantos da casa, A dois e Calendário). Quando vocês ganham uma, ela aparece assim que o app abre, uma de cada vez. A galeria fica em **Progresso**: as ganhas coloridas com a data, as que faltam em cinza com quanto falta. "Dia pleno" é o dia com 100% do Pra hoje e do Fechamento. As de sequência seguem a regra da casa de não punir: dia sem nada planejado não quebra, a galeria mostra a melhor sequência (não um contador que zera) e conquista ganha nunca some.
- **Tarefas da casa** começa com uma sugestão de rotina e tudo é editável.

### Conquistas por dentro

- As regras ficam em `src/lib/badges.ts` (lista, metas e cálculo) e os desenhos em `src/components/BadgeArt.tsx` (SVG, só cores da marca). As 40 da segunda leva ficam em `badgeArt2.tsx`, e a paleta e as peças comuns em `badgeParts.tsx`. Para criar uma conquista nova, acrescente uma linha em `BADGES`, um tema em `THEMES` e uma ilustração em `ART`.
- Tudo sai do histórico que os dois celulares já dividem, então não tem tabela nova no banco. Cada celular guarda no localStorage (`home-org:badges`) as que já ganhou e as que já comemorou.
- As de **Cantos da casa** reconhecem o canto pelo nome do cômodo da tarefa (`cornersOf` em `badges.ts`). Se um cômodo ganhar um nome bem diferente (ex.: "Lavanderia" virar "Fundos"), acrescente a palavra ali.
- As de **A dois** só olham se os dois participaram. Não comparam quem fez mais.
- Antes da primeira leitura do Supabase o app não comemora nada, para os dados de exemplo não liberarem conquistas.

## Estado atual

Os dois celulares veem a mesma lista pelo Supabase. Cada um entra com o próprio e-mail e senha e o app descobre quem é pela tabela `members`.

- O localStorage continua como cache, então o app abre e funciona sem internet. O que mudar offline sobe quando a conexão volta.
- Cada mudança envia ao banco só as linhas que mudaram (`src/data/remote.ts`). O outro celular recebe na hora pelo Realtime.
- Quando o app volta para a frente, ou a internet volta, ele lê tudo de novo e junta com o que ainda não subiu.
- Na primeira vez, se o banco estiver vazio, o celular sobe os dados que já tem. Se o banco já tiver a casa, ela substitui os dados locais.
- Sem `.env.production` (ex.: `npm run dev` sem variáveis) o app volta ao modo só local, com a escolha manual de quem usa o celular.

## Banco de dados (Supabase)

Os arquivos ficam em `supabase/`. Passo a passo para criar:

1. Em supabase.com, crie um projeto novo (plano grátis, região São Paulo).
2. No **SQL Editor**, cole e rode `supabase/schema.sql` inteiro. Depois rode `supabase/maintenance.sql`.
3. Em **Authentication > Sign In / Providers**, deixe o login por e-mail ligado e desligue **Confirm email** (o e-mail padrão do Supabase é limitado, e no iPhone o link abre no Safari, fora do app instalado). Quem protege os dados é a tabela `members`. Em **URL Configuration**, coloque `https://neybarao.github.io/home-org/` como Site URL.
4. Em **Project Settings > API**, copie a URL do projeto e a chave **publishable** (nunca a secret) para um arquivo `.env.production` na raiz:
   ```
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_KEY=sb_publishable_...
   ```
   A chave publishable foi feita para ficar no navegador; quem protege os dados é o RLS do `schema.sql`.
5. Depois que cada um criar a conta e entrar no app pela primeira vez, libere os dois no SQL Editor (os ids estão em **Authentication > Users**):
   ```sql
   insert into public.members (user_id, person) values
     ('ID-DO-NEY', 'ney'),
     ('ID-DA-CLEIDE', 'cleide');
   ```

### Notificações push

- `supabase/push.sql`: tabela `push_subscriptions`, gatilho em `occurrences` (avisa o outro quando alguém assume ou solta uma tarefa), gatilho em `templates` (avisa quando alguém cria uma tarefa extra ou coloca uma tarefa da rotina no nome do outro) e o pg_cron que a cada 5 minutos confere quem chegou no horário do lembrete do dia.
- `supabase/functions/push`: a Edge Function que envia os avisos. Ela gera as chaves VAPID sozinha na primeira chamada e guarda no schema `private`. Publicada com `verify_jwt` desligado: o gatilho e o cron se identificam com um segredo gerado no banco, e o teste do app confere o login.
- A função usa cópias de `src/lib` (agenda). Ao mudar essa lógica, rode `npm run push:lib` e publique a função de novo.
- No app, em **Ajustes > Notificações**. No iPhone só funciona com o app instalado na tela inicial (iOS 16.4 ou mais novo).

### Pausa do plano grátis

O Supabase pausa projetos grátis com pouca atividade em 7 dias. Igual ao BoraLah, dois workflows evitam isso:

- `keepalive.yml`: uma leitura leve a cada 4 horas.
- `keepalive-madrugada.yml`: por volta das 3h cria e altera um registro fictício numa tabela separada (`recycle`), espera 30 minutos e apaga.

Os dois só rodam depois que o `.env.production` existir. O GitHub pode desligar tarefas agendadas em repositórios parados por muito tempo; se a pausa acontecer, reative o projeto no painel do Supabase (os dados não se perdem) e rode os workflows de novo.

## Desenvolvimento

```bash
npm install
npm run dev     # servidor local
npm test        # testes da agenda, da sincronização e das telas
npm run build
```

Os testes de tela (`*.test.tsx`) abrem o app inteiro num navegador simulado (jsdom), com uma casa de exemplo e a data fixa em `src/test/app.tsx`. Eles tocam nos botões como uma pessoa e conferem o que aparece e o que fica salvo, não cores, medidas nem animações. Nenhum teste fala com o Supabase: as chaves ficam vazias e qualquer acesso à rede derruba o teste. O deploy só publica se todos passarem.

Stack: Vite, React, TypeScript, Tailwind e vite-plugin-pwa.
