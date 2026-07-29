## Objetivo

Transformar o painel atual (um único usuário, planilhas CSV) em um sistema multi-unidade:

- Cada unidade tem seu próprio cadastro e vê **apenas** sua agenda.
- Um usuário **master** vê tudo e gerencia unidades.
- Novas unidades se cadastram sozinhas e ficam **pendentes até aprovação** do master.
- Login por **e-mail/senha e Google**.
- Agendamentos podem vir do **Google Agenda de cada unidade** e/ou das **planilhas CSV** já existentes.

## Como vai funcionar (visão do usuário)

```text
Visitante -> "Criar conta da unidade" (nome da unidade + e-mail/senha ou Google)
          -> tela "Cadastro em análise"
Master    -> lista de solicitações -> Aprovar / Recusar
Unidade   -> painel só com seus dados
             - aba Planilhas: cadastra links CSV (como hoje)
             - aba Google Agenda: botão "Conectar Google Agenda", escolhe calendários
Master    -> painel consolidado + seletor "Todas as unidades / Unidade X"
```

## Etapas

**1. Base de dados e permissões**
- Tabelas: `unidades` (nome, status pendente/aprovada/recusada), `perfis` (usuário → unidade), `user_roles` (papéis `master` / `unidade`, em tabela separada por segurança) e função `has_role`.
- `fontes` passa a pertencer a uma unidade (`unidade_id`), migrando os registros atuais para uma unidade inicial.
- Nova tabela para as agendas Google conectadas por unidade e a tabela de conexões criptografadas por usuário.
- Regras de acesso: cada usuário só lê/escreve dados da sua unidade; master enxerga e gerencia tudo.
- O primeiro usuário (você) recebe o papel master.

**2. Autenticação**
- Tela de login ganha aba "Criar conta da unidade" e botão "Entrar com Google".
- Ativação do provedor Google no backend no mesmo passo.
- Após login: master → painel geral; unidade aprovada → painel da unidade; unidade pendente/recusada → tela de status.

**3. Área do master**
- Página "Unidades": solicitações pendentes (aprovar/recusar), lista de unidades ativas, remover unidade/usuário.
- Painel do master com filtro por unidade (ou consolidado).

**4. Google Agenda por unidade**
- Uso do conector de usuário do Google Calendar: cada unidade autoriza sua **própria** conta Google (nada é compartilhado entre unidades).
- Tela para conectar/desconectar e escolher quais calendários entram no painel.
- Os eventos viram agendamentos: título → nome, horário → data da visita, criação do evento → data de contato, descrição/convidados → telefone/idade quando disponíveis.

**5. Unificação dos dados**
- A sincronização passa a juntar CSV + Google Agenda, marcando a origem de cada registro.
- KPIs, gráficos, tabela e exportação Excel continuam iguais, agora filtrados por unidade.

## Detalhes técnicos

- Papéis em `user_roles` + função `SECURITY DEFINER has_role` (evita recursão em RLS e escalada de privilégio).
- Todas as tabelas novas com GRANTs explícitos e RLS por `unidade_id`.
- Sincronização em `createServerFn` autenticado; leitura do Google via `callAsAppUser` com a chave de conexão do usuário guardada criptografada no servidor.
- Rotas do master em subárvore protegida com verificação de papel no servidor (não só na UI).
- Google Calendar exige a configuração de um cliente OAuth do conector — vou pedir essa aprovação durante a implementação.

## Fora do escopo agora

Edição de agendamentos dentro do painel (a agenda continua sendo a fonte de verdade) e convites por e-mail para membros extras da mesma unidade.
