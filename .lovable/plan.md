# Agenda: catálogo de serviços, produtos, vendedor e correções na grade

## O que muda para o usuário

**1. Campos com menu suspenso**
- "Origem do contato" vira lista: Instagram, Facebook, Indicação, WhatsApp, Google, Passou na frente, Retorno, Outro (com campo livre quando escolher "Outro").
- "Forma de pagamento" vira lista: Pix, Dinheiro, Cartão de débito, Cartão de crédito, Transferência, Plano de sessões, Outro.

**2. Cadastro de serviços (com valor)**
- Nova seção em "Cadastros": Serviços — nome, especialidade (opcional), duração padrão e valor.
- No agendamento, escolher o serviço preenche automaticamente o valor da sessão e a duração (fim do horário), ainda editáveis.

**3. Produtos e venda casada**
- Nova seção em "Cadastros": Produtos — nome, valor e percentual de comissão (padrão 10%, usado para chás e shots).
- Na visita, um bloco "Produtos vendidos": adicionar itens com quantidade; o total da visita passa a ser serviço + produtos, mostrado no modal.

**4. Vendedor e comissão**
- Campo "Vendedor" na visita (lista de especialistas + demais usuários da unidade cadastrados como vendedor — usa a lista de especialistas ativos e um campo livre para nomes fora do cadastro).
- Comissão calculada por produto (percentual do próprio produto, padrão 10%) e exibida no modal e no portfólio do cliente.

**5. Busca de cliente no agendamento**
- O seletor de cliente vira campo de busca com filtro por nome/telefone e opção "➕ Novo cliente".

**6. Intercalar a cada 30 minutos**
- A regra de conflito passa a bloquear apenas quando o horário inicial é exatamente o mesmo para o mesmo especialista/sala. Sobreposições parciais (ex.: 14:30 quando já existe 14:00–15:00) passam a ser permitidas, com aviso não bloqueante.
- A checagem de lotação de salas/especialistas continua valendo apenas para mesmo horário de início.

**7. Vários profissionais na mesma especialidade**
- A célula da grade deixa de mostrar só a primeira visita: passa a listar todas as visitas daquela especialidade no horário, uma ao lado da outra, identificando o profissional em cada card.

## Detalhes técnicos

Banco (uma migração):
- `servicos` (unidade_id, nome, especialidade_id, duracao_min, valor, ativo)
- `produtos` (unidade_id, nome, valor, comissao_pct default 10, ativo)
- `visita_produtos` (unidade_id, visita_id, produto_id, quantidade, valor_unit, comissao_pct)
- `visitas`: novas colunas `servico_id`, `vendedor` (texto)
- GRANTs para authenticated/service_role, RLS por `minha_unidade()`/`has_role(master)` no mesmo padrão das tabelas existentes; triggers de `updated_at`.

Código:
- `src/lib/types.ts`: tipos `Servico`, `Produto`, `VisitaProduto`; campos novos em `Visita` e em `AgendaDados`.
- `src/lib/agenda.server.ts`: carregar serviços, produtos e itens vendidos junto do resto; ajustar `conflito`/`checarLotacao` para comparar apenas horário de início.
- `src/lib/agenda.functions.ts`: CRUD de serviços e produtos; salvar itens da visita junto ao salvar visita.
- `src/routes/_authenticated/agenda.tsx`: selects de origem/forma de pagamento, busca de cliente, seleção de serviço, bloco de produtos, campo vendedor, e célula da grade renderizando múltiplas visitas.
- `src/lib/pdfCliente.ts`: incluir produtos e total no prontuário.
