import React, { useState, useMemo, useDeferredValue } from "react";

/* ══════════════════════════════════════════════════════════════
   ECONOMIC MODEL / MODELO ECONÔMICO
   Core:  m = (1−d) − F / (H × U × R)

   VARIABLES is the single source of truth and carries both
   languages. State is held in base currency (BRL); display
   converts. Portable as src/model/variableDictionary.ts
   ══════════════════════════════════════════════════════════════ */

export const CURRENCIES = {
  BRL: { code: "BRL", sym: "R$", name: { en: "Brazilian real", pt: "Real" } },
  EUR: { code: "EUR", sym: "€", name: { en: "Euro", pt: "Euro" } },
  GBP: { code: "GBP", sym: "£", name: { en: "Pound sterling", pt: "Libra" } },
};
/* units of base currency (BRL) per one unit of the listed currency */
export const DEFAULT_FX = { BRL: 1, EUR: 6.2, GBP: 7.2 };

const MEAS = {
  annualAvg: { en: "Annual average", pt: "Média anual" },
  annual: { en: "Annual", pt: "Anual" },
  monthly: { en: "Monthly", pt: "Mensal" },
  perProject: { en: "Per project", pt: "Por projeto" },
  perClose: { en: "Per project close", pt: "Por fechamento de projeto" },
  point: { en: "Point in time", pt: "Pontual" },
  rolling: { en: "Rolling", pt: "Móvel" },
};
const REV = {
  monthly: { en: "Monthly", pt: "Mensal" },
  quarterly: { en: "Quarterly", pt: "Trimestral" },
  annual: { en: "Annual", pt: "Anual" },
};

export const GROUPS = [
  { id: "capacity", name: { en: "Capacity", pt: "Capacidade" } },
  { id: "demand", name: { en: "Demand and price", pt: "Demanda e preço" } },
  { id: "cost", name: { en: "Costs", pt: "Custos" } },
  { id: "outcome", name: { en: "Outcome", pt: "Resultado" } },
  { id: "boundary", name: { en: "Boundaries", pt: "Limites" } },
  { id: "diagnostic", name: { en: "Diagnostics", pt: "Diagnóstico" } },
];

export const VARIABLES = [
  { id: "deliveryFte", field: "fte", symbol: "Nₑ", group: "capacity", type: "input", modelStatus: "active",
    unit: { en: "people", pt: "pessoas" },
    name: { en: "Delivery FTE", pt: "FTE de entrega" },
    definition: {
      en: "Average number of people dedicated to client delivery in the period, expressed in full-time equivalents.",
      pt: "Número médio de pessoas dedicadas à entrega ao cliente no período, em equivalente de tempo integral." },
    horizon: { measurement: "annualAvg", latency: 4, review: "quarterly",
      latencyNote: { en: "recruitment plus ramp to productivity", pt: "recrutamento mais rampa até produtividade" } },
    pitfall: {
      en: "Counting heads instead of a weighted average. Someone who joined in July is worth 0.5 FTE for the year, not 1.",
      pt: "Contar cabeças em vez de média ponderada. Quem entrou em julho vale 0,5 FTE no ano, não 1." },
    source: { en: "Payroll, by workforce pool", pt: "Folha de pagamento, por pool de força de trabalho" } },

  { id: "availableHoursPerFte", field: "hoursPerFte", symbol: "h", group: "capacity", type: "input", modelStatus: "active",
    unit: { en: "h/year", pt: "h/ano" },
    name: { en: "Available hours per FTE", pt: "Horas disponíveis por FTE" },
    definition: {
      en: "Hours per year a delivery person actually has free for work, after holiday, public holidays, leave and training.",
      pt: "Horas por ano que uma pessoa de entrega tem efetivamente livres para trabalho, após férias, feriados, licenças e formação." },
    horizon: { measurement: "annual", latency: 12, review: "annual",
      latencyNote: { en: "changes through holiday policy or working hours", pt: "muda por política de férias ou jornada" } },
    pitfall: {
      en: "Using contractual hours instead of available ones. In Brazil, 1,760 contractual hours become roughly 1,500 available — a 15% error in the denominator of everything. The number also differs by country: São Paulo, London and Rotterdam cannot share the same assumption.",
      pt: "Usar horas contratuais em vez de disponíveis. No Brasil, 1.760 contratuais viram cerca de 1.500 disponíveis — 15% de erro no denominador de tudo. E o número difere por país: São Paulo, Londres e Roterdã não podem compartilhar a mesma premissa." },
    source: { en: "Local calendar and holiday policy, by studio", pt: "Calendário local e política de férias, por estúdio" } },

  { id: "clientDeliveryAllocation", field: "deliveryAllocation", symbol: "α", group: "capacity", type: "input", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Client delivery allocation", pt: "Alocação para entrega" },
    definition: {
      en: "Share of available hours directed at client work rather than management, proposals or internal development. Available hours are not automatically client-delivery capacity: senior and leadership roles may dedicate substantial time to management, sales, innovation and internal work.",
      pt: "Fração das horas disponíveis destinada a trabalho de cliente, e não a gestão, proposta ou desenvolvimento interno. Horas disponíveis não são automaticamente capacidade de entrega: papéis sêniores e de liderança podem dedicar parte substancial do tempo a gestão, vendas, inovação e trabalho interno." },
    horizon: { measurement: "annual", latency: 3, review: "quarterly",
      latencyNote: { en: "changes through role redesign", pt: "muda por redesenho de papel" } },
    pitfall: {
      en: "Two traps. Assuming 100% for senior people — a practice director at 40% allocation is normal and healthy, and forcing 80% destroys the pipeline. And the gaming vector: lowering allocation shrinks the denominator of utilization, so U rises with no change in revenue or EBITDA. Moving allocation from 100% to 80% at constant billable hours lifts utilization from 72% to 90% for free. If utilization is a target and allocation is editable, this is the first exit anyone will find.",
      pt: "Duas armadilhas. Assumir 100% para pessoas sêniores — um diretor de prática com 40% de alocação é normal e saudável, e forçar 80% destrói o pipeline. E o vetor de manipulação: reduzir a alocação encolhe o denominador da utilização, então U sobe sem nenhuma mudança em receita ou EBITDA. Ir de 100% para 80% de alocação com as mesmas horas vendidas leva a utilização de 72% para 90% de graça. Se utilização for meta e alocação for editável, é a primeira porta de saída que alguém vai encontrar." },
    source: { en: "Role definition, by pool", pt: "Definição de papel, por pool" } },

  { id: "managedDeliveryCapacityHours", symbol: "H", group: "capacity", type: "derived", modelStatus: "active",
    unit: { en: "h/year", pt: "h/ano" },
    name: { en: "Managed delivery capacity", pt: "Capacidade de entrega gerenciada" },
    definition: {
      en: "Total delivery hours available in committed internal capacity. This is the denominator of utilization.",
      pt: "Total de horas de entrega disponíveis na capacidade interna comprometida. É o denominador da utilização." },
    formula: "H = Nₑ × h × α",
    horizon: { measurement: "annual", latency: 4, review: "quarterly",
      latencyNote: { en: "inherits hiring latency", pt: "herda a latência de contratação" } },
    pitfall: {
      en: "Including project freelancers in the denominator. External capacity performs billable work but is not committed capacity — including it dilutes utilization artificially and hides internal idle time.",
      pt: "Incluir freelancer de projeto no denominador. Capacidade externa executa trabalho faturável mas não é capacidade comprometida — incluí-la dilui a utilização artificialmente e esconde ociosidade interna." },
    source: { en: "Derived from pools with internal capacity treatment", pt: "Derivada dos pools com tratamento de capacidade interna" } },

  { id: "internalBillableUtilization", field: "U", symbol: "U", group: "demand", type: "input", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Internal billable utilization", pt: "Utilização faturável interna" },
    definition: {
      en: "Share of managed capacity actually booked against billable client work.",
      pt: "Fração da capacidade gerenciada efetivamente apontada em trabalho faturável ao cliente." },
    formula: "U = internal billable hours ÷ H    ·    H = Nₑ × h × α",
    horizon: { measurement: "monthly", latency: 1, review: "monthly",
      latencyNote: { en: "responds in weeks — the fastest variable in the model", pt: "responde em semanas — a variável mais rápida do modelo" } },
    pitfall: {
      en: "Becoming a standalone target. Utilization rises when people book hours instead of creating value, hoard work, and resist investing in pipeline and IP. Any utilization target must travel with realized rate, or it erodes precisely what it was meant to protect.",
      pt: "Virar meta isolada. Utilização sobe quando as pessoas apontam horas em vez de criar valor, acumulam trabalho e resistem a investir em pipeline e IP. Toda meta de utilização precisa vir acompanhada da tarifa realizada, senão ela corrói exatamente aquilo que deveria proteger." },
    source: { en: "Time tracking, reconciled against invoicing", pt: "Apontamento de horas, reconciliado com faturamento" } },

  { id: "netRevenuePerBillableHour", field: "R", symbol: "R", group: "demand", type: "input", modelStatus: "active", money: true,
    unit: { en: "per hour", pt: "por hora" },
    name: { en: "Blended realized net rate", pt: "Tarifa líquida realizada combinada" },
    definition: {
      en: "Net revenue actually obtained per total billable hour, combining internal and external delivery capacity. Not the rate card and not the rate sold — what was left after everything.",
      pt: "Receita líquida efetivamente obtida por hora faturável total, combinando capacidade interna e externa de entrega. Não é tarifa de tabela nem tarifa vendida — é o que sobrou depois de tudo." },
    formula: "R = NR ÷ (H × U + Hₓ)",
    engineNote: { en: "One blended rate applies to internal and external hours alike. Separate internal and external selling rates are a future model extension.",
      pt: "Uma tarifa combinada se aplica igualmente a horas internas e externas. Tarifas de venda separadas para interna e externa são extensão futura do modelo." },
    horizon: { measurement: "perClose", latency: 9, review: "annual",
      latencyNote: { en: "only moves on the contract renewal cycle", pt: "só muda no ciclo de renovação de contratos" } },
    pitfall: {
      en: "Using the rate card. The gap between listed and realized rate is typically 10 to 25%, and any model fed by the rate card overstates margin by exactly that much.",
      pt: "Usar rate card. A diferença entre tarifa de tabela e realizada é tipicamente de 10 a 25%, e todo modelo alimentado por tabela superestima margem exatamente nessa proporção." },
    source: { en: "Recognized revenue ÷ booked hours, by project", pt: "Receita reconhecida ÷ horas apontadas, por projeto" } },

  { id: "realizationRate", symbol: "ρ", group: "demand", type: "diagnostic", modelStatus: "diagnostic",
    unit: { en: "%", pt: "%" },
    name: { en: "Realization", pt: "Realização" },
    definition: {
      en: "Ratio of realized rate to sold rate. Measures leakage between what was contracted and what was collected.",
      pt: "Razão entre a tarifa realizada e a tarifa vendida. Mede o vazamento entre o que foi contratado e o que foi recebido." },
    formula: "ρ = realized R ÷ sold R",
    horizon: { measurement: "perClose", latency: 3, review: "monthly",
      latencyNote: { en: "responds to scope and billing discipline", pt: "responde a disciplina de escopo e faturamento" } },
    pitfall: {
      en: "Not measuring it. This is the only margin lever that asks nothing of the market or the team — only discipline on scope, change orders and collection. Usually the cheapest and the least observed.",
      pt: "Não medir. É a única alavanca de margem que não exige nada do mercado nem da equipe — só disciplina de escopo, de aditivo e de cobrança. Costuma ser a mais barata e a menos observada." },
    source: { en: "Signed proposal versus recognized revenue", pt: "Proposta assinada versus receita reconhecida" } },

  { id: "revenueTaxRate", field: "t", symbol: "t", group: "demand", type: "input", modelStatus: "active", money: false,
    unit: { en: "%", pt: "%" },
    name: { en: "Revenue tax rate", pt: "Imposto sobre receita" },
    definition: {
      en: "Taxes levied on billings that sit above EBITDA and separate gross revenue from net revenue. In Brazil today: PIS, COFINS and ISS. Profit taxes such as IRPJ and CSLL sit below EBITDA and must not be included here.",
      pt: "Tributos incidentes sobre o faturamento que ficam acima do EBITDA e separam receita bruta de receita líquida. No Brasil hoje: PIS, COFINS e ISS. Tributos sobre lucro como IRPJ e CSLL ficam abaixo do EBITDA e não entram aqui." },
    formula: "net revenue = gross revenue × (1 − t)",
    engineNote: { en: "Active as a translation layer only. It never touches costs, margin or the feasible region — the engine still runs entirely on Net Revenue. Its one structural effect is converting demand entered on a gross basis into the net basis the constraints use.",
      pt: "Ativa apenas como camada de tradução. Não toca custos, margem nem a região viável — o motor continua rodando inteiramente sobre Receita Líquida. Seu único efeito estrutural é converter a demanda informada em base bruta para a base líquida que as restrições usam." },
    horizon: { measurement: "annual", latency: 12, review: "annual",
      latencyNote: { en: "changes through tax regime or legislation", pt: "muda por regime tributário ou legislação" } },
    pitfall: {
      en: "Two errors, both common. First, folding IRPJ and CSLL into this rate: they are profit taxes, they sit below EBITDA, and including them double-charges the model. Second, comparing gross pipeline against net required revenue without converting — the gap is 10 to 15% and nobody notices. Also note the rate is not one number over time: Brazilian service firms face a transition from ISS plus cumulative PIS/COFINS toward the full dual VAT, and payroll generates no credit.",
      pt: "Dois erros, ambos comuns. Primeiro, embutir IRPJ e CSLL nesta alíquota: são tributos sobre lucro, ficam abaixo do EBITDA, e incluí-los cobra o modelo duas vezes. Segundo, comparar pipeline bruto com receita líquida exigida sem converter — a diferença é de 10 a 15% e ninguém percebe. Note ainda que a alíquota não é um número único no tempo: empresas de serviços no Brasil enfrentam a transição do ISS mais PIS/COFINS cumulativo para o IVA dual cheio, e folha não gera crédito." },
    source: { en: "Accounting, by studio and by tax regime — Simples, Lucro Presumido or Lucro Real produce different rates, and the rate carries a date", pt: "Contabilidade, por estúdio e por regime — Simples, Lucro Presumido ou Lucro Real produzem alíquotas diferentes, e a alíquota carrega uma data" } },

  { id: "fxRate", symbol: "fx", group: "demand", type: "input", modelStatus: "display",
    unit: { en: "base per unit", pt: "base por unidade" },
    name: { en: "FX rate", pt: "Taxa de câmbio" },
    engineNote: { en: "Display only. Conversion is linear and never mutates stored model values.",
      pt: "Apenas exibição. A conversão é linear e nunca altera os valores armazenados do modelo." },
    definition: {
      en: "Rate used to translate a studio's local currency into the reporting currency of the consolidated model.",
      pt: "Taxa usada para converter a moeda local de um estúdio para a moeda de reporte do modelo consolidado." },
    horizon: { measurement: "point", latency: 0, review: "quarterly",
      latencyNote: { en: "moves daily and sits outside anyone's control", pt: "move diariamente e está fora do controle de qualquer um" } },
    pitfall: {
      en: "Reading it as a display setting. Conversion is linear, so it changes no decision inside a single studio — but in consolidation it moves a studio's contribution with nothing operational having changed. Translation exposure is a real risk that deserves its own line, not a dropdown.",
      pt: "Ler como configuração de exibição. A conversão é linear, então não muda nenhuma decisão dentro de um estúdio — mas na consolidação ela move a contribuição de um estúdio sem que nada operacional tenha mudado. Exposição cambial é risco real e merece linha própria, não um seletor." },
    source: { en: "Treasury, closing or average rate by policy", pt: "Tesouraria, taxa de fechamento ou média conforme política" } },

  { id: "grossRevenue", symbol: "GR", group: "demand", type: "derived", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Gross revenue", pt: "Receita bruta" },
    definition: {
      en: "Amount actually billed to clients, before taxes on revenue. This is the number that appears on invoices, in the CRM and in contracts — but never inside the economic engine.",
      pt: "Valor efetivamente faturado aos clientes, antes dos impostos sobre receita. É o número que aparece em notas fiscais, no CRM e em contratos — mas nunca dentro do motor econômico." },
    formula: "GR = NR ÷ (1 − t)",
    engineNote: { en: "Derived for translation only. No gross figure enters any cost, margin or constraint calculation.",
      pt: "Derivada apenas para tradução. Nenhum valor bruto entra em cálculo de custo, margem ou restrição." },
    horizon: { measurement: "monthly", latency: 6, review: "monthly",
      latencyNote: { en: "inherits net revenue, plus the tax rate in force", pt: "herda a receita líquida, mais a alíquota vigente" } },
    pitfall: {
      en: "Letting it leak into margin conversations. A margin computed on gross revenue is a different and lower number than the same margin on net, and mixing the two across screens is how organizations end up arguing about which figure is right.",
      pt: "Deixar vazar para conversas de margem. Uma margem calculada sobre receita bruta é um número diferente e menor que a mesma margem sobre líquida, e misturar as duas entre telas é como organizações acabam discutindo qual número está certo." },
    source: { en: "Invoicing", pt: "Faturamento" } },

  { id: "netRevenue", symbol: "NR", group: "demand", type: "derived", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Net revenue", pt: "Receita líquida" },
    definition: {
      en: "Revenue after taxes on billings. The base for every margin in the model.",
      pt: "Receita após impostos sobre faturamento. É a base de todas as margens do modelo." },
    formula: "NR = (H × U + Hₓ) × R",
    horizon: { measurement: "monthly", latency: 6, review: "monthly",
      latencyNote: { en: "inherits the slowest of H, U and R", pt: "herda a latência mais lenta entre H, U e R" } },
    pitfall: {
      en: "Mixing gross and net across screens. Pick one base and hold it throughout the model.",
      pt: "Misturar bruta e líquida entre telas. Escolha uma base e mantenha em todo o modelo." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "nonLinearRevenue", symbol: "NL", group: "demand", type: "input", modelStatus: "future", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Non-linear revenue", pt: "Receita não-linear" },
    definition: {
      en: "Revenue that is not hours times rate: licensing, product, subscription, scalable training, royalties. Grows without consuming delivery capacity.",
      pt: "Receita que não é produto de horas por tarifa: licenciamento, produto, assinatura, formação escalável, royalty. Cresce sem consumir capacidade de entrega." },
    formula: "m = [NR(1−d) − Hₓ × cₓ + NL − F] ÷ (NR + NL)",
    engineNote: { en: "Documented but not active in the V0.5 engine. The current model is purely hours × rate.",
      pt: "Documentada mas não ativa no motor V0.5. O modelo atual é puramente horas × tarifa." },
    horizon: { measurement: "annual", latency: 18, review: "annual",
      latencyNote: { en: "the asset has to exist before it can be sold", pt: "exige criar o ativo antes de vender" } },
    pitfall: {
      en: "Treating it as ordinary revenue. Direct cost is near zero but creation cost is sunk and front-loaded — it raises the floor today against an uncertain return later. It is the only lever that improves margin and loosens the operating constraints at the same time.",
      pt: "Tratar como receita comum. Tem custo direto próximo de zero mas custo de criação afundado e antecipado — sobe o piso hoje contra retorno incerto depois. É a única alavanca que melhora margem e afrouxa as restrições operacionais ao mesmo tempo." },
    source: { en: "Licensing, subscription and product contracts", pt: "Contratos de licença, assinatura e produto" } },

  { id: "directProjectCostRatio", field: "d", symbol: "d", group: "cost", type: "input", modelStatus: "active",
    unit: { en: "% of net revenue", pt: "% da receita líquida" },
    name: { en: "Direct project cost", pt: "Custo direto de projeto" },
    definition: {
      en: "Other direct costs incurred specifically because of projects: travel, subcontracting, dedicated licences, expenses. Excludes external delivery capacity, which is modelled explicitly as hours × cost. They disappear when the project does.",
      pt: "Demais custos diretos incorridos por causa de projetos: viagem, subcontratação, licenças dedicadas, despesas. Exclui capacidade de entrega externa, modelada explicitamente como horas × custo. Somem quando o projeto some." },
    horizon: { measurement: "monthly", latency: 1, review: "quarterly",
      latencyNote: { en: "tracks project volume", pt: "acompanha o volume de projetos" } },
    pitfall: {
      en: "Double counting external delivery. Once external hours are modelled explicitly, freelancer cost must be removed from this ratio — otherwise it is charged twice, and the error is always optimistic.",
      pt: "Dupla contagem da entrega externa. Uma vez que as horas externas são modeladas explicitamente, o custo de freelancer precisa sair desta razão — senão ele é cobrado duas vezes, e o erro é sempre otimista." },
    source: { en: "Direct cost ledger, by project", pt: "Razão de custos diretos, por projeto" } },

  { id: "deliveryPayroll", field: "pFim", symbol: "P_del", group: "cost", type: "input", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Delivery payroll", pt: "Folha de entrega" },
    definition: {
      en: "Fully loaded cost of delivery people funded on a fixed basis, including burden, benefits and provisions.",
      pt: "Custo total carregado das pessoas de entrega financiadas de forma fixa, incluindo encargos, benefícios e provisões." },
    horizon: { measurement: "annual", latency: 4, review: "quarterly",
      latencyNote: { en: "rising is immediate, falling requires notice periods", pt: "subir é imediato, descer exige aviso prévio" } },
    pitfall: {
      en: "Using base salary instead of loaded cost. In Brazil the factor is 1.7 to 1.8 — a model fed by salary understates payroll by nearly half.",
      pt: "Usar salário base em vez de custo carregado. No Brasil o fator é de 1,7 a 1,8 vez — um modelo alimentado por salário subestima a folha em quase metade." },
    source: { en: "Payroll, by workforce pool", pt: "Folha, por pool de força de trabalho" } },

  { id: "structureCost", field: "pMeio", symbol: "P_str", group: "cost", type: "input", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Structure cost", pt: "Estrutura" },
    definition: {
      en: "Cost of people who do not deliver to clients: administration, finance, legal, people, systems, corporate leadership.",
      pt: "Custo das pessoas que não entregam ao cliente: administração, finanças, jurídico, pessoas, sistemas, liderança corporativa." },
    horizon: { measurement: "annual", latency: 3, review: "quarterly",
      latencyNote: { en: "more flexible than delivery, less than overhead", pt: "mais flexível que entrega, menos que overhead" } },
    pitfall: {
      en: "Letting it grow proportionally with revenue. Structure should grow in steps, not on a ramp — if it tracks revenue point for point, margin never scales.",
      pt: "Deixar crescer proporcionalmente à receita. Estrutura deve crescer em degraus, não em rampa — se acompanha a receita ponto a ponto, a margem nunca escala." },
    source: { en: "Shared services pool payroll", pt: "Folha dos pools de serviços compartilhados" } },

  { id: "nonPeopleOverhead", field: "overhead", symbol: "O", group: "cost", type: "input", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Non-people overhead", pt: "Overhead não-pessoas" },
    definition: {
      en: "Fixed operating costs that are not payroll: premises, systems, corporate licences, recurring services.",
      pt: "Custos operacionais fixos que não são folha: locação, sistemas, licenças corporativas, serviços recorrentes." },
    horizon: { measurement: "annual", latency: 6, review: "annual",
      latencyNote: { en: "locked into contracts and lease terms", pt: "preso a contratos e prazos de locação" } },
    pitfall: {
      en: "Assuming it is easy to cut. Leases and licences usually carry long lock-ins — this is often the most rigid part of the fixed cost base.",
      pt: "Assumir que é facilmente cortável. Locação e licenças costumam ter carência longa — é frequentemente a parte mais rígida do custo fixo." },
    source: { en: "Contracts and expense ledger", pt: "Contratos e razão de despesas" } },

  { id: "globalSharedAllocation", field: "shared", symbol: "S", group: "cost", type: "input", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Global shared allocation", pt: "Rateio global" },
    definition: {
      en: "Share of corporate shared costs attributed to the studio: global leadership, finance, systems, brand.",
      pt: "Parcela dos custos corporativos compartilhados atribuída ao estúdio: liderança global, finanças, sistemas, marca." },
    horizon: { measurement: "annual", latency: 12, review: "annual",
      latencyNote: { en: "changes through allocation policy, not local decision", pt: "muda por política de alocação, não por decisão local" } },
    pitfall: {
      en: "Counting it twice in consolidation. Shared cost enters global consolidated exactly once, regardless of how it was allocated across studios.",
      pt: "Contar duas vezes na consolidação. O custo compartilhado entra uma única vez no consolidado global, independentemente de como foi rateado entre estúdios." },
    source: { en: "Corporate allocation policy", pt: "Política de alocação corporativa" } },

  { id: "fixedOperatingCost", symbol: "F", group: "cost", type: "derived", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Fixed operating cost", pt: "Custo fixo operacional" },
    definition: {
      en: "All structure funded independently of project volume. The floor the operation must cover before generating any result.",
      pt: "Toda estrutura financiada independentemente do volume de projetos. É o piso que a operação precisa cobrir antes de gerar resultado." },
    formula: "F = P_del + P_str + O + S",
    horizon: { measurement: "annual", latency: 4, review: "quarterly",
      latencyNote: { en: "asymmetric: rises immediately, falls slowly", pt: "assimétrico: sobe imediato, desce devagar" } },
    pitfall: {
      en: "Treating it as a single number. Two firms with the same F and different elasticities are businesses with opposite risk — the shape of the cost matters as much as its size.",
      pt: "Tratar como número único. Duas empresas com o mesmo F e elasticidades diferentes são negócios de riscos opostos — a forma do custo importa tanto quanto o tamanho." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "fixedCostElasticity", field: "elasticity", symbol: "e", group: "cost", type: "input", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Fixed cost elasticity", pt: "Elasticidade do custo fixo" },
    definition: {
      en: "Share of fixed cost that disappears within ninety days if demand falls. Contractors and project freelancers go; permanent staff and leases do not.",
      pt: "Fração do custo fixo que desaparece em noventa dias caso a demanda caia. PJ e freelancer de projeto somem; CLT e locação não." },
    horizon: { measurement: "point", latency: 18, review: "annual",
      latencyNote: { en: "changes through contract composition, not a single decision", pt: "muda pela composição contratual, não por decisão isolada" } },
    pitfall: {
      en: "Confusing it with accounting variable cost. Elasticity is an operational and contractual property, not a classification of employment type. It is the cheapest variable to move and the only one with no line in any report.",
      pt: "Confundir com custo variável contábil. Elasticidade é propriedade operacional e contratual, não classificação de razão social. É a variável mais barata de mexer e a única sem linha em nenhum relatório." },
    source: { en: "Contract-by-contract audit — typically not yet measured", pt: "Auditoria contrato a contrato — normalmente ainda não medida" } },

  { id: "savingsLatency", field: "latency", symbol: "L", group: "cost", type: "input", modelStatus: "active",
    unit: { en: "months", pt: "meses" },
    name: { en: "Savings latency", pt: "Latência da economia" },
    definition: {
      en: "Time between deciding to reduce cost and the saving actually reaching the result.",
      pt: "Tempo entre a decisão de reduzir custo e a economia efetivamente aparecer no resultado." },
    horizon: { measurement: "point", latency: 18, review: "annual",
      latencyNote: { en: "a property of the contracts in force", pt: "é propriedade dos contratos vigentes" } },
    pitfall: {
      en: "Ignoring it. Thirty per cent flexible cost with a six-month notice period is worth less than fifteen per cent flexible in thirty days.",
      pt: "Ignorá-la. Trinta por cento de custo flexível com aviso prévio de seis meses vale menos que quinze por cento flexível em trinta dias." },
    source: { en: "Termination and notice clauses", pt: "Cláusulas de rescisão e aviso prévio" } },

  { id: "externalDeliveryFte", field: "extFte", symbol: "Nₓ", group: "capacity", type: "input", modelStatus: "active",
    unit: { en: "FTF", pt: "FTF" },
    name: { en: "Full-time freelancers", pt: "Freelancers em tempo integral" },
    definition: {
      en: "Billable hours delivered by freelancers and associates who are not part of committed internal capacity. They add delivery volume without raising the committed cost floor.",
      pt: "Horas faturáveis entregues por freelancers e associados que não fazem parte da capacidade interna comprometida. Adicionam volume de entrega sem elevar o piso de custo comprometido." },
    formula: "Hₓ = Nₓ × hₓ    ·    billable hours = H × U + Hₓ",
    engineNote: { en: "Adds to billable volume and to net revenue, but never to H. Utilization stays a purely internal measure.",
      pt: "Soma ao volume faturável e à receita líquida, mas nunca a H. A utilização permanece uma medida puramente interna." },
    horizon: { measurement: "monthly", latency: 1, review: "monthly",
      latencyNote: { en: "the fastest capacity lever available — days to weeks", pt: "a alavanca de capacidade mais rápida disponível — dias a semanas" } },
    pitfall: {
      en: "Using external capacity to fix an internal utilization problem. Freelancers relieve a ceiling, not idleness. Adding them while internal utilization is below target buys volume the internal team should have delivered, and margin falls twice.",
      pt: "Usar capacidade externa para resolver problema de utilização interna. Freelancer alivia teto, não ociosidade. Contratá-los com a utilização interna abaixo da meta compra volume que o time interno deveria ter entregue, e a margem cai duas vezes." },
    source: { en: "Purchase orders and external delivery timesheets", pt: "Ordens de compra e apontamento de horas externas" } },

  { id: "externalHoursPerFte", field: "extHoursPerFte", symbol: "hₓ", group: "capacity", type: "input", modelStatus: "active",
    unit: { en: "h/year", pt: "h/ano" },
    name: { en: "Billable hours per freelancer", pt: "Horas faturáveis por freelancer" },
    definition: {
      en: "Billable hours a full-time freelancer delivers in a year. Higher than an employee's available hours, because there is no paid holiday, no internal work and no allocation split — every hour engaged is a billable hour.",
      pt: "Horas faturáveis que um freelancer em tempo integral entrega no ano. Maior que as horas disponíveis de um empregado, porque não há férias remuneradas, trabalho interno nem divisão de alocação — toda hora contratada é hora faturável." },
    formula: "Hₓ = Nₓ × hₓ",
    horizon: { measurement: "annual", latency: 1, review: "quarterly",
      latencyNote: { en: "set at each engagement", pt: "definida a cada contratação" } },
    pitfall: {
      en: "Reusing the employee figure. An employee at 1,200 available hours and a freelancer at 1,500 billable hours are not comparable units, and equating them understates external capacity by a quarter.",
      pt: "Reaproveitar o número do empregado. Um empregado com 1.200 horas disponíveis e um freelancer com 1.500 horas faturáveis não são unidades comparáveis, e igualá-los subestima a capacidade externa em um quarto." },
    source: { en: "Engagement contracts", pt: "Contratos de contratação" } },

  { id: "externalDeliveryCostPerHour", field: "extCostPerHour", symbol: "cₓ", group: "cost", type: "input", modelStatus: "active", money: true,
    unit: { en: "per hour", pt: "por hora" },
    name: { en: "External delivery cost per hour", pt: "Custo da hora de entrega externa" },
    definition: {
      en: "Amount paid per billable hour of external delivery capacity, including agency fees and any pass-through charges.",
      pt: "Valor pago por hora faturável de capacidade de entrega externa, incluindo taxas de agência e repasses." },
    formula: "external cost = Hₓ × cₓ",
    horizon: { measurement: "perProject", latency: 1, review: "quarterly",
      latencyNote: { en: "repriced at each engagement", pt: "repactuado a cada contratação" } },
    pitfall: {
      en: "Comparing it directly with internal cost per hour. Internal payroll is already committed, so the marginal internal hour costs nothing extra; the marginal external hour costs its full rate. External capacity is more expensive per hour and cheaper in commitment — that is the whole trade.",
      pt: "Comparar diretamente com o custo interno por hora. A folha interna já está comprometida, então a hora interna marginal não custa nada a mais; a hora externa marginal custa a tarifa cheia. Capacidade externa é mais cara por hora e mais barata em compromisso — é essa a troca." },
    source: { en: "Contracts with freelancers and associates", pt: "Contratos com freelancers e associados" } },

  { id: "externalCapacityShare", symbol: "Hₓ/B", group: "diagnostic", type: "diagnostic", modelStatus: "diagnostic",
    unit: { en: "%", pt: "%" },
    name: { en: "External capacity share", pt: "Participação da capacidade externa" },
    definition: {
      en: "Share of total billable hours delivered by external capacity. A direct read on how much of the delivery model is flexible.",
      pt: "Participação das horas faturáveis totais entregue por capacidade externa. Leitura direta de quanto do modelo de entrega é flexível." },
    formula: "Hₓ ÷ (H × U + Hₓ)",
    horizon: { measurement: "monthly", latency: 1, review: "quarterly",
      latencyNote: { en: "moves with each engagement", pt: "muda a cada contratação" } },
    pitfall: {
      en: "Reading it only as a cost number. A high share buys resilience and costs margin; a low share protects margin and concentrates risk in committed cost. Neither is right on its own.",
      pt: "Ler apenas como número de custo. Participação alta compra resiliência e custa margem; participação baixa protege margem e concentra risco no custo comprometido. Nenhuma das duas está certa isoladamente." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "internalCostPerBillableHour", symbol: "P_del/h", group: "outcome", type: "derived", modelStatus: "active", money: true,
    unit: { en: "per hour", pt: "por hora" },
    name: { en: "Internal cost per billable hour", pt: "Custo interno por hora faturável" },
    definition: {
      en: "Delivery payroll divided by internal billable hours. Carries utilization in its denominator, so it rises as utilization falls.",
      pt: "Folha de entrega dividida pelas horas faturáveis internas. Carrega a utilização no denominador, então sobe conforme a utilização cai." },
    formula: "P_del ÷ (H × U)",
    horizon: { measurement: "monthly", latency: 4, review: "monthly",
      latencyNote: { en: "compound of payroll and utilization", pt: "composto de folha e utilização" } },
    pitfall: {
      en: "Pricing with the target utilization instead of the actual one. Every point of utilization missed inflates this figure, and the resulting project margin is optimistic by exactly that amount.",
      pt: "Precificar com a utilização-meta em vez da real. Cada ponto de utilização não atingido infla este número, e a margem de projeto resultante é otimista exatamente nessa proporção." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "grossProjectMargin", symbol: "GM", group: "outcome", type: "derived", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Gross project margin", pt: "Margem bruta de projeto" },
    definition: {
      en: "What remains after every cost of delivering the work — direct costs, external capacity and internal delivery payroll — but before structure, overhead and shared allocation.",
      pt: "O que sobra depois de todo custo de executar o trabalho — custos diretos, capacidade externa e folha de entrega interna — mas antes de estrutura, overhead e rateio." },
    formula: "GM = [NR − direct − Hₓ·cₓ − P_del] ÷ NR",
    horizon: { measurement: "perProject", latency: 6, review: "monthly",
      latencyNote: { en: "moves with rate, mix and utilization together", pt: "move com tarifa, mix e utilização em conjunto" } },
    pitfall: {
      en: "Confusing it with contribution. Contribution charges no fixed salary and runs far higher; gross project margin charges delivery payroll and is the number that should drive pricing. Using the first where the second belongs overstates margin by tens of points.",
      pt: "Confundir com contribuição. A contribuição não cobra salário fixo e fica muito mais alta; a margem bruta cobra a folha de entrega e é o número que deve orientar precificação. Usar a primeira no lugar da segunda superestima a margem em dezenas de pontos." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "netProjectMargin", symbol: "NM", group: "outcome", type: "derived", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Net project margin", pt: "Margem líquida de projeto" },
    definition: {
      en: "Gross project margin after structure, overhead and shared allocation. At the aggregate level it equals the EBITDA margin, because nothing sits between the portfolio and the firm except allocation.",
      pt: "Margem bruta de projeto após estrutura, overhead e rateio. No agregado, é igual à margem EBITDA, porque não há nada entre o portfólio e a empresa além de rateio." },
    formula: "NM = GM − (P_str + O + S) ÷ NR",
    horizon: { measurement: "perProject", latency: 6, review: "monthly",
      latencyNote: { en: "inherits the whole cascade", pt: "herda toda a cascata" } },
    pitfall: {
      en: "Treating the allocated structure share as a project cost the team can influence. It is a management allocation, and holding a project accountable for it confuses two different conversations.",
      pt: "Tratar a parcela rateada de estrutura como custo que o time pode influenciar. É alocação gerencial, e cobrar um projeto por ela confunde duas conversas diferentes." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "contribution", symbol: "CM", group: "outcome", type: "derived", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Contribution", pt: "Contribuição" },
    definition: {
      en: "What remains of net revenue after direct project costs, before any structure cost.",
      pt: "O que sobra da receita líquida depois dos custos diretos de projeto, antes de qualquer custo de estrutura." },
    formula: "CM = NR × (1 − d) − Hₓ × cₓ",
    horizon: { measurement: "monthly", latency: 3, review: "monthly",
      latencyNote: { en: "tracks project mix", pt: "acompanha o mix de projetos" } },
    pitfall: {
      en: "Confusing it with project margin. Contribution does not charge fixed internal salary — but it does charge external delivery cost, because that cost only exists while the work does. It is the right metric for deciding whether to take work with idle internal capacity, and the wrong one for pricing.",
      pt: "Confundir com margem de projeto. A contribuição não cobra salário fixo interno — mas cobra o custo de entrega externa, porque esse custo só existe enquanto o trabalho existe. É a métrica certa para decidir aceitar trabalho com capacidade interna ociosa, e a errada para precificar." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "contributionPerBillableHour", symbol: "CM/h", group: "outcome", type: "derived", modelStatus: "active", money: true,
    unit: { en: "per hour", pt: "por hora" },
    name: { en: "Blended contribution per billable hour", pt: "Contribuição média por hora faturável" },
    definition: {
      en: "Value retained per hour actually sold, after direct costs, averaged across internal and external billable capacity. The unit of commercial decision — but a blended one.",
      pt: "Valor retido por hora efetivamente vendida, depois dos custos diretos, na média entre capacidade faturável interna e externa. É a unidade de decisão comercial — mas combinada." },
    engineNote: { en: "A blended average across internal and external billable capacity. When external hours carry lower contribution than internal ones, they pull the average down even while adding non-negative total contribution. Read it together with total contribution and EBITDA.",
      pt: "Uma média combinada entre capacidade faturável interna e externa. Quando as horas externas têm contribuição menor que as internas, elas puxam a média para baixo mesmo adicionando contribuição total não negativa. Leia junto com contribuição total e EBITDA." },
    formula: "CM/h = R × (1 − d) − (Hₓ × cₓ) ÷ (H × U + Hₓ)",
    horizon: { measurement: "perProject", latency: 9, review: "monthly",
      latencyNote: { en: "inherits rate latency", pt: "herda a latência da tarifa" } },
    pitfall: {
      en: "Two traps. Computing cost per hour at target utilization instead of actual — a team at 60% utilization has a 67% higher cost per delivered hour than the same team at 100%, and using the target in place of the actual makes every project margin fiction. And reading a falling blend as deterioration: at the external break-even cₓ = R × (1 − d), adding external hours leaves EBITDA untouched yet drops the blend, because zero-contribution hours dilute an average. A lower blend means the delivery mix changed, not necessarily that the firm got worse.",
      pt: "Duas armadilhas. Calcular o custo por hora usando a utilização desejada em vez da real — um time a 60% de utilização tem custo por hora entregue 67% maior que o mesmo time a 100%, e usar a meta no lugar do realizado torna toda margem de projeto ficção. E ler uma média em queda como deterioração: no break-even externo cₓ = R × (1 − d), adicionar horas externas não mexe no EBITDA e ainda assim derruba a média, porque horas de contribuição zero diluem um valor médio. Uma média menor significa que o mix de entrega mudou, não necessariamente que a empresa piorou." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "modelEbitda", symbol: "EBITDA", group: "outcome", type: "derived", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "EBITDA", pt: "EBITDA" },
    definition: {
      en: "Operating result before interest, taxes on profit, depreciation and amortization.",
      pt: "Resultado operacional antes de juros, impostos sobre lucro, depreciação e amortização." },
    formula: "EBITDA = (H × U + Hₓ) × R × (1 − d) − Hₓ × cₓ − F",
    horizon: { measurement: "monthly", latency: 6, review: "monthly",
      latencyNote: { en: "inherits the slowest variable in the set", pt: "herda a variável mais lenta do conjunto" } },
    pitfall: {
      en: "Reading the annual and ignoring the monthly. Breaking even on the year hides negative months, and Brazilian seasonality concentrates the problem in December and January.",
      pt: "Ler o anual e ignorar o mensal. Equilíbrio no ano esconde meses negativos, e a sazonalidade brasileira concentra o problema em dezembro e janeiro." },
    source: { en: "Derived, reconciled against reported managerial EBITDA", pt: "Derivada, reconciliada com o EBITDA gerencial reportado" } },

  { id: "ebitdaMargin", symbol: "m", group: "outcome", type: "derived", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "EBITDA margin", pt: "Margem EBITDA" },
    definition: {
      en: "EBITDA as a share of net revenue. In reduced form it reveals that only two levers exist: the contribution rate and the intensity of structure.",
      pt: "EBITDA como proporção da receita líquida. Na forma reduzida, revela que só existem duas alavancas: a taxa de contribuição e a intensidade de estrutura." },
    formula: "m = (1 − d) − (Hₓ × cₓ + F) ÷ [(H × U + Hₓ) × R]",
    horizon: { measurement: "monthly", latency: 6, review: "monthly",
      latencyNote: { en: "compound result", pt: "resultado composto" } },
    pitfall: {
      en: "Comparing across studios without handling the global shared allocation. Before and after shared costs are different numbers, and mixing them invalidates any internal ranking.",
      pt: "Comparar entre estúdios sem tratar o rateio global. Antes e depois de custos compartilhados são números diferentes, e misturá-los invalida qualquer ranking interno." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "structureIntensity", symbol: "SI", group: "outcome", type: "derived", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Structure intensity", pt: "Intensidade de estrutura" },
    definition: {
      en: "Share of net revenue consumed by committed fixed operating cost plus explicit external delivery cost. The most compact expression of the economic health of the business, and an equivalent reading of the economic constraint.",
      pt: "Parcela da receita líquida consumida pelo custo fixo operacional comprometido mais o custo explícito da capacidade externa. É a forma mais compacta de expressar a saúde econômica do negócio, e uma leitura equivalente da restrição econômica." },
    formula: "SI = (F + Hₓ × cₓ) ÷ NR    ·    SImax = 1 − d − m*    ·    m = (1 − d) − SI",
    engineNote: { en: "A derived diagnostic of the economic constraint, never an input. Because m = (1 − d) − SI exactly, the test SI ≤ 1 − d − m* returns the same verdict as m ≥ m*. No separate slack or binding constraint is computed for it.",
      pt: "Diagnóstico derivado da restrição econômica, nunca uma entrada. Como m = (1 − d) − SI exatamente, o teste SI ≤ 1 − d − m* devolve o mesmo veredito que m ≥ m*. Nenhuma folga ou restrição ativa separada é calculada para ele." },
    horizon: { measurement: "monthly", latency: 6, review: "monthly",
      latencyNote: { en: "compound of F, external cost and revenue", pt: "composto de F, custo externo e receita" } },
    pitfall: {
      en: "Reading the indicator without its compatible maximum. A high or low percentage has meaning only relative to direct costs and the EBITDA target \u2014 73% is comfortable at 12% direct cost with a 15% target, and impossible at 25% direct cost with the same target.",
      pt: "Ler o indicador sem comparar com seu limite compat\u00edvel. Um percentual alto ou baixo s\u00f3 ganha significado em rela\u00e7\u00e3o aos custos diretos e \u00e0 meta de EBITDA \u2014 73% \u00e9 confort\u00e1vel com 12% de custo direto e meta de 15%, e imposs\u00edvel com 25% de custo direto e a mesma meta." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "ebitdaTargetMargin", field: "m", symbol: "m*", group: "boundary", type: "boundary", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Target EBITDA margin", pt: "Margem EBITDA alvo" },
    definition: {
      en: "The margin promised to governance. It enters the equation in exactly the same place as direct cost: chasing 15% margin is mathematically identical to carrying 15 more points of variable cost.",
      pt: "Margem prometida à governança. Entra na equação exatamente no mesmo lugar que o custo direto: buscar 15% de margem é matematicamente idêntico a ter 15 pontos a mais de custo variável." },
    horizon: { measurement: "annual", latency: 0, review: "annual",
      latencyNote: { en: "a decision, not a measurement", pt: "é decisão, não medição" } },
    pitfall: {
      en: "Setting it without checking feasibility. A target requiring utilization above the sustainable ceiling is not ambitious — it is arithmetically impossible, and the organization spends the year discovering that.",
      pt: "Fixar sem checar factibilidade. Uma meta que exige utilização acima do teto sustentável não é ambiciosa — é aritmeticamente impossível, e a organização gasta o ano descobrindo isso." },
    source: { en: "Board", pt: "Board" } },

  { id: "maximumSustainableUtilization", field: "uMax", symbol: "U_max", group: "boundary", type: "boundary", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Sustainable utilization ceiling", pt: "Teto de utilização sustentável" },
    definition: {
      en: "Utilization above which quality, retention and the ability to sell begin to degrade measurably.",
      pt: "Utilização acima da qual qualidade, retenção e capacidade de vender começam a se degradar de forma mensurável." },
    horizon: { measurement: "point", latency: 12, review: "annual",
      latencyNote: { en: "moves with delivery model and seniority", pt: "muda com modelo de entrega e senioridade" } },
    pitfall: {
      en: "Treating it as a target rather than a limit. If the plan requires exceeding it, the plan is infeasible — not a case for extra effort, and colouring it red on a dashboard does not change that.",
      pt: "Tratar como alvo em vez de limite. Se o plano exige ultrapassá-lo, o plano é infactível — não é caso de esforço extra, e pintar de vermelho no painel não muda isso." },
    source: { en: "Attrition and satisfaction history crossed against utilization", pt: "Histórico de turnover e satisfação cruzado com utilização" } },

  { id: "availableDemand", field: "coverage", symbol: "D", group: "boundary", type: "boundary", modelStatus: "active", money: true,
    unit: { en: "per year", pt: "por ano" },
    name: { en: "Available demand", pt: "Demanda disponível" },
    definition: {
      en: "Net revenue the market, contracted backlog and weighted pipeline actually support in the period.",
      pt: "Receita líquida que o mercado, o backlog contratado e o pipeline ponderado efetivamente sustentam no período." },
    horizon: { measurement: "rolling", latency: 6, review: "quarterly",
      latencyNote: { en: "commercial cycle from proposal to contract", pt: "ciclo comercial de proposta a contrato" } },
    pitfall: {
      en: "Two traps. Adding weighted pipeline to full pipeline — they are alternative views of the same opportunities and are never summed. And entering the figure on a gross basis while the engine compares against net: use the basis switch, or the constraint is wrong by the tax rate.",
      pt: "Duas armadilhas. Somar pipeline ponderado com pipeline cheio — são visões alternativas das mesmas oportunidades e nunca se somam. E informar o valor em base bruta enquanto o motor compara contra líquida: use o seletor de base, ou a restrição erra pela alíquota." },
    source: { en: "Contracted backlog plus weighted pipeline, converted to net", pt: "Backlog contratado mais pipeline ponderado, convertido para líquida" } },

  { id: "seniorityMixRateCeiling", field: "mixCeiling", symbol: "R_mix", group: "boundary", type: "boundary", modelStatus: "active", money: true,
    unit: { en: "per hour", pt: "por hora" },
    name: { en: "Seniority mix rate ceiling", pt: "Teto de tarifa pelo mix" },
    definition: {
      en: "Highest rate the available seniority composition can sustain in front of a client.",
      pt: "Tarifa máxima que a composição de senioridade disponível consegue sustentar diante do cliente." },
    horizon: { measurement: "annual", latency: 18, review: "annual",
      latencyNote: { en: "growing seniors is the slowest cycle in the model", pt: "formar sênior é o ciclo mais lento do modelo" } },
    pitfall: {
      en: "Selling senior and delivering junior. It lifts margin until the client notices, then takes down rate, renewal and reputation at once.",
      pt: "Vender sênior e entregar júnior. Sobe a margem até o cliente perceber, e então derruba tarifa, renovação e reputação de uma vez só." },
    source: { en: "Seniority mix sold versus available", pt: "Mix de senioridade vendido versus disponível" } },

  { id: "contributionPerHourFloor", field: "contribFloor", symbol: "CM/h min", group: "boundary", type: "boundary", modelStatus: "active", money: true,
    unit: { en: "per hour", pt: "por hora" },
    name: { en: "Contribution per hour floor", pt: "Piso de contribuição por hora" },
    definition: {
      en: "Minimum contribution retained per billable hour below which work requires explicit approval. A commercial guardrail set by management, not a quantity derived from fixed-cost recovery.",
      pt: "Contribuição mínima retida por hora faturável abaixo da qual o trabalho exige aprovação explícita. É um guardrail comercial definido pela gestão, não uma grandeza derivada da cobertura de custo fixo." },
    horizon: { measurement: "annual", latency: 0, review: "quarterly",
      latencyNote: { en: "a management decision, revisited when pricing or cost structure shifts", pt: "decisão de gestão, revisitada quando precificação ou estrutura de custo mudam" } },
    pitfall: {
      en: "Reading it as a break-even floor. It does not recover fixed cost and does not move on its own when utilization changes — the economic constraint that does that is the economic one. Confusing the two leads teams to accept work that clears this guardrail while the firm still misses its margin.",
      pt: "Lê-lo como piso de equilíbrio. Ele não cobre custo fixo e não se move sozinho quando a utilização muda — a restrição econômica é que faz isso. Confundir os dois leva times a aceitar trabalho que passa neste guardrail enquanto a empresa continua não atingindo a margem." },
    source: { en: "Commercial policy", pt: "Política comercial" } },

  { id: "demandShock", field: "shock", symbol: "s", group: "boundary", type: "boundary", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Demand shock", pt: "Choque de demanda" },
    definition: {
      en: "Revenue drop used to stress-test resilience. Not a forecast — the size of error the business needs to survive.",
      pt: "Queda de receita usada como cenário de teste da resiliência. Não é previsão — é o tamanho do erro que o negócio precisa suportar." },
    engineNote: { en: "External hours and their cost are assumed to flex proportionally with the shock. That is appropriate for on-demand external capacity, and not appropriate for extended freelancers, retainers, minimum commitments, long notice periods or a quasi-fixed external workforce — in those cases the model overstates resilience.",
      pt: "Assume-se que as horas externas e seu custo flexionam proporcionalmente ao choque. Isso vale para capacidade externa sob demanda, e não vale para freelancers de longa duração, retainers, compromissos mínimos, avisos prévios longos ou força de trabalho externa quase-fixa — nesses casos o modelo superestima a resiliência." },
    horizon: { measurement: "point", latency: 0, review: "annual",
      latencyNote: { en: "a governance assumption", pt: "é premissa de governança" } },
    pitfall: {
      en: "Calibrating it on optimism. The shock should reflect the worst plausible drop in the sector's history, not leadership's expectation.",
      pt: "Calibrar pelo otimismo. O choque deve refletir a pior queda plausível do histórico do setor, não a expectativa da liderança." },
    source: { en: "Board, informed by history", pt: "Board, informado pelo histórico" } },

  { id: "downsideMarginFloor", field: "downsideFloor", symbol: "m_min", group: "boundary", type: "boundary", modelStatus: "active",
    unit: { en: "%", pt: "%" },
    name: { en: "Downside margin floor", pt: "Piso de margem sob choque" },
    definition: {
      en: "Minimum acceptable margin in the shock scenario. Zero means requiring only that the business breaks even in the worst plausible case.",
      pt: "Margem mínima aceitável no cenário de choque. Zero significa exigir apenas que o negócio empate no pior caso plausível." },
    horizon: { measurement: "point", latency: 0, review: "annual",
      latencyNote: { en: "a governance assumption", pt: "é premissa de governança" } },
    pitfall: {
      en: "Leaving it implicit. If nobody set it, the organization is assuming zero is acceptable — and probably without having done the arithmetic.",
      pt: "Deixar implícito. Se ninguém definiu, a organização está assumindo que zero é aceitável — e provavelmente sem ter feito a conta." },
    source: { en: "Board", pt: "Board" } },

  { id: "runwayMonths", symbol: "τ", group: "diagnostic", type: "diagnostic", modelStatus: "diagnostic",
    unit: { en: "months", pt: "meses" },
    name: { en: "Runway", pt: "Fôlego" },
    definition: {
      en: "How many months of being wrong the business absorbs before it is forced to act irreversibly. The decision clock.",
      pt: "Quantos meses de erro o negócio absorve antes de ser obrigado a agir de forma irreversível. É o relógio da decisão." },
    formula: "τ = EBITDA ÷ (CM × s ÷ 12)",
    horizon: { measurement: "point", latency: 6, review: "quarterly",
      latencyNote: { en: "compound of margin and shock", pt: "composto de margem e choque" } },
    pitfall: {
      en: "Confusing it with cash. Cash funds the same loss for longer; runway measures how long you have before you must change shape.",
      pt: "Confundir com caixa. Caixa financia o mesmo prejuízo por mais tempo; fôlego mede quanto tempo você tem antes de precisar mudar de forma." },
    source: { en: "Derived", pt: "Derivada" } },

  { id: "backlogCoverage", symbol: "B", group: "diagnostic", type: "diagnostic", modelStatus: "diagnostic",
    unit: { en: "months", pt: "meses" },
    name: { en: "Backlog coverage", pt: "Cobertura de backlog" },
    definition: {
      en: "Months of revenue already contracted. Measures how long a demand error takes to become a result problem.",
      pt: "Meses de receita já contratada. Mede quanto tempo leva para um erro de demanda virar problema de resultado." },
    horizon: { measurement: "rolling", latency: 6, review: "monthly",
      latencyNote: { en: "commercial cycle", pt: "ciclo comercial" } },
    pitfall: {
      en: "Reading it apart from cost rigidity. Backlog and flexibility are substitutes: a long book can carry rigid cost, a short one cannot.",
      pt: "Ler isolada da rigidez de custo. Backlog e flexibilidade são substitutos: quem tem carteira longa pode carregar custo rígido, quem tem carteira curta não pode." },
    source: { en: "Signed contracts with remaining revenue", pt: "Contratos assinados com receita remanescente" } },

  { id: "clientConcentration", symbol: "HHI", group: "diagnostic", type: "diagnostic", modelStatus: "diagnostic",
    unit: { en: "%", pt: "%" },
    name: { en: "Client concentration", pt: "Concentração de clientes" },
    definition: {
      en: "Share of net revenue held by the largest client, or by the top three.",
      pt: "Participação do maior cliente, ou dos três maiores, na receita líquida." },
    horizon: { measurement: "rolling", latency: 12, review: "quarterly",
      latencyNote: { en: "diversifying takes a full commercial cycle", pt: "diversificar exige ciclo comercial completo" } },
    pitfall: {
      en: "Not measuring it. If one client is 30% of revenue, real resilience is the renewal probability of that contract, and no cash reserve compensates for it.",
      pt: "Não medir. Se um cliente é 30% da receita, a resiliência real é a probabilidade de renovação daquele contrato, e nenhuma reserva de caixa compensa isso." },
    source: { en: "Revenue by client", pt: "Receita por cliente" } },

  { id: "pyramidLeverage", symbol: "λ", group: "diagnostic", type: "diagnostic", modelStatus: "diagnostic",
    unit: { en: "ratio", pt: "razão" },
    name: { en: "Pyramid leverage", pt: "Alavancagem da pirâmide" },
    definition: {
      en: "Ratio of hours delivered by practitioners to hours delivered by seniors and directors.",
      pt: "Razão entre horas entregues por praticantes e horas entregues por sêniores e diretores." },
    horizon: { measurement: "perProject", latency: 18, review: "quarterly",
      latencyNote: { en: "depends on development and recruitment", pt: "depende de formação e recrutamento" } },
    pitfall: {
      en: "Dismissing it as a resourcing detail. It is the largest margin lever in professional services and the one most often left unmanaged — the aggregate equation hides precisely the variable that moves the result most.",
      pt: "Ignorar por parecer detalhe de resourcing. É a maior alavanca de margem em serviços profissionais e a que mais frequentemente não é gerida — a equação agregada esconde exatamente a variável que mais move o resultado." },
    source: { en: "Booked hours by seniority band", pt: "Horas apontadas por faixa de senioridade" } },

  { id: "normalizedSlack", symbol: "σ", group: "diagnostic", type: "diagnostic", modelStatus: "diagnostic",
    unit: { en: "dimensionless", pt: "adimensional" },
    name: { en: "Normalized slack", pt: "Folga normalizada" },
    definition: {
      en: "Distance between the current position and each constraint boundary, divided by the typical variation of that quantity, so different units become comparable.",
      pt: "Distância entre a posição atual e cada fronteira de restrição, dividida pela variação típica daquela grandeza, para que unidades diferentes fiquem comparáveis." },
    formula: "σᵢ = (value − limit) ÷ typical variation",
    horizon: { measurement: "monthly", latency: 0, review: "monthly",
      latencyNote: { en: "an instant reading of position", pt: "leitura instantânea da posição" } },
    pitfall: {
      en: "Setting the normalization scale without a historical basis. It decides which constraint looks tightest — a management decision dressed as a technical detail, and it should come from observed volatility.",
      pt: "Arbitrar a escala de normalização sem base histórica. Ela decide qual restrição parece mais apertada — é decisão de gestão disfarçada de detalhe técnico, e deve sair da volatilidade observada." },
    source: { en: "Derived, with scales calibrated on history", pt: "Derivada, com escalas calibradas no histórico" } },
];

const V = (id) => VARIABLES.find((x) => x.id === id);
const T = (o, lang) => (o && typeof o === "object" && !Array.isArray(o) ? o[lang] : o);

export const CONSTRAINTS = [
  { id: "econ", ok: { en: "Current EBITDA margin is at or above the target.", pt: "A margem EBITDA atual está no alvo ou acima dele." },
    bad: { en: "Current EBITDA margin is below the target.", pt: "A margem EBITDA atual está abaixo do alvo." }, color: "#BA7517", name: { en: "Economic", pt: "Econômica" }, owner: { en: "CFO / GM", pt: "CFO / GM" },
    vars: ["ebitdaMargin", "ebitdaTargetMargin"], diag: ["structureIntensity"] },
  { id: "oper", ok: { en: "Utilization remains below the sustainable ceiling.", pt: "A utilização permanece abaixo do teto sustentável." },
    bad: { en: "Current utilization exceeds the sustainable ceiling.", pt: "A utilização atual ultrapassa o teto sustentável." }, color: "#7F77DD", name: { en: "Operational", pt: "Operacional" }, owner: { en: "Delivery", pt: "Delivery" },
    vars: ["internalBillableUtilization", "maximumSustainableUtilization"], diag: [] },
  { id: "comm", ok: { en: "Available demand is sufficient for the current revenue configuration.", pt: "A demanda disponível comporta a configuração de receita atual." },
    bad: { en: "Current revenue exceeds the assumed available demand.", pt: "A receita atual excede a demanda disponível assumida." }, color: "#378ADD", name: { en: "Commercial", pt: "Comercial" }, owner: { en: "BizDev", pt: "BizDev" },
    vars: ["availableDemand", "netRevenue"], diag: ["backlogCoverage"] },
  { id: "deliv", ok: { en: "Blended contribution per billable hour remains above the selected commercial guardrail.", pt: "A contribuição média por hora faturável permanece acima do guardrail comercial selecionado." },
    bad: { en: "Blended contribution per billable hour is below the selected commercial guardrail.", pt: "A contribuição média por hora faturável está abaixo do guardrail comercial selecionado." }, color: "#4A7C7E", name: { en: "Delivery", pt: "Delivery" }, owner: { en: "Delivery", pt: "Delivery" },
    vars: ["contributionPerBillableHour", "contributionPerHourFloor"], diag: [] },
  { id: "struct", ok: { en: "Current realized rate remains below the assumed seniority-mix ceiling.", pt: "A tarifa realizada permanece abaixo do teto assumido para o mix de senioridade." },
    bad: { en: "Current realized rate exceeds the assumed seniority-mix ceiling.", pt: "A tarifa realizada excede o teto assumido para o mix de senioridade." }, color: "#2A5570", name: { en: "Structural", pt: "Estrutural" }, owner: { en: "Resourcing", pt: "Resourcing" },
    vars: ["netRevenuePerBillableHour", "seniorityMixRateCeiling"], diag: ["pyramidLeverage"] },
  { id: "resil", ok: { en: "Under the selected demand shock, the business stays above the downside margin floor.", pt: "Sob o choque selecionado, o negócio permanece acima do piso de margem." },
    bad: { en: "Under the selected demand shock, the business falls below the downside margin floor.", pt: "Sob o choque selecionado, o negócio cai abaixo do piso de margem." }, color: "#D85A30", name: { en: "Resilience", pt: "Resiliência" }, owner: { en: "Board", pt: "Board" },
    vars: ["fixedCostElasticity", "savingsLatency", "demandShock", "downsideMarginFloor"], diag: ["runwayMonths"] },
];

const UI = {
  eyebrow: { en: "Economic model · Professional Services Learning Lab", pt: "Modelo econômico · Laboratório de Aprendizado" },
  lvl1: { en: "Level 1 · Understand", pt: "Nível 1 · Entender" },
  lvl2: { en: "Level 2 · Diagnose", pt: "Nível 2 · Diagnosticar" },
  lvl3: { en: "Level 3 · Explore", pt: "Nível 3 · Explorar" },
  lvl4: { en: "Level 4 · Explain", pt: "Nível 4 · Explicar" },
  qRequire: { en: "What does this business require?", pt: "O que este negócio exige?" },
  qLimit: { en: "What is limiting the business?", pt: "O que está limitando o negócio?" },
  qExplore: { en: "What can we change?", pt: "O que podemos mudar?" },
  qExplain: { en: "What sits underneath?", pt: "O que está por baixo?" },
  requiredNR: { en: "Required net revenue", pt: "Receita líquida exigida" },
  currentNR: { en: "Current net revenue", pt: "Receita líquida atual" },
  gap: { en: "Gap", pt: "Diferença" },
  currentMargin: { en: "Current EBITDA margin", pt: "Margem EBITDA atual" },
  targetMargin: { en: "Target EBITDA margin", pt: "Margem EBITDA alvo" },
  currentEbitda: { en: "Current EBITDA", pt: "EBITDA atual" },
  infeasibleTarget: { en: "Infeasible economic target", pt: "Alvo econômico infactível" },
  infeasibleNote: { en: "Direct project cost plus target margin consume the whole of net revenue. No revenue level satisfies this target.",
    pt: "Custo direto mais margem alvo consomem toda a receita líquida. Nenhum nível de receita satisfaz este alvo." },
  readShort: { en: "At the current cost base and project economics, the business produces less net revenue than required to achieve the selected EBITDA target.",
    pt: "Com a base de custo e a economia de projeto atuais, o negócio produz menos receita líquida do que o exigido para atingir a margem EBITDA selecionada." },
  readOk: { en: "The current configuration produces enough net revenue to achieve the selected EBITDA target.",
    pt: "A configuração atual produz receita líquida suficiente para atingir a margem EBITDA selecionada." },
  netOnly: { en: "The engine runs on Net Revenue. Revenue tax translates gross billing into that net basis and converts gross-entered demand — it does not change the economic region except through that translation.",
    pt: "O motor roda sobre Receita Líquida. O imposto sobre receita traduz o faturamento bruto para essa base líquida e converte a demanda informada em bruto — não muda a região econômica exceto por essa tradução." },
  paths: { en: "What would need to be true?", pt: "O que precisaria ser verdade?" },
  pathsNote: { en: "Equivalent paths, not recommendations. Each holds everything else constant.",
    pt: "Caminhos equivalentes, não recomendações. Cada um mantém todo o resto constante." },
  pathU: { en: "Required utilization at the current realized rate", pt: "Utilização exigida na tarifa realizada atual" },
  pathR: { en: "Required realized rate at the current utilization", pt: "Tarifa realizada exigida na utilização atual" },
  pathF: { en: "Committed cost supported by current economics", pt: "Custo comprometido suportado pela economia atual" },
  pathUFail: { en: "The target cannot be reached through utilization alone within the sustainable utilization ceiling.",
    pt: "O alvo não pode ser alcançado apenas por utilização dentro do teto sustentável." },
  pathRFail: { en: "The target cannot be reached through value capture alone within the current seniority-mix ceiling.",
    pt: "O alvo não pode ser alcançado apenas por captura de valor dentro do teto atual do mix de senioridade." },
  pathFCut: { en: "At the current revenue and project economics, the committed cost base would need to fall by approximately {x} to achieve the target margin without changing utilization or realized rate.",
    pt: "Com a receita e a economia de projeto atuais, a base de custo comprometido precisaria cair cerca de {x} para atingir a margem alvo sem mexer em utilização ou tarifa." },
  pathFHead: { en: "Current economics support approximately {x} of committed cost above the present base, at the target margin.",
    pt: "A economia atual suporta cerca de {x} de custo comprometido acima da base atual, na margem alvo." },
  vsCeiling: { en: "ceiling", pt: "teto" },
  scalesNote: { en: "Constraint slack is normalized using illustrative scales. These have not yet been calibrated against historical business volatility, so the binding constraint means the smallest normalized slack under the current scales — not objectively the most important business problem.",
    pt: "A folga é normalizada por escalas ilustrativas, ainda não calibradas contra a volatilidade histórica do negócio. A restrição ativa significa a menor folga normalizada sob as escalas atuais — não objetivamente o problema mais importante." },
  regionTitle: { en: "Feasible economic region", pt: "Região econômica viável" },
  regionSub: { en: "Combinations of utilization and realized net rate that satisfy the selected constraints.",
    pt: "Combinações de utilização e tarifa líquida realizada que satisfazem as restrições selecionadas." },
  pvfTitle: { en: "Point vs. frontier", pt: "Ponto versus fronteira" },
  pvfBody: { en: "Utilization and realized rate move the current operating point inside the region. Cost base, capacity, direct project cost and EBITDA ambition move the boundaries of the region itself.",
    pt: "Utilização e tarifa realizada movem o ponto de operação dentro da região. Base de custo, capacidade, custo direto de projeto e ambição de EBITDA movem as fronteiras da própria região." },
  robustTitle: { en: "Illustrative robust point", pt: "Ponto robusto ilustrativo" },
  robustDisclaim: { en: "Not an optimization recommendation and not the highest-margin point. It is the point with the greatest minimum normalized slack under the current uncalibrated constraint scales.",
    pt: "Não é recomendação de otimização nem o ponto de maior margem. É o ponto com a maior folga mínima normalizada sob as escalas de restrição atuais, ainda não calibradas." },
  levers: { en: "Economic levers", pt: "Alavancas econômicas" },
  guardrails: { en: "Management guardrails", pt: "Guardrails de gestão" },
  advBoundaries: { en: "Advanced boundaries", pt: "Fronteiras avançadas" },
  capDetails: { en: "Capacity details", pt: "Detalhe de capacidade" },
  stressTest: { en: "Stress test", pt: "Teste de estresse" },
  stressNote: { en: "Governance assumptions used to test how the business behaves when the base case is wrong. Not forecasts.",
    pt: "Premissas de governança para testar como o negócio se comporta quando o caso base está errado. Não são previsões." },
  derived: { en: "derived", pt: "derivado" },
  reqTargetEco: { en: "Revenue required for target economics", pt: "Receita exigida pela economia alvo" },
  reqResil: { en: "Revenue required with resilience constraint", pt: "Receita exigida com restrição de resiliência" },
  reqExtra: { en: "Additional requirement for resilience", pt: "Exigência adicional pela resiliência" },
  statusFilter: { en: "Status", pt: "Status" },
  sourceNote: { en: "Sources describe where each variable should ultimately be calibrated from. The current Learning Lab uses illustrative model assumptions throughout.",
    pt: "As fontes descrevem de onde cada variável deve ser calibrada no futuro. O Laboratório atual usa premissas ilustrativas em toda parte." },
  displayConv: { en: "Display converted from base model values", pt: "Exibição convertida dos valores-base do modelo" },
  illustrative: { en: "Illustrative model defaults, not actuals.", pt: "Valores ilustrativos do modelo, não realizados." },
  goDict: { en: "Open the dictionary →", pt: "Abrir o dicionário →" },
  engineNoteLabel: { en: "Engine status", pt: "Status no motor" },
  cascadeTitle: { en: "From rate to margin", pt: "Da tarifa à margem" },
  cascadeSub: { en: "Per blended billable hour, and as a share of net revenue.", pt: "Por hora faturável combinada, e como percentual da receita líquida." },
  cRate: { en: "Realized net rate", pt: "Tarifa líquida realizada" },
  cDirect: { en: "Other direct project costs", pt: "Demais custos diretos de projeto" },
  cExternal: { en: "External delivery cost", pt: "Custo de entrega externa" },
  cContrib: { en: "Contribution (blended)", pt: "Contribuição (média)" },
  cPayroll: { en: "Internal delivery payroll", pt: "Folha de entrega interna" },
  cGross: { en: "Gross project margin", pt: "Margem bruta de projeto" },
  cStructure: { en: "Structure, overhead and shared", pt: "Estrutura, overhead e rateio" },
  cNet: { en: "Net project margin", pt: "Margem líquida de projeto" },
  cNetNote: { en: "At the aggregate level, net project margin equals the EBITDA margin — nothing sits between the portfolio and the firm except allocation.",
    pt: "No agregado, a margem líquida de projeto é igual à margem EBITDA — não há nada entre o portfólio e a empresa além de rateio." },
  cIdleNote: { en: "Internal cost per billable hour is {x}. At full utilization it would be {y}; the difference is the price of idle capacity carried inside every hour sold.",
    pt: "O custo interno por hora faturável é {x}. Na utilização plena seria {y}; a diferença é o preço da ociosidade carregado dentro de cada hora vendida." },
  extTitle: { en: "External capacity", pt: "Capacidade externa" },
  extSub: { en: "Freelancers and associates add billable volume without raising the committed cost floor. Their hours never enter H, so utilization stays a purely internal measure.",
    pt: "Freelancers e associados adicionam volume faturável sem elevar o piso de custo comprometido. As horas deles nunca entram em H, então a utilização permanece uma medida puramente interna." },
  extBillable: { en: "Total billable hours", pt: "Horas faturáveis totais" },
  extShare: { en: "External share", pt: "Participação externa" },
  extMarginPerHour: { en: "Margin on the external hour", pt: "Margem da hora externa" },
  extWarnD: { en: "External hours are now explicit. Make sure freelancer cost has been removed from the direct project cost ratio, or it is charged twice.",
    pt: "As horas externas agora são explícitas. Verifique se o custo de freelancer saiu da razão de custo direto de projeto, senão ele é cobrado duas vezes." },
  extWarnIdle: { en: "Internal utilization is below the sustainable ceiling. External capacity relieves a ceiling, not idleness — buying hours while internal capacity is idle lowers margin twice.",
    pt: "A utilização interna está abaixo do teto sustentável. Capacidade externa alivia teto, não ociosidade — comprar horas com capacidade interna ociosa derruba a margem duas vezes." },
  extNegative: { en: "At this cost, each external hour destroys contribution.", pt: "Neste custo, cada hora externa destrói contribuição." },
  extDilution: { en: "Blended contribution per hour is an average. External hours with lower contribution than internal ones pull it down even when they add non-negative total contribution — at cₓ = {x} the blend falls while EBITDA is unchanged. Read it together with total contribution and EBITDA.",
    pt: "A contribuição média por hora é uma média. Horas externas com contribuição menor que as internas puxam esse valor para baixo mesmo adicionando contribuição total não negativa — em cₓ = {x} a média cai enquanto o EBITDA fica igual. Leia junto com contribuição total e EBITDA." },
  perHour: { en: "per hour", pt: "por hora" },
  taxStrip: { en: "Translation to gross", pt: "Tradução para bruto" },
  billedRate: { en: "Billed rate", pt: "Tarifa faturada" },
  grossRev: { en: "Gross revenue", pt: "Receita bruta" },
  requiredGross: { en: "Required gross revenue", pt: "Receita bruta exigida" },
  taxNote: { en: "Revenue tax translates between what clients are billed and what the engine works with. It changes no margin, no boundary and no decision inside the model — only what has to be quoted and invoiced to obtain the net figures above.",
    pt: "O imposto sobre receita traduz entre o que é faturado ao cliente e o que o motor usa. Não muda margem, fronteira nem decisão dentro do modelo — apenas o que precisa ser cotado e faturado para obter os valores líquidos acima." },
  taxProfitWarn: { en: "Include only taxes that sit above EBITDA — PIS, COFINS and ISS in Brazil. IRPJ and CSLL are profit taxes and belong below the line.",
    pt: "Inclua apenas tributos acima do EBITDA — PIS, COFINS e ISS no Brasil. IRPJ e CSLL são tributos sobre lucro e ficam abaixo da linha." },
  demandBasis: { en: "Demand entered as", pt: "Demanda informada em" },
  basisNet: { en: "Net", pt: "Líquida" },
  basisGross: { en: "Gross", pt: "Bruta" },
  demandConverted: { en: "Converted to {x} net for the commercial constraint.", pt: "Convertida para {x} líquidos na restrição comercial." },
  ofNR: { en: "of net revenue", pt: "da receita líquida" },
  about: { en: "About", pt: "Sobre" },
  aboutTitle: { en: "About this tool", pt: "Sobre esta ferramenta" },
  aboutIs: { en: "What it is", pt: "O que ela é" },
  aboutIsBody: {
    en: "A learning lab for the economics of a professional services firm. The model calculates the minimum revenue required by the configured economics and also shows which combinations of utilization, rate, capacity, cost and demand make that requirement feasible. The required amount is not a forecast or a budget: it is a consequence of the selected assumptions, and it moves the moment any of them moves.",
    pt: "Um laboratório de aprendizado sobre a economia de uma empresa de serviços profissionais. O modelo calcula o faturamento mínimo exigido pela economia configurada e, ao mesmo tempo, mostra quais combinações de utilização, tarifa, capacidade, custo e demanda tornam esse faturamento viável. O valor exigido não é uma previsão nem um orçamento: é uma consequência das premissas selecionadas, e muda no instante em que qualquer uma delas muda." },
  rrTitle: { en: "Revenue requirement", pt: "Faturamento necessário" },
  rrPlain: { en: "How much revenue the business needs, under the current assumptions, to fund its structure and preserve the selected EBITDA margin. Not a forecast and not a budget.",
    pt: "Quanto o negócio precisa gerar de receita, dadas as premissas atuais, para financiar sua estrutura e preservar a margem EBITDA selecionada. Não é previsão nem orçamento." },
  rrGrossLbl: { en: "gross billing", pt: "bruto" },
  rrNetLbl: { en: "net revenue", pt: "líquido" },
  rrCurNet: { en: "Current net revenue", pt: "Receita líquida atual" },
  rrCurGross: { en: "Current gross billing", pt: "Faturamento bruto atual" },
  rrGapNet: { en: "Net revenue gap", pt: "Diferença líquida" },
  rrGapGross: { en: "Gross billing gap", pt: "Diferença bruta" },
  rrAbove: { en: "Above requirement", pt: "Acima do exigido" },
  rrAt: { en: "At requirement", pt: "No exigido" },
  rrBelow: { en: "Below requirement", pt: "Abaixo do exigido" },
  rrResilLayer: { en: "With the resilience constraint", pt: "Com a restrição de resiliência" },
  rrResilNoBind: { en: "Resilience does not raise the revenue requirement under the selected shock. The target economics already cover it.",
    pt: "A resiliência não eleva a exigência de faturamento sob o choque selecionado. A economia alvo já a cobre." },
  rrTargetLayer: { en: "Target economics", pt: "Economia alvo" },
  rrFeasOk: { en: "The current operating configuration can support the required revenue within the selected guardrails.",
    pt: "A configuração operacional atual consegue sustentar o faturamento necessário dentro dos guardrails selecionados." },
  rrFeasNo: { en: "The revenue requirement is economically valid, but the current operating configuration cannot deliver it within the selected guardrails.",
    pt: "A exigência de faturamento é economicamente válida, mas a configuração operacional atual não consegue entregá-la dentro dos guardrails selecionados." },
  rrAtRate: { en: "At the current realized rate", pt: "Na tarifa realizada atual" },
  rrAtUtil: { en: "At the current utilization", pt: "Na utilização atual" },
  rrMarket: { en: "Market support", pt: "Suporte de mercado" },
  rrReqHours: { en: "Required billable hours", pt: "Horas faturáveis exigidas" },
  rrDemandNet: { en: "Available net demand", pt: "Demanda líquida disponível" },
  rrDemandOk: { en: "Demand supports the requirement.", pt: "A demanda comporta a exigência." },
  rrDemandNo: { en: "The requirement exceeds the demand assumed available.", pt: "A exigência excede a demanda assumida como disponível." },
  ceilingLbl: { en: "ceiling", pt: "teto" },
  siTitle: { en: "Structure intensity", pt: "Intensidade de estrutura" },
  siMax: { en: "Maximum compatible with target", pt: "Máximo compatível com o alvo" },
  siExcess: { en: "Excess", pt: "Excesso" },
  siHeadroom: { en: "Headroom", pt: "Folga" },
  siHelp: { en: "Share of net revenue required to fund fixed operating cost and external delivery capacity.",
    pt: "Parcela da receita líquida necessária para financiar o custo fixo da operação e a capacidade externa." },
  siPlain: { en: "Structure intensity shows how much of net revenue is required to fund fixed operating cost and external delivery capacity. The model compares this percentage with the maximum the business can consume while preserving the selected EBITDA margin.",
    pt: "A Intensidade de Estrutura mostra quanto da receita líquida é necessário para sustentar o custo fixo da operação e a capacidade externa. O modelo compara esse percentual com o máximo que a empresa poderia consumir preservando a margem EBITDA desejada." },
  siReading: { en: "Equivalent reading", pt: "Leitura equivalente" },
  siRevLine: { en: "Net revenue", pt: "Receita líquida" },
  siDirLine: { en: "Other direct costs", pt: "Demais custos diretos" },
  siStrLine: { en: "Structure + external capacity", pt: "Estrutura + capacidade externa" },
  siEbLine: { en: "EBITDA margin", pt: "Margem EBITDA" },
  siMaxCtx: { en: "Maximum structure compatible with a {x} EBITDA target: {y}",
    pt: "Máximo de estrutura compatível com meta de EBITDA de {x}: {y}" },
  ratTitle: { en: "The economic rationale of the simulation", pt: "Racional econômico da simulação" },
  ratP1: { en: "The core equation expresses the margin of the business as the result of a relationship between revenue generated, direct costs, capacity used and committed structure.",
    pt: "A fórmula central do modelo traduz a margem do negócio como o resultado de uma relação entre receita gerada, custos diretos, capacidade utilizada e estrutura comprometida." },
  ratPlainLbl: { en: "In plain terms", pt: "Em termos simples" },
  ratPlain: { en: "EBITDA margin = what is left of revenue after direct costs − the weight of the costs needed to sustain the operation.",
    pt: "Margem EBITDA = o que sobra da receita após os custos diretos − o peso dos custos necessários para sustentar a operação." },
  ratP2: { en: "Revenue is determined by the combination of internal capacity used, external capacity and the realized rate. Costs include both the firm's fixed structure and the cost of the external capacity used.",
    pt: "A receita é determinada pela combinação entre capacidade interna utilizada, capacidade externa e tarifa realizada. Já os custos incluem tanto a estrutura fixa da empresa quanto o custo da capacidade externa utilizada." },
  ratP3: { en: "The simulation therefore lets you explore how changes in utilization, rate, capacity, direct costs, structure and the use of freelancers alter the margin and the limits of the firm's viability.",
    pt: "Por isso, a simulação permite explorar como mudanças em utilização, tarifa, capacidade, custos diretos, estrutura e uso de freelancers alteram a margem e os limites de viabilidade do negócio." },
  ratP4: { en: "The goal is not to predict a single future outcome, but to understand which combinations of decisions and conditions make the operation economically sustainable.",
    pt: "O objetivo não é prever um único resultado futuro, mas entender quais combinações de decisões e condições tornam a operação economicamente sustentável." },
  foundTitle: { en: "Conceptual foundation", pt: "Fundamento conceitual" },
  foundLead: { en: "Six ideas hold the model together. They are the reason it produces a region rather than a number, and the reason its answers survive being questioned.",
    pt: "Seis ideias sustentam o modelo. São a razão de ele produzir uma região em vez de um número, e a razão de suas respostas sobreviverem ao questionamento." },

  f1t: { en: "One equation, two levers", pt: "Uma equação, duas alavancas" },
  f1b: { en: "Divide the core equation by net revenue and it collapses to m = (1−d) − (Hₓ × cₓ + F) ÷ [(H × U + Hₓ) × R]. Only two things move margin: the contribution rate, and how much structure each unit of revenue carries. Utilization, rate, capacity, seniority mix, external hours — every one of them is a different way of moving that second term. This is what keeps the model disciplined: nothing enters it that cannot be traced back to those two.",
    pt: "Divida a equação central pela receita líquida e ela colapsa em m = (1−d) − (Hₓ × cₓ + F) ÷ [(H × U + Hₓ) × R]. Só duas coisas movem a margem: a taxa de contribuição, e quanto de estrutura cada unidade de receita carrega. Utilização, tarifa, capacidade, mix de senioridade, horas externas — cada uma delas é uma maneira diferente de mexer no segundo termo. É isso que mantém o modelo disciplinado: nada entra nele que não possa ser rastreado até esses dois." },

  f2t: { en: "Economic floors, and why they move", pt: "Pisos econômicos, e por que eles se movem" },
  f2b: { en: "There is no single break-even. There is a ladder: the cost of the hour itself, the studio's own structure, total break-even, the promised margin, and reinvestment. Each floor reads simultaneously as a minimum utilization, a minimum rate and a maximum cost — the same equation solved for whichever unknown the decision needs. And the floors are not fixed. Every floor carries a height, a latency and a reversibility. Hiring raises the floor today and delivers capacity four months later. Firing lowers it slowly, with severance paid up front. That asymmetry is exactly what a static break-even hides, and it is why the same decision can be right or ruinous depending on how much contracted work stands behind it.",
    pt: "Não existe um único ponto de equilíbrio. Existe uma escada: o custo da própria hora, a estrutura do estúdio, o equilíbrio total, a margem prometida e o reinvestimento. Cada piso lê simultaneamente como uma utilização mínima, uma tarifa mínima e um teto de custo — a mesma equação resolvida para a incógnita que a decisão precisa. E os pisos não são fixos. Todo piso carrega uma altura, uma latência e uma reversibilidade. Contratar sobe o piso hoje e entrega capacidade quatro meses depois. Demitir desce devagar, com rescisão paga adiantada. Essa assimetria é exatamente o que um ponto de equilíbrio estático esconde, e é por isso que a mesma decisão pode ser certa ou ruinosa dependendo de quanto trabalho contratado existe por trás dela." },

  f3t: { en: "Six constraints, six owners", pt: "Seis restrições, seis donos" },
  f3b: { en: "A configuration is adequate only if it satisfies all six at once: economic, operational, commercial, delivery, structural and resilience. Naming them separately is what makes them assignable — each has an owner and a cadence at which it is worth re-examining. They are also different in kind: three are evaluated on the plan itself, one on external demand, one on the seniority mix, and one on an alternative scenario entirely. Resilience is the only one that looks outside the current year, which is why it is so often the one that binds once anyone finally measures it.",
    pt: "Uma configuração só é adequada se satisfizer as seis ao mesmo tempo: econômica, operacional, comercial, delivery, estrutural e resiliência. Nomeá-las separadamente é o que as torna atribuíveis — cada uma tem um dono e uma cadência em que vale reexaminá-la. Elas também são de naturezas diferentes: três são avaliadas sobre o próprio plano, uma sobre a demanda externa, uma sobre o mix de senioridade e uma sobre um cenário inteiramente alternativo. A resiliência é a única que olha para fora do exercício, e é por isso que costuma ser a que aperta assim que alguém finalmente a mede." },

  f4t: { en: "The feasible region — and the empty one", pt: "A região viável — e a vazia" },
  f4b: { en: "The intersection of the six is the space the business can actually occupy. Knowing which constraint is closest is more actionable than knowing the margin: if commercial binds the problem is demand, if operational binds it is capacity, if resilience binds it is cost rigidity. Each sends leadership attention somewhere different. And the most valuable state the model can report is an empty intersection, because it means no amount of operational effort resolves the situation — it is a problem with the shape of the business, not with its execution.",
    pt: "A interseção das seis é o espaço que o negócio pode de fato ocupar. Saber qual restrição está mais próxima é mais acionável que saber a margem: se a comercial aperta, o problema é demanda; se a operacional aperta, é capacidade; se a resiliência aperta, é rigidez de custo. Cada uma manda a atenção da liderança para um lugar diferente. E o estado mais valioso que o modelo pode reportar é uma interseção vazia, porque significa que nenhuma quantidade de esforço operacional resolve — é problema de forma do negócio, não de execução." },

  f5t: { en: "The robust point, not the maximum point", pt: "O ponto robusto, não o ponto máximo" },
  f5b: { en: "Maximising margin pushes the answer onto the wall of the region, where any forecast error puts the business outside it. The robust point instead maximises the smallest slack — the position furthest from every boundary at the same time. Its margin is deliberately lower than the maximum available, and that difference is the premium paid for robustness. Firms that operate at the wall deliver excellent quarters and bad years. The scales used to compare one boundary against another are still illustrative, so treat this point as a way of thinking rather than a recommendation.",
    pt: "Maximizar margem empurra a resposta para a parede da região, onde qualquer erro de previsão coloca o negócio do lado de fora. O ponto robusto, em vez disso, maximiza a menor folga — a posição mais distante de todas as fronteiras ao mesmo tempo. Sua margem é deliberadamente menor que a máxima disponível, e essa diferença é o prêmio pago por robustez. Empresas que operam na parede entregam trimestres excelentes e anos ruins. As escalas usadas para comparar uma fronteira com outra ainda são ilustrativas, então trate este ponto como um jeito de pensar, não como recomendação." },

  f6t: { en: "Why the ambition is above-market margin", pt: "Por que a ambição é margem acima do mercado" },
  f6b: { en: "The industry benchmark for professional services puts EBITDA near 10%, the top quintile around 14.5%, and the most mature firms near 27% — with billable utilization at a record low around 66%. A 15% target is therefore already top-quintile territory, not a return to normal. Optimising inside the current region takes you to the top of the current frontier, worth perhaps three to five points. Moving from ten to twenty requires moving the frontier itself, and that is four structural levers: pyramid leverage, realization, non-linear revenue and the weight of structure. Three of the four are not yet in this model, which is precisely the roadmap. The point of chasing above-market margin is not thrift — it is that a firm capturing more than the market has room to invest in what makes it different, and that investment is what sustains the margin the following year. Below-market margin forces the opposite: cutting the very things that would have created the difference.",
    pt: "O benchmark do setor de serviços profissionais coloca o EBITDA perto de 10%, o quintil superior em torno de 14,5% e as empresas mais maduras perto de 27% — com utilização faturável num mínimo histórico ao redor de 66%. Uma meta de 15% já é, portanto, território de quintil superior, não um retorno ao normal. Otimizar dentro da região atual leva ao topo da fronteira atual, o que vale talvez três a cinco pontos. Ir de dez para vinte exige mover a própria fronteira, e isso são quatro alavancas estruturais: alavancagem da pirâmide, realização, receita não-linear e o peso da estrutura. Três das quatro ainda não estão neste modelo, e é precisamente esse o roadmap. Perseguir margem acima do mercado não é economia — é que uma empresa que captura mais que o mercado tem espaço para investir naquilo que a torna diferente, e é esse investimento que sustenta a margem no ano seguinte. Margem abaixo do mercado força o contrário: cortar justamente aquilo que criaria a diferença." },

  benchNote: { en: "Benchmark figures are from the SPI Professional Services Maturity study and are indicative — calibrate against your own history before using them as a target.",
    pt: "Os números de benchmark vêm do estudo SPI Professional Services Maturity e são indicativos — calibre contra o histórico de vocês antes de usá-los como meta." },

  aboutNot: { en: "What it is not", pt: "O que ela não é" },
  aboutNotBody: { en: "It is not a P&L, a forecast, a cash flow, a monthly budget, a tax simulator, a project pricing model, a resourcing planner or a multi-studio consolidation. It has no months, no seasonality, no DSO and no invoice timing. One average rate stands for the whole operation and one ratio stands for every project's direct costs. Asking it for granularity it does not have is the main way to get a confidently wrong answer.",
    pt: "Não é um DRE, uma projeção, um fluxo de caixa, um orçamento mensal, um simulador tributário, um modelo de pricing por projeto, um planejador de alocação nem uma consolidação multi-estúdio. Não tem meses, sazonalidade, prazo de recebimento nem timing de faturamento. Uma tarifa média representa toda a operação e uma razão representa o custo direto de todos os projetos. Pedir a ela uma granularidade que não possui é a principal forma de obter uma resposta confiantemente errada." },
  aboutUse: { en: "How to use it", pt: "Como usá-la" },
  aboutUse1: { en: "Calibrate the denominators first. Available hours per FTE, delivery allocation, realized rate and realized utilization. If these are wrong, everything downstream is sophisticatedly wrong.",
    pt: "Calibre os denominadores primeiro. Horas disponíveis por FTE, alocação para entrega, tarifa realizada e utilização realizada. Se eles estiverem errados, todo o resto fica sofisticadamente errado." },
  aboutUse2: { en: "Read Level 1 before touching anything. It is the economic photograph: what the structure requires versus what it produces.",
    pt: "Leia o Nível 1 antes de mexer em qualquer coisa. É a fotografia econômica: o que a estrutura exige contra o que ela produz." },
  aboutUse3: { en: "Find the binding constraint before improving EBITDA. Knowing whether the problem is demand, price, capacity or rigidity changes which lever is worth pulling.",
    pt: "Ache a restrição ativa antes de tentar melhorar o EBITDA. Saber se o problema é demanda, preço, capacidade ou rigidez muda qual alavanca vale puxar." },
  aboutUse4: { en: "Test explicit hypotheses, not random slider moves. \u201cWhat if rate goes from 300 to 330?\u201d beats dragging until the numbers look good.",
    pt: "Teste hipóteses explícitas, não movimentos aleatórios. \u201cE se a tarifa for de 300 para 330?\u201d vale mais que arrastar até os números ficarem bonitos." },
  aboutUse5: { en: "Stress-test every configuration you like. A setup with great base-case margin that breaks under a 20% drop may be worth less than one with slightly lower margin and more flexibility.",
    pt: "Submeta a choque toda configuração que você gostar. Um arranjo com ótima margem no caso-base que quebra com queda de 20% pode valer menos que outro com margem um pouco menor e mais flexibilidade." },
  aboutUse6: { en: "Use the dictionary whenever a discussion turns ambiguous. Utilization, rate, capacity, contribution and project margin all sound obvious until two people discover they are using different denominators.",
    pt: "Use o dicionário sempre que uma discussão ficar ambígua. Utilização, tarifa, capacidade, contribuição e margem de projeto parecem óbvios até duas pessoas descobrirem que estão usando denominadores diferentes." },
  aboutLimits: { en: "Known limitations", pt: "Limitações conhecidas" },
  aboutL1: { en: "Constraint slack uses illustrative normalization scales, not calibrated against historical volatility. The binding constraint and the robust point are therefore interesting mathematical readings, not objective business truths.",
    pt: "A folga das restrições usa escalas de normalização ilustrativas, não calibradas contra volatilidade histórica. A restrição ativa e o ponto robusto são, portanto, leituras matemáticas interessantes, não verdades objetivas do negócio." },
  aboutL2: { en: "The model is annual and aggregate. Breaking even on the year can hide negative months.",
    pt: "O modelo é anual e agregado. Empatar no ano pode esconder meses negativos." },
  aboutL3: { en: "Currency is presentation only. Studios are not modelled separately and FX is entered by hand.",
    pt: "A moeda é apenas apresentação. Estúdios não são modelados separadamente e o câmbio é informado à mão." },
  aboutL4: { en: "Several diagnostics — client concentration, backlog coverage, realization, pyramid leverage — are documented in the dictionary but do not yet drive the engine.",
    pt: "Vários diagnósticos — concentração de clientes, cobertura de backlog, realização, alavancagem da pirâmide — estão documentados no dicionário mas ainda não movem o motor." },
  aboutL5: { en: "Nothing is saved. Reloading restores the defaults. Print a snapshot before changing a scenario you want to keep.",
    pt: "Nada é salvo. Recarregar restaura os padrões. Imprima um instantâneo antes de mudar um cenário que queira guardar." },
  aboutL6: { en: "All figures are illustrative model assumptions, not the firm's actuals. Reconcile with Finance, People and Delivery before any of this becomes a target.",
    pt: "Todos os valores são premissas ilustrativas do modelo, não realizados da empresa. Reconcilie com Finance, People e Delivery antes que qualquer coisa aqui vire meta." },
  scenario: { en: "Scenario", pt: "Cenário" },
  scenarioPh: { en: "Name this scenario", pt: "Nomeie este cenário" },
  print: { en: "Save as PDF", pt: "Salvar em PDF" },
  printHint: { en: "Opens the browser print dialog. Choose \u201cSave as PDF\u201d as the destination. All panels are expanded automatically so the snapshot is complete.",
    pt: "Abre a caixa de impressão do navegador. Escolha \u201cSalvar como PDF\u201d como destino. Todos os painéis são expandidos automaticamente para que o instantâneo fique completo." },
  structDetails: { en: "Structure details", pt: "Detalhe da estrutura" },
  hDerived: { en: "{fte} FTE × {h} h × {a} allocation", pt: "{fte} FTE × {h} h × {a} de alocação" },
  extDerived: { en: "{n} FTF × {h} h = {tot} billable hours", pt: "{n} FTF × {h} h = {tot} horas faturáveis" },
  marginEbitdaThere: { en: "EBITDA margin there", pt: "Margem EBITDA lá" },
  grossThere: { en: "Gross project margin there", pt: "Margem bruta de projeto lá" },
  vsTargetThere: { en: "vs. target {x}", pt: "vs. alvo {x}" },
  contribFloorLegend: { en: "Contribution floor", pt: "Piso de contribuição" },
  relatedDiag: { en: "related", pt: "relacionado" },
  relatedNote: { en: "Symbols on the left calculate the slack. Items marked as related are diagnostics that inform the constraint but do not currently enter its arithmetic.",
    pt: "Os símbolos à esquerda calculam a folga. Os marcados como relacionados são diagnósticos que informam a restrição mas não entram na aritmética dela hoje." },
  extFlexNote: { en: "External hours and their cost are assumed to flex proportionally with the shock — appropriate for on-demand capacity, not for retainers, minimum commitments or long notice periods.",
    pt: "Assume-se que horas externas e seu custo flexionam proporcionalmente ao choque — vale para capacidade sob demanda, não para retainers, compromissos mínimos ou avisos prévios longos." },
  titleSim: { en: "Where we can be", pt: "Onde podemos estar" },
  titleDict: { en: "Model variables", pt: "Variáveis do modelo" },
  leadSim: { en: "Three controls, three readings. Click the i on any variable for its canonical definition.",
    pt: "Três controles, três leituras. Clique no i de qualquer variável para a definição canônica." },
  leadDict: { en: "Measurement is the window it is captured over, latency is the time between deciding and seeing the effect, review is the cadence at which re-examining it makes sense. Chasing a variable weekly when its latency is annual is the most common way to spend energy without moving anything.",
    pt: "Medição é a janela de apuração, latência é o tempo entre decidir e ver o efeito, revisão é a cadência em que faz sentido reexaminar. Cobrar semanalmente uma variável de latência anual é a forma mais comum de gastar energia sem mover nada." },
  simulator: { en: "Simulator", pt: "Simulador" },
  dictionary: { en: "Dictionary", pt: "Dicionário" },
  margin: { en: "Margin", pt: "Margem" },
  runway: { en: "Runway", pt: "Fôlego" },
  binding: { en: "Binding", pt: "Aperto" },
  target: { en: "target", pt: "alvo" },
  underDrop: { en: "under a {x} drop", pt: "sob queda de {x}" },
  slack: { en: "slack", pt: "folga" },
  outside: { en: "outside the feasible region", pt: "fora da região viável" },
  months: { en: "months", pt: "meses" },
  month: { en: "month", pt: "mês" },
  feasibleRegion: { en: "Feasible region", pt: "Região viável" },
  withWithout: { en: "With and without resilience", pt: "Com e sem resiliência" },
  withOnly: { en: "With only", pt: "Só com" },
  current: { en: "current", pt: "atual" },
  mostRobust: { en: "most robust", pt: "mais robusto" },
  sixConstraints: { en: "The six constraints", pt: "As seis restrições" },
  inside: { en: "Inside the region", pt: "Dentro da região" },
  outsideShort: { en: "Outside the region", pt: "Fora da região" },
  bindingTag: { en: "binding", pt: "ativa" },
  slackNote: { en: "Slack normalized by the typical variation of each quantity. The symbols open the variables that govern each constraint.",
    pt: "Folga normalizada pela variação típica de cada grandeza. Os símbolos abrem as variáveis que governam cada restrição." },
  priceRobust: { en: "Price of robustness", pt: "Preço da robustez" },
  without: { en: "Without resilience", pt: "Sem resiliência" },
  with: { en: "With resilience", pt: "Com resiliência" },
  difference: { en: "Difference", pt: "Diferença" },
  noBind: { en: "does not bind", pt: "não aperta" },
  priceNote: { en: "Net revenue required by each model. The difference is what robustness costs, in points of revenue.",
    pt: "Receita líquida exigida por cada modelo. A diferença é o que a robustez custa, em pontos de receita." },
  utilization: { en: "Utilization", pt: "Utilização" },
  rate: { en: "Rate", pt: "Tarifa" },
  marginThere: { en: "Margin there", pt: "Margem lá" },
  minSlack: { en: "min slack", pt: "folga mín." },
  moveThere: { en: "Move the controls there", pt: "Mover os controles para lá" },
  hideAssump: { en: "Hide assumptions", pt: "Ocultar premissas" },
  openAssump: { en: "Open assumptions", pt: "Abrir premissas" },
  capCost: { en: "Capacity and cost", pt: "Capacidade e custo" },
  boundaries: { en: "Constraint boundaries", pt: "Limites das restrições" },
  shockScenario: { en: "Shock scenario", pt: "Cenário de choque" },
  search: { en: "Search variables", pt: "Buscar variável" },
  all: { en: "All", pt: "Todos" },
  sortLatency: { en: "Sort by latency", pt: "Ordenar por latência" },
  sortGroup: { en: "Sort by group", pt: "Ordenar por grupo" },
  variable: { en: "Variable", pt: "Variável" },
  latency: { en: "Latency", pt: "Latência" },
  measurement: { en: "Measurement", pt: "Medição" },
  review: { en: "Review", pt: "Revisão" },
  pitfall: { en: "Pitfall", pt: "Armadilha" },
  source: { en: "Source", pt: "Fonte" },
  openDict: { en: "open in dictionary →", pt: "abrir no dicionário →" },
  adjustSim: { en: "Adjust in the simulator →", pt: "Ajustar no simulador →" },
  noMatch: { en: "No variable matches that search. Try the symbol, the name or the code identifier.",
    pt: "Nenhuma variável corresponde a essa busca. Tente o símbolo, o nome ou o identificador de código." },
  seeDef: { en: "See definition", pt: "Ver definição" },
  immediate: { en: "immediate", pt: "imediata" },
  fxRates: { en: "FX rates", pt: "Taxas de câmbio" },
  fxNote: { en: "Conversion is linear, so the feasible region only changes scale — never shape. Switching currency changes no decision. Translation exposure in consolidation is a separate risk.",
    pt: "A conversão é linear, então a região viável só muda de escala — nunca de forma. Trocar de moeda não muda nenhuma decisão. Exposição cambial na consolidação é risco à parte." },
  perOne: { en: "per 1", pt: "por 1" },
  billableUtil: { en: "billable utilization", pt: "utilização faturável" },
  footer: { en: "{v} variables, {c} constraints. VARIABLES is the single source of truth — it feeds labels, detail panels and the dictionary. Managerial model: reconcile with Finance, People and Delivery before it becomes anyone's contractual target.",
    pt: "{v} variáveis, {c} restrições. VARIABLES é a fonte única de verdade — alimenta rótulos, detalhes e dicionário. Modelo gerencial: reconcilie com Finance, People e Delivery antes de virar meta contratual." },
};

const C = {
  ink: "#14161A", ink2: "#3A4048", muted: "#767E8A", faint: "#A2A9B3",
  paper: "#F5F6F7", surface: "#FFFFFF", rule: "#E3E6EA", rule2: "#CBD1D8",
  accent: "#0E5B60", accentSoft: "#E6F0EF", warn: "#8A6A14", warnSoft: "#F7F2E4",
  danger: "#A3382C", ok: "#2E6E52",
};
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const TYPES = {
  input: { l: { en: "Input", pt: "Entrada" }, c: "#185FA5", bg: "#E6F1FB" },
  derived: { l: { en: "Derived", pt: "Derivada" }, c: "#0F6E56", bg: "#E1F5EE" },
  boundary: { l: { en: "Boundary", pt: "Limite" }, c: "#993C1D", bg: "#FAECE7" },
  diagnostic: { l: { en: "Diagnostic", pt: "Diagnóstico" }, c: "#534AB7", bg: "#EEEDFE" },
};

/* ── engine: all internal values in base currency ── */
const STATUS = {
  active: { l: { en: "Active", pt: "Ativa" }, c: "#0F6E56", bg: "#E1F5EE",
    note: { en: "Directly changes a current model calculation or constraint.", pt: "Altera diretamente um cálculo ou restrição do modelo atual." } },
  diagnostic: { l: { en: "Diagnostic", pt: "Diagnóstico" }, c: "#534AB7", bg: "#EEEDFE",
    note: { en: "Calculated or conceptually useful, but does not define the feasible region.", pt: "Calculada ou conceitualmente útil, mas não define a região viável." } },
  future: { l: { en: "Future", pt: "Futura" }, c: "#8A6A14", bg: "#F7F2E4",
    note: { en: "Defined for future extensions. Not active in the V0.5 engine.", pt: "Definida para extensões futuras. Não ativa no motor V0.5." } },
  display: { l: { en: "Display", pt: "Exibição" }, c: "#767E8A", bg: "#F0F1F3",
    note: { en: "Affects presentation only, never the economics.", pt: "Afeta apenas a apresentação, nunca a economia." } },
};

/* Hot path: the robust-point search calls this ~875 times per render.
   Returning six numbers instead of six spread objects avoids ~5,000
   allocations per render. evaluate() wraps it; the maths is identical. */
function computeSlacks(U, R, p) {
  const H = p.fte * p.hoursPerFte * p.deliveryAllocation;
  const F = p.pFim + p.pMeio + p.overhead + p.shared;
  const externalBillable = (p.extFte || 0) * (p.extHoursPerFte || 0);
  const billableHours = H * U + externalBillable;
  const netRev = billableHours * R;
  const externalCost = externalBillable * (p.extCostPerHour || 0);
  const contribution = netRev - (netRev * p.d + externalCost);
  const margin = netRev > 0 ? contribution / netRev - F / netRev : -1;
  const fDown = F * (1 - p.elasticity * Math.max(0, (12 - p.latency) / 12));
  const netRevDown = netRev * (1 - p.shock);
  const marginDown = netRevDown > 0
    ? (netRevDown * (1 - p.d) - externalCost * (1 - p.shock) - fDown) / netRevDown : -1;
  const contribHour = billableHours > 0 ? contribution / billableHours : 0;
  const coverageNet = p.coverageIsGross ? p.coverage * (1 - (p.t || 0)) : p.coverage;
  return {
    econ: (margin - p.m) / 0.05,
    oper: (p.uMax - U) / 0.05,
    comm: coverageNet > 0 ? (coverageNet - netRev) / coverageNet / 0.1 : 0,
    deliv: (contribHour - p.contribFloor) / p.contribFloor / 0.1,
    struct: p.mixCeiling > 0 ? (p.mixCeiling - R) / p.mixCeiling / 0.1 : 0,
    resil: (marginDown - p.downsideFloor) / 0.05,
  };
}

function minSlack(U, R, p) {
  const s = computeSlacks(U, R, p);
  let m = s.econ;
  if (s.oper < m) m = s.oper;
  if (s.comm < m) m = s.comm;
  if (s.deliv < m) m = s.deliv;
  if (s.struct < m) m = s.struct;
  if (s.resil < m) m = s.resil;
  return m;
}

function evaluate(U, R, p) {
  /* internal committed capacity — external hours never enter H */
  const H = p.fte * p.hoursPerFte * p.deliveryAllocation;
  const F = p.pFim + p.pMeio + p.overhead + p.shared;

  const internalBillable = H * U;
  const externalBillable = (p.extFte || 0) * (p.extHoursPerFte || 0);
  const billableHours = internalBillable + externalBillable;

  const netRev = billableHours * R;
  const otherDirect = netRev * p.d;
  const externalCost = externalBillable * (p.extCostPerHour || 0);
  const directTotal = otherDirect + externalCost;
  const contribution = netRev - directTotal;

  /* margin cascade */
  const grossProjectMargin = netRev > 0 ? (contribution - p.pFim) / netRev : -1;
  const structureTotal = p.pMeio + p.overhead + p.shared;
  const ebitda = contribution - F;
  const margin = netRev > 0 ? ebitda / netRev : -1;

  /* structure intensity — an equivalent reading of the economic constraint, never an input */
  const structureIntensity = netRev > 0 ? (F + externalCost) / netRev : null;
  const maxStructureIntensity = 1 - p.d - p.m;
  const structureIntensityGap = structureIntensity == null ? null : structureIntensity - maxStructureIntensity;

  /* per billable hour */
  const contribHour = billableHours > 0 ? contribution / billableHours : 0;
  const internalCostPerBillableHour = internalBillable > 0 ? p.pFim / internalBillable : 0;
  const structurePerBillableHour = billableHours > 0 ? structureTotal / billableHours : 0;
  const externalShare = billableHours > 0 ? externalBillable / billableHours : 0;

  /* downside: external cost and hours flex with demand, committed cost does not */
  const fDown = F * (1 - p.elasticity * Math.max(0, (12 - p.latency) / 12));
  const netRevDown = netRev * (1 - p.shock);
  const externalCostDown = externalCost * (1 - p.shock);
  const marginDown = netRevDown > 0
    ? (netRevDown * (1 - p.d) - externalCostDown - fDown) / netRevDown : -1;

  /* revenue tax is a translation layer: it never touches costs or margin.
     Its only structural effect is converting gross-entered demand into the
     net basis the engine works in. */
  const t = p.t || 0;
  const grossRevenue = t < 0.999 ? netRev / (1 - t) : netRev;
  const grossRatePerHour = t < 0.999 ? R / (1 - t) : R;
  const coverageNet = p.coverageIsGross ? p.coverage * (1 - t) : p.coverage;

  const raw = {
    econ: (margin - p.m) / 0.05,
    oper: (p.uMax - U) / 0.05,
    comm: coverageNet > 0 ? (coverageNet - netRev) / coverageNet / 0.1 : 0,
    deliv: (contribHour - p.contribFloor) / p.contribFloor / 0.1,
    struct: p.mixCeiling > 0 ? (p.mixCeiling - R) / p.mixCeiling / 0.1 : 0,
    resil: (marginDown - p.downsideFloor) / 0.05,
  };
  const cs = CONSTRAINTS.map((c) => ({ ...c, slack: raw[c.id] }));
  return { H, F, netRev, margin, marginDown, fDown, contribHour, cs,
    internalBillable, externalBillable, billableHours, otherDirect, externalCost,
    directTotal, contribution, grossProjectMargin, structureTotal, ebitda,
    internalCostPerBillableHour, structurePerBillableHour, externalShare,
    structureIntensity, maxStructureIntensity, structureIntensityGap,
    grossRevenue, grossRatePerHour, coverageNet,
    feasible: cs.every((c) => c.slack >= 0), binding: cs.reduce((a, b) => (b.slack < a.slack ? b : a)) };
}

function envelope(p, withResilience) {
  const H = p.fte * p.hoursPerFte * p.deliveryAllocation;
  const F = p.pFim + p.pMeio + p.overhead + p.shared;
  const FH = (p.extFte || 0) * (p.extHoursPerFte || 0);
  const FLc = FH * (p.extCostPerHour || 0);
  const fDown = F * (1 - p.elasticity * Math.max(0, (12 - p.latency) / 12));
  const cols = [];
  for (let U = 0.5; U <= 0.951; U += 0.005) {
    if (U > p.uMax + 1e-9) continue;
    const B = H * U + FH;
    if (B <= 0) continue;
    const kE = 1 - p.d - p.m;
    const kR = (1 - p.shock) * (1 - p.d - p.downsideFloor);
    const low = Math.max(
      kE > 0.01 ? (F + FLc) / (B * kE) : Infinity,
      (p.contribFloor + FLc / B) / (1 - p.d),
      withResilience ? (kR > 0.01 ? (fDown + FLc * (1 - p.shock)) / (B * kR) : Infinity) : 0
    );
    const covNet = p.coverageIsGross ? p.coverage * (1 - (p.t || 0)) : p.coverage;
    const high = Math.min(p.mixCeiling, covNet / B);
    if (isFinite(low) && low <= high) cols.push({ U, low, high });
  }
  return cols;
}

function mostRobustPoint(p) {
  let best = null;
  envelope(p, true).forEach(({ U, low, high }) => {
    for (let i = 0; i <= 24; i++) {
      const R = low + ((high - low) * i) / 24;
      const min = minSlack(U, R, p);
      if (!best || min > best.min) best = { U, R, min };
    }
  });
  return best;
}

/* ── atoms ── */
const Card = ({ children, style, className }) => (
  <div className={"card" + (className ? " " + className : "")} style={{ background: C.surface, border: `1px solid ${C.rule}`, borderRadius: 3, ...style }}>{children}</div>
);
const Eyebrow = ({ children, right }) => (
  <div className="em-f em-ib em-jb em-g2" style={{ borderBottom: `1px solid ${C.rule}`, padding: "10px 14px" }}>
    <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: C.muted }}>{children}</span>
    {right}
  </div>
);
const Btn = ({ active, onClick, children }) => (
  <button onClick={onClick} style={{ fontSize: 11, padding: "4px 9px", borderRadius: 2, cursor: "pointer",
    border: `1px solid ${active ? C.accent : C.rule}`, background: active ? C.accentSoft : C.surface,
    color: active ? C.accent : C.muted }}>{children}</button>
);
const Info = ({ onClick, title }) => (
  <button onClick={(ev) => { ev.stopPropagation(); onClick(); }} title={title}
    style={{ width: 15, height: 15, borderRadius: 8, border: `1px solid ${C.rule2}`, background: "transparent",
      color: C.faint, fontSize: 9.5, lineHeight: 1, cursor: "pointer", padding: 0, flexShrink: 0 }}>i</button>
);

function LatencyBar({ months, lang, width = 82 }) {
  const w = Math.min(100, (months / 18) * 100);
  const color = months <= 2 ? "#1D9E75" : months <= 6 ? "#BA7517" : "#993C1D";
  const label = months === 0 ? T(UI.immediate, lang)
    : months + " " + (months === 1 ? T(UI.month, lang) : T(UI.months, lang));
  return (
    <div style={{ width, flexShrink: 0 }}>
      <div style={{ height: 3, background: C.paper }}>
        <div style={{ height: 3, width: `${Math.max(4, w)}%`, background: color }} />
      </div>
      <div style={{ fontFamily: MONO, fontSize: 9.5, color: C.faint, marginTop: 3 }}>{label}</div>
    </div>
  );
}

function VariableDetail({ v, lang, sym, onClose, onOpen }) {
  if (!v) return null;
  const t = TYPES[v.type];
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.rule2}`, borderRadius: 3, padding: "14px" }}>
      <div className="em-f em-is em-jb em-g2" style={{ marginBottom: 8 }}>
        <div className="em-f em-ib em-w" style={{ gap: 8 }}>
          <span style={{ fontFamily: MONO, fontSize: 12, color: C.accent, fontWeight: 500 }}>{v.symbol}</span>
          <span style={{ fontSize: 14, fontWeight: 500 }}>{T(v.name, lang)}</span>
          <span style={{ fontSize: 9.5, padding: "1px 6px", borderRadius: 2, background: t.bg, color: t.c }}>{T(t.l, lang)}</span>
          <span style={{ fontSize: 9.5, padding: "1px 6px", borderRadius: 2, background: STATUS[v.modelStatus].bg, color: STATUS[v.modelStatus].c }}>{T(STATUS[v.modelStatus].l, lang)}</span>
          <span style={{ fontFamily: MONO, fontSize: 10, color: C.faint }}>{v.money ? sym + " " + T(v.unit, lang) : T(v.unit, lang)}</span>
        </div>
        {onClose && <button onClick={onClose} style={{ background: "none", border: "none", color: C.faint, cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>}
      </div>
      <div style={{ fontSize: 12.5, color: C.ink2, lineHeight: 1.6, marginBottom: 12 }}>{T(v.definition, lang)}</div>
      {v.formula && (
        <div style={{ fontFamily: MONO, fontSize: 12.5, background: C.paper, border: `1px solid ${C.rule}`, padding: "9px 12px", borderRadius: 2, marginBottom: 12 }}>{v.formula}</div>
      )}
      <div className="em-f em-ib em-g2" style={{ fontSize: 11.5, color: C.muted, marginBottom: 12, lineHeight: 1.5 }}>
        <span style={{ fontFamily: MONO, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.08em", color: C.faint, flexShrink: 0 }}>{T(UI.engineNoteLabel, lang)}</span>
        <span>{v.engineNote ? T(v.engineNote, lang) : T(STATUS[v.modelStatus].note, lang)}</span>
      </div>
      <div className="em-f em-w" style={{ border: `1px solid ${C.rule}`, marginBottom: 10 }}>
        {[[T(UI.measurement, lang), T(MEAS[v.horizon.measurement], lang)],
          [T(UI.latency, lang), v.horizon.latency === 0 ? T(UI.immediate, lang) : `${v.horizon.latency} ${T(UI.months, lang)}`],
          [T(UI.review, lang), T(REV[v.horizon.review], lang)]].map(([l, val], i) => (
          <div key={l} style={{ flex: 1, minWidth: 110, padding: "8px 12px", borderLeft: i ? `1px solid ${C.rule}` : "none" }}>
            <div style={{ fontFamily: MONO, fontSize: 9, color: C.faint, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 3 }}>{l}</div>
            <div style={{ fontSize: 12 }}>{val}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.5, marginBottom: 10 }}>{T(v.horizon.latencyNote, lang)}</div>
      <div style={{ background: C.warnSoft, borderLeft: `2px solid ${C.warn}`, padding: "10px 12px", marginBottom: 10 }}>
        <div style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", color: C.warn, marginBottom: 5 }}>{T(UI.pitfall, lang)}</div>
        <div style={{ fontSize: 12.5, color: C.ink2, lineHeight: 1.6 }}>{T(v.pitfall, lang)}</div>
      </div>
      <div className="em-f em-ib em-g2 em-w" style={{ fontSize: 11.5, color: C.faint }}>
        <span style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase" }}>{T(UI.source, lang)}</span>
        <span style={{ color: C.muted }}>{T(v.source, lang)}</span>
        <span style={{ marginLeft: "auto", fontFamily: MONO, fontSize: 10.5, color: C.rule2 }}>{v.id}</span>
        {onOpen && <button onClick={() => onOpen(v.id)} style={{ fontSize: 11, background: "none", border: "none", color: C.accent, cursor: "pointer", padding: 0 }}>{T(UI.openDict, lang)}</button>}
      </div>
    </div>
  );
}

function Slider({ varId, lang, value, min, max, step, onChange, display, suffix, onInfo, compact }) {
  const v = V(varId);
  return (
    <div style={{ marginBottom: compact ? 11 : 14 }}>
      <div className="em-f em-ib em-jb em-g2" style={{ marginBottom: 4 }}>
        <span className="em-f em-ic em-g15" style={{ minWidth: 0 }}>
          <label style={{ fontSize: compact ? 12 : 12.5, color: C.ink2 }}>{T(v.name, lang)}</label>
          <Info onClick={() => onInfo(varId)} title={T(UI.seeDef, lang)} />
        </span>
        <span style={{ fontFamily: MONO, fontSize: 12.5, fontWeight: 500, whiteSpace: "nowrap" }}>
          {display(value)}{suffix && <span style={{ color: C.faint }}> {suffix}</span>}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(ev) => onChange(parseFloat(ev.target.value))} style={{ width: "100%", accentColor: C.accent, height: 3 }} />
    </div>
  );
}

function Region({ p, current, best, showWithout, lang, fmtRateAxis }) {
  const W = 620, Ht = 290, ml = 66, mr = 16, mt = 16, mb = 34;
  const u0 = 0.5, u1 = 0.95, r0 = 180, r1 = 520;
  const X = (u) => ml + ((u - u0) / (u1 - u0)) * (W - ml - mr);
  const Y = (r) => mt + (1 - (r - r0) / (r1 - r0)) * (Ht - mt - mb);
  const cl = (r) => Math.min(r1, Math.max(r0, r));
  const poly = (cols) => cols.length ? [...cols.map((c) => `${X(c.U).toFixed(1)},${Y(cl(c.high)).toFixed(1)}`),
    ...[...cols].reverse().map((c) => `${X(c.U).toFixed(1)},${Y(cl(c.low)).toFixed(1)}`)].join(" ") : null;

  const H = p.fte * p.hoursPerFte * p.deliveryAllocation, F = p.pFim + p.pMeio + p.overhead + p.shared;
  const FH = (p.extFte || 0) * (p.extHoursPerFte || 0), FLc = FH * (p.extCostPerHour || 0);
  const B = (u) => H * u + FH;
  const fDown = F * (1 - p.elasticity * Math.max(0, (12 - p.latency) / 12));
  const curve = (fn) => {
    const pts = [];
    for (let u = u0; u <= u1; u += 0.01) { const r = fn(u); if (r >= r0 && r <= r1) pts.push(`${X(u).toFixed(1)},${Y(r).toFixed(1)}`); }
    return pts.length > 1 ? pts.join(" ") : null;
  };
  const cEcon = curve((u) => (F + FLc) / (B(u) * (1 - p.d - p.m)));
  const cRes = curve((u) => (fDown + FLc * (1 - p.shock)) / (B(u) * (1 - p.shock) * (1 - p.d - p.downsideFloor)));
  const covNet = p.coverageIsGross ? p.coverage * (1 - (p.t || 0)) : p.coverage;
  const cCov = curve((u) => covNet / B(u));
  /* delivery floor: CM/h >= floor  ->  R >= (floor + FLc/B) / (1 - d) */
  const cFloor = curve((u) => (p.contribFloor + FLc / B(u)) / (1 - p.d));
  const withR = envelope(p, true), withoutR = envelope(p, false);

  return (
    <svg viewBox={`0 0 ${W} ${Ht}`} style={{ width: "100%", display: "block" }}>
      {[0.6, 0.7, 0.8, 0.9].map((u) => (
        <g key={u}>
          <line x1={X(u)} x2={X(u)} y1={mt} y2={Ht - mb} stroke={C.rule} strokeWidth="0.5" />
          <text x={X(u)} y={Ht - mb + 14} textAnchor="middle" fontFamily={MONO} fontSize="9" fill={C.faint}>{Math.round(u * 100)}%</text>
        </g>
      ))}
      {[200, 300, 400, 500].map((r) => (
        <g key={r}>
          <line x1={ml} x2={W - mr} y1={Y(r)} y2={Y(r)} stroke={C.rule} strokeWidth="0.5" />
          <text x={ml - 6} y={Y(r) + 3} textAnchor="end" fontFamily={MONO} fontSize="9" fill={C.faint}>{fmtRateAxis(r)}</text>
        </g>
      ))}
      <text x={(ml + W - mr) / 2} y={Ht - 4} textAnchor="middle" fontFamily={MONO} fontSize="9" fill={C.faint}>{T(UI.billableUtil, lang)}</text>

      {showWithout && withoutR.length > 0 && <polygon points={poly(withoutR)} fill="#BA7517" opacity="0.10" stroke="#BA7517" strokeWidth="0.6" strokeDasharray="3 3" />}
      {withR.length > 0 && <polygon points={poly(withR)} fill="#1D9E75" opacity="0.20" />}
      {cEcon && <polyline points={cEcon} fill="none" stroke="#BA7517" strokeWidth="1.4" />}
      {cRes && <polyline points={cRes} fill="none" stroke="#D85A30" strokeWidth="1.4" />}
      {cCov && <polyline points={cCov} fill="none" stroke="#378ADD" strokeWidth="1.4" />}
      {cFloor && <polyline points={cFloor} fill="none" stroke="#4A7C7E" strokeWidth="1.4" />}
      <line x1={ml} x2={W - mr} y1={Y(cl(p.mixCeiling))} y2={Y(cl(p.mixCeiling))} stroke="#2A5570" strokeWidth="1.4" />
      <line x1={X(p.uMax)} x2={X(p.uMax)} y1={mt} y2={Ht - mb} stroke="#7F77DD" strokeWidth="1.4" strokeDasharray="4 3" />
      {best && <><circle cx={X(best.U)} cy={Y(cl(best.R))} r="5" fill={C.ok} /><circle cx={X(best.U)} cy={Y(cl(best.R))} r="10" fill="none" stroke={C.ok} strokeWidth="0.6" opacity="0.5" /></>}
      {best && <line x1={X(current.U)} y1={Y(cl(current.R))} x2={X(best.U)} y2={Y(cl(best.R))} stroke={C.ink} strokeWidth="0.6" strokeDasharray="2 2" opacity="0.5" />}
      <circle cx={X(current.U)} cy={Y(cl(current.R))} r="4.5" fill={C.ink} />
    </svg>
  );
}

const Level = ({ tag, question, children }) => (
  <div className="em-f em-w em-ie em-jb em-g2 lvl" style={{ marginTop: 30, marginBottom: 12 }}>
    <div>
      <div style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.faint }}>{tag}</div>
      <h2 style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.01em", margin: "5px 0 0" }}>{question}</h2>
    </div>
    {children}
  </div>
);

const Row = ({ label, value, tone, strong, onInfo }) => (
  <div className="em-f em-ib em-jb em-g3" style={{ padding: "7px 0", borderBottom: `1px solid ${C.rule}` }}>
    <span className="em-f em-ic em-g15" style={{ fontSize: 12.5, color: strong ? C.ink : C.ink2 }}>
      {label}{onInfo && <Info onClick={onInfo} title="" />}
    </span>
    <span style={{ fontFamily: MONO, fontSize: strong ? 14 : 12.5, fontWeight: strong ? 600 : 500,
      color: tone === "bad" ? C.danger : tone === "ok" ? C.ok : C.ink, whiteSpace: "nowrap" }}>{value}</span>
  </div>
);

const CascadeRow = ({ label, perHour, pct, kind, mono }) => {
  const isTotal = kind === "total";
  const color = kind === "neg" ? C.danger : isTotal ? C.ink : C.ink2;
  return (
    <div className="em-f em-ib em-jb em-g3"
      style={{ padding: isTotal ? "8px 0" : "6px 0",
        borderTop: isTotal ? `1px solid ${C.rule2}` : "none",
        borderBottom: isTotal ? "none" : `1px solid ${C.rule}` }}>
      <span style={{ fontSize: 12.5, color, fontWeight: isTotal ? 600 : 400 }}>{label}</span>
      <span className="em-f em-ib em-g4" style={{ fontFamily: mono, whiteSpace: "nowrap" }}>
        <span style={{ fontSize: 12.5, color, width: 92, textAlign: "right", display: "inline-block" }}>{perHour}</span>
        <span style={{ fontSize: 12.5, color, fontWeight: isTotal ? 600 : 400, width: 62, textAlign: "right", display: "inline-block" }}>{pct}</span>
      </span>
    </div>
  );
};

const APP_CSS = `
/* ── Layout primitives. Explicit CSS so the app does not depend on ambient
   Tailwind utilities, which do not exist outside this preview environment. ── */
.em-f{display:flex}
.em-w{flex-wrap:wrap}
.em-fc{flex-direction:column}
.em-ib{align-items:baseline}
.em-ic{align-items:center}
.em-is{align-items:flex-start}
.em-ie{align-items:flex-end}
.em-jb{justify-content:space-between}
.em-g1{gap:4px}.em-g15{gap:6px}.em-g2{gap:8px}.em-g3{gap:12px}
.em-g4{gap:16px}.em-g5{gap:20px}.em-g6{gap:24px}
.em-min0{min-width:0}
.em-f > *{min-width:0}

/* ── Responsive grids. One column by default; widen only when there is room. ── */
.em-l1,.em-cascade,.em-cons,.em-region,.em-levers{
  display:grid;grid-template-columns:1fr;gap:16px;align-items:start}
.em-cons{gap:0}
.em-cascade{gap:0}
@media (min-width:760px){
  .em-l1{grid-template-columns:1fr 1fr}
  .em-cons{grid-template-columns:1fr 1fr}
  .em-levers{grid-template-columns:1fr 1fr}
}
@media (min-width:900px){
  .em-cascade{grid-template-columns:1.6fr 1fr;gap:0}
}
@media (min-width:980px){
  .em-region{grid-template-columns:1.5fr 1fr;gap:16px}
}
@media (min-width:1180px){
  .em-l1{grid-template-columns:1.5fr 0.9fr 1.1fr}
}
.em-cell{min-width:0}
.em-cascade-r{border-top:1px solid #E3E6EA;padding:14px 16px}
@media (min-width:900px){
  .em-cascade-r{border-top:none;border-left:1px solid #E3E6EA}
}
.em-cons-cell{border-bottom:1px solid #E3E6EA;min-width:0}
@media (min-width:760px){
  .em-cons-cell:nth-child(odd){border-right:1px solid #E3E6EA}
}

/* ── Chart: scale to its container, never force the page wider. ── */
.em-chart{width:100%;max-width:100%;min-width:0;overflow:hidden}
.em-chart svg{width:100%;max-width:100%;height:auto;display:block}
@media (max-width:480px){
  .em-chart{padding-left:0;padding-right:0}
}
html,body{max-width:100%;overflow-x:hidden}


@media print {
  @page { size: A4 portrait; margin: 12mm; }
  body { background: #fff !important; }
  .noprint { display: none !important; }
  .card { break-inside: avoid; page-break-inside: avoid; }
  .lvl { break-after: avoid; page-break-after: avoid; }
  input[type=range] { display: none !important; }
  .sl-print { display: inline !important; }
}
.sl-print { display: none; }
`;

const SIBlock = ({ e, p, t, pctS, ppS, compact }) => {
  if (e.structureIntensity == null) return <span style={{ fontFamily: MONO, fontSize: 12, color: C.faint }}>—</span>;
  const over = e.structureIntensityGap > 0;
  return (
    <div>
      <div style={{ fontFamily: MONO, fontSize: compact ? 15 : 30, fontWeight: 600, letterSpacing: "-0.02em",
        lineHeight: 1.1, color: over ? C.danger : C.ok }}>{pctS(e.structureIntensity)}</div>
      <div style={{ marginTop: compact ? 5 : 12 }}>
        <div className="em-f em-ib em-jb em-g3" style={{ padding: "4px 0" }}>
          <span style={{ fontSize: 11.5, color: C.ink2 }}>{t("siMax")}</span>
          <span style={{ fontFamily: MONO, fontSize: 12.5 }}>{pctS(e.maxStructureIntensity)}</span>
        </div>
        <div className="em-f em-ib em-jb em-g3" style={{ padding: "4px 0", borderTop: `1px solid ${C.rule}` }}>
          <span style={{ fontSize: 11.5, color: C.ink2 }}>{over ? t("siExcess") : t("siHeadroom")}</span>
          <span style={{ fontFamily: MONO, fontSize: 13, fontWeight: 600, color: over ? C.danger : C.ok }}>
            {over ? ppS(e.structureIntensityGap) : ppS(-e.structureIntensityGap)}
          </span>
        </div>
      </div>
    </div>
  );
};

/* Defined at module scope. Declaring it inside the component gives it a new
   identity on every render, which makes React unmount and remount the whole
   subtree — including the eleven sliders it contains. That is what made
   dragging stutter. */
const Acc = ({ label, right, open: o, onToggle, children }) => (
  <div style={{ borderTop: `1px solid ${C.rule}` }}>
    <button onClick={onToggle} className="em-f em-ic em-jb noprint"
      style={{ width: "100%", padding: "10px 16px", background: "none", border: "none", cursor: "pointer", fontSize: 11.5, color: C.muted, fontFamily: SANS }}>
      <span>{label}</span>
      <span style={{ fontFamily: MONO, fontSize: 11, color: C.faint }}>{right}{right ? " · " : ""}{o ? "−" : "+"}</span>
    </button>
    {o && <div style={{ padding: "4px 16px 6px", background: "#FAFBFB" }}>{children}</div>}
  </div>
);

export default function EconomicModel() {
  const [lang, setLang] = useState("pt");
  const [currency, setCurrency] = useState("BRL");
  const [fx, setFx] = useState(DEFAULT_FX);
  const [showFx, setShowFx] = useState(false);
  const [tab, setTab] = useState("simulator");
  const [scenario, setScenario] = useState("");
  const [p, setP] = useState({
    fte: 40, hoursPerFte: 1200, deliveryAllocation: 1.0, U: 0.72, R: 300, d: 0.12,
    pFim: 5400000, pMeio: 1800000, overhead: 1200000, shared: 600000,
    m: 0.15, uMax: 0.8, coverage: 13500000, contribFloor: 200, mixCeiling: 420,
    extFte: 0, extHoursPerFte: 1500, extCostPerHour: 150, t: 0.0865, coverageIsGross: false,
    shock: 0.25, elasticity: 0.1, latency: 3, downsideFloor: 0,
  });
  const [detail, setDetail] = useState(null);
  const [showCapacity, setShowCapacity] = useState(false);
  const [showStructure, setShowStructure] = useState(false);
  const [showBounds, setShowBounds] = useState(false);
  const [showStress, setShowStress] = useState(false);
  const [showWithout, setShowWithout] = useState(true);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [statusF, setStatusF] = useState("all");
  const [open, setOpen] = useState(null);
  const [order, setOrder] = useState("group");

  const t = (k) => T(UI[k], lang);
  const locale = lang === "pt" ? "pt-BR" : "en-US";
  const nf = (n, d = 0) => (isFinite(n) ? n : 0).toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  const pctS = (n, d = 1) => (isFinite(n) ? nf(n * 100, d) + "%" : "—");
  const ppS = (n) => (n >= 0 ? "+" : "−") + nf(Math.abs(n) * 100, 1) + " pp";

  const rate = fx[currency] || 1;
  const sym = CURRENCIES[currency].sym;
  const conv = (base) => base / rate;
  const money = (base, d = 0) => sym + " " + nf(conv(base), d);
  const moneyM = (base) => sym + " " + nf(conv(base) / 1e6, 2) + "m";
  const moneyS = (base) => (base < 0 ? "−" : "") + moneyM(Math.abs(base));

  const set = (k) => (v) => setP((s) => ({ ...s, [k]: v }));
  const setF = (newF) => setP((s) => {
    const cur = s.pFim + s.pMeio + s.overhead + s.shared, k = cur > 0 ? newF / cur : 1;
    return { ...s, pFim: s.pFim * k, pMeio: s.pMeio * k, overhead: s.overhead * k, shared: s.shared * k };
  });
  const setH = (newH) => setP((s) => {
    const per = s.hoursPerFte * s.deliveryAllocation;
    return per > 0 ? { ...s, fte: newH / per } : s;
  });
  const openInDictionary = (id) => { setTab("dictionary"); setOpen(id); setDetail(null); setQuery(""); setGroup("all"); setStatusF("all"); };
  const doPrint = () => {
    setShowCapacity(true); setShowStructure(true); setShowBounds(true); setShowStress(true);
    setTimeout(() => window.print(), 120);
  };

  /* Numbers update instantly; boundaries and the robust point settle after the
     drag. Conceptually right too — the frontier only moves with structural
     variables, so it does not need to chase the operating point in real time. */
  const pDef = useDeferredValue(p);
  const e = useMemo(() => evaluate(p.U, p.R, p), [p]);
  const best = useMemo(() => mostRobustPoint(pDef), [pDef]);
  const bh = e.billableHours;
  const extMargin = p.R * (1 - p.d) - p.extCostPerHour;
  const extHours = p.extFte * p.extHoursPerFte;
  const extCost = extHours * p.extCostPerHour;

  /* ── Level 1 — external capacity now included, which the previous version missed ── */
  const k = 1 - p.d - p.m;
  const targetFeasible = k > 0.001;
  const currentNetRevenue = e.netRev;
  const requiredNetRevenue = targetFeasible ? (e.F + extCost) / k : null;
  const revenueGap = requiredNetRevenue == null ? null : currentNetRevenue - requiredNetRevenue;
  const ebitda = e.ebitda;

  const requiredBillable = requiredNetRevenue == null || p.R <= 0 ? null : requiredNetRevenue / p.R;
  const requiredU = requiredBillable == null || e.H <= 0 ? null : (requiredBillable - extHours) / e.H;
  const requiredR = requiredNetRevenue == null || bh <= 0 ? null : requiredNetRevenue / bh;
  const supportedFixedCost = targetFeasible ? currentNetRevenue * k - extCost : null;
  const costGap = supportedFixedCost == null ? null : e.F - supportedFixedCost;

  const kRes = (1 - p.shock) * (1 - p.d - p.downsideFloor);
  const reqResil = kRes > 0.01 ? (e.fDown + extCost * (1 - p.shock)) / kRes : null;
  const extra = requiredNetRevenue != null && reqResil != null ? reqResil - requiredNetRevenue : null;

  /* Gross is a translation for invoicing and CRM. It never enters the economics. */
  const toGross = (net) => (net == null || p.t >= 0.999 ? null : net / (1 - p.t));
  const requiredGross = toGross(requiredNetRevenue);
  const reqResilGross = toGross(reqResil);
  const currentGross = e.grossRevenue;
  const grossGap = requiredGross == null ? null : currentGross - requiredGross;
  const resilBinds = extra != null && extra > 0.5;
  /* Deliverability uses the existing feasible-region engine: best is null iff the region is empty. */
  const deliverable = best != null;

  const readings = {
    econ: `${pctS(e.margin)} / ${pctS(p.m, 0)}`,
    oper: `${pctS(p.U)} / ${pctS(p.uMax, 0)}`,
    comm: `${moneyM(e.netRev)} / ${moneyM(e.coverageNet)}`,
    deliv: `${money(e.contribHour)} / ${money(p.contribFloor)}`,
    struct: `${money(p.R)} / ${money(p.mixCeiling)}`,
    resil: `${pctS(e.marginDown)} / ${pctS(p.downsideFloor, 0)}`,
  };

  const list = useMemo(() => {
    const v = VARIABLES.filter((x) =>
      (group === "all" || x.group === group) &&
      (statusF === "all" || x.modelStatus === statusF) &&
      (!query || (T(x.name, lang) + T(x.definition, lang) + x.id + x.symbol).toLowerCase().includes(query.toLowerCase())));
    return order === "latency" ? [...v].sort((a, b) => a.horizon.latency - b.horizon.latency) : v;
  }, [query, group, statusF, order, lang]);

  return (
    <div style={{ background: C.paper, minHeight: "100%", fontFamily: SANS, color: C.ink }}>
      <style>{APP_CSS}</style>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px 64px" }}>

        {/* ── header ── */}
        <div className="em-f em-w em-ie em-jb em-g3" style={{ marginBottom: 8 }}>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: C.accent, marginBottom: 6 }}>{t("eyebrow")}</div>
            <h1 style={{ fontSize: 25, fontWeight: 600, letterSpacing: "-0.02em", margin: 0 }}>
              {tab === "simulator" ? t("titleSim") : tab === "dictionary" ? t("titleDict") : t("aboutTitle")}
            </h1>
            <div style={{ fontFamily: MONO, fontSize: 12.5, color: C.ink2, marginTop: 7 }}>
              EBITDA = (H × U + Hₓ) × R × (1−d) − Hₓ × cₓ − F
            </div>
          </div>
          <div className="em-f em-w em-ic em-g1 noprint">
            {Object.keys(CURRENCIES).map((c) => (
              <Btn key={c} active={currency === c} onClick={() => setCurrency(c)}>{CURRENCIES[c].sym} {c}</Btn>
            ))}
            <Btn active={showFx} onClick={() => setShowFx(!showFx)}>fx</Btn>
            <span style={{ width: 8 }} />
            {["pt", "en"].map((l) => (<Btn key={l} active={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</Btn>))}
            <span style={{ width: 8 }} />
            <Btn active={tab === "simulator"} onClick={() => setTab("simulator")}>{t("simulator")}</Btn>
            <Btn active={tab === "dictionary"} onClick={() => setTab("dictionary")}>{t("dictionary")}</Btn>
            <Btn active={tab === "about"} onClick={() => setTab("about")}>{t("about")}</Btn>
          </div>
        </div>

        {/* scenario name + print */}
        <div className="em-f em-w em-ic em-g2" style={{ marginBottom: 10 }}>
          <span style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint }}>{t("scenario")}</span>
          <input value={scenario} onChange={(ev) => setScenario(ev.target.value)} placeholder={t("scenarioPh")}
            style={{ minWidth: 200, flex: "0 1 300px", fontSize: 12.5, padding: "4px 9px", border: `1px solid ${C.rule2}`, borderRadius: 2, outline: "none", background: C.surface, fontFamily: SANS }} />
          <span style={{ fontFamily: MONO, fontSize: 11, color: C.faint }}>{new Date().toLocaleDateString(locale)}</span>
          <button onClick={doPrint} className="noprint"
            style={{ fontSize: 11.5, padding: "5px 12px", borderRadius: 2, border: `1px solid ${C.accent}`, background: C.accentSoft, color: C.accent, cursor: "pointer" }}>
            {t("print")}
          </button>
          <span className="noprint" style={{ fontSize: 10.5, color: C.faint, flex: 1, minWidth: 200, lineHeight: 1.45 }}>{t("printHint")}</span>
        </div>

        <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, maxWidth: 660, marginBottom: 4 }}>
          {t("netOnly")}
          {currency !== "BRL" && <span style={{ marginLeft: 6, color: C.muted }}>· {t("displayConv")}</span>}
        </div>

        {showFx && (
          <Card style={{ marginTop: 12 }}>
            <Eyebrow right={<Info onClick={() => { setTab("simulator"); setDetail("fxRate"); }} title={t("seeDef")} />}>{t("fxRates")}</Eyebrow>
            <div className="em-f em-w em-g5" style={{ padding: "14px" }}>
              {["EUR", "GBP"].map((c) => (
                <div key={c} style={{ minWidth: 150 }}>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 5 }}>
                    R$ {t("perOne")} {CURRENCIES[c].sym} · {T(CURRENCIES[c].name, lang)}
                  </div>
                  <input type="number" step="0.01" min="0.01" value={fx[c]}
                    onChange={(ev) => setFx((s) => ({ ...s, [c]: Math.max(0.01, parseFloat(ev.target.value) || 0.01) }))}
                    style={{ width: 110, fontFamily: MONO, fontSize: 12.5, padding: "5px 8px", border: `1px solid ${C.rule2}`, borderRadius: 2, outline: "none", background: C.surface }} />
                </div>
              ))}
              <div style={{ flex: 1, minWidth: 240, fontSize: 11, color: C.faint, lineHeight: 1.55, borderLeft: `2px solid ${C.rule}`, paddingLeft: 12 }}>{t("fxNote")}</div>
            </div>
          </Card>
        )}

        {tab === "about" && (
          <div style={{ maxWidth: 760 }}>
            <Card style={{ marginTop: 14 }}>
              <Eyebrow>{t("aboutIs")}</Eyebrow>
              <p style={{ padding: "14px 16px", fontSize: 13, color: C.ink2, lineHeight: 1.7, margin: 0 }}>{t("aboutIsBody")}</p>
            </Card>

            <Card style={{ marginTop: 14 }}>
              <Eyebrow>{t("ratTitle")}</Eyebrow>
              <div style={{ padding: "14px 16px" }}>
                <p style={{ fontSize: 13, color: C.ink2, lineHeight: 1.7, margin: 0 }}>{t("ratP1")}</p>
                <div style={{ margin: "14px 0", background: C.paper, borderLeft: `2px solid ${C.accent}`, padding: "12px 14px" }}>
                  <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>
                    {t("ratPlainLbl")}
                  </div>
                  <div style={{ fontSize: 13.5, color: C.ink, lineHeight: 1.6, fontWeight: 500 }}>{t("ratPlain")}</div>
                  <div style={{ fontFamily: MONO, fontSize: 11, color: C.muted, marginTop: 9 }}>
                    m = (1−d) − (Hₓcₓ + F) / [(H×U + Hₓ) × R]
                  </div>
                </div>
                {["ratP2", "ratP3", "ratP4"].map((kk) => (
                  <p key={kk} style={{ fontSize: 13, color: C.ink2, lineHeight: 1.7, margin: "0 0 10px" }}>{t(kk)}</p>
                ))}
                <p style={{ fontSize: 13, color: C.ink2, lineHeight: 1.7, margin: "0", paddingTop: 10, borderTop: `1px solid ${C.rule}` }}>
                  {t("siPlain")}
                </p>
              </div>
            </Card>

            <Card style={{ marginTop: 14 }}>
              <Eyebrow right={<span style={{ fontFamily: MONO, fontSize: 10.5, color: C.faint }}>m = (1−d) − (Hₓcₓ + F) / [(H×U + Hₓ) × R]</span>}>
                {t("foundTitle")}
              </Eyebrow>
              <p style={{ padding: "14px 16px 4px", fontSize: 12.5, color: C.muted, lineHeight: 1.65, margin: 0 }}>{t("foundLead")}</p>
              <div style={{ padding: "6px 16px 16px" }}>
                {[["f1t", "f1b"], ["f2t", "f2b"], ["f3t", "f3b"], ["f4t", "f4b"], ["f5t", "f5b"], ["f6t", "f6b"]].map(([ht, hb], i) => (
                  <div key={ht} style={{ paddingTop: 16, borderTop: i ? `1px solid ${C.rule}` : "none", marginTop: i ? 4 : 0 }}>
                    <div className="em-f em-ib em-g2" style={{ marginBottom: 6 }}>
                      <span style={{ fontFamily: MONO, fontSize: 11, color: C.accent, fontWeight: 600 }}>{i + 1}</span>
                      <h3 style={{ fontSize: 13.5, fontWeight: 600, margin: 0, letterSpacing: "-0.01em" }}>{t(ht)}</h3>
                    </div>
                    <p style={{ fontSize: 13, color: C.ink2, lineHeight: 1.7, margin: 0 }}>{t(hb)}</p>
                    {ht === "f6t" && (
                      <p style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, margin: "9px 0 0" }}>{t("benchNote")}</p>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <Card style={{ marginTop: 14 }}>
              <Eyebrow>{t("aboutNot")}</Eyebrow>
              <p style={{ padding: "14px 16px", fontSize: 13, color: C.ink2, lineHeight: 1.7, margin: 0 }}>{t("aboutNotBody")}</p>
            </Card>
            <Card style={{ marginTop: 14 }}>
              <Eyebrow>{t("aboutUse")}</Eyebrow>
              <ol style={{ padding: "14px 16px 14px 34px", margin: 0, fontSize: 13, color: C.ink2, lineHeight: 1.65 }}>
                {["aboutUse1", "aboutUse2", "aboutUse3", "aboutUse4", "aboutUse5", "aboutUse6"].map((kk) => (
                  <li key={kk} style={{ marginBottom: 9 }}>{t(kk)}</li>
                ))}
              </ol>
            </Card>
            <Card style={{ marginTop: 14 }}>
              <Eyebrow>{t("aboutLimits")}</Eyebrow>
              <ul style={{ padding: "14px 16px 14px 30px", margin: 0, fontSize: 12.5, color: C.muted, lineHeight: 1.6 }}>
                {["aboutL1", "aboutL2", "aboutL3", "aboutL4", "aboutL5", "aboutL6"].map((kk) => (
                  <li key={kk} style={{ marginBottom: 8 }}>{t(kk)}</li>
                ))}
              </ul>
            </Card>
          </div>
        )}

        {tab === "simulator" && (
          <>
            {/* ══ LEVEL 1 ══ */}
            <Level tag={t("lvl1")} question={t("qRequire")} />

            <div className="em-l1">
              <Card className="em-cell">
                <Eyebrow right={<span style={{ fontSize: 10.5, color: C.faint }}>{t("rrTargetLayer")}</span>}>{t("rrTitle")}</Eyebrow>
                <div style={{ padding: "14px 16px" }}>
                  {!targetFeasible ? (
                    <div>
                      <div style={{ fontFamily: MONO, fontSize: 17, fontWeight: 600, color: C.danger }}>{t("infeasibleTarget")}</div>
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 8, lineHeight: 1.55 }}>{t("infeasibleNote")}</div>
                    </div>
                  ) : (
                    <>
                      <div className="em-f em-ib em-w" style={{ gap: "2px 12px" }}>
                        <span style={{ fontFamily: MONO, fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.05 }}>
                          {moneyM(requiredGross)}
                        </span>
                        <span style={{ fontSize: 12, color: C.muted }}>{t("rrGrossLbl")}</span>
                      </div>
                      <div className="em-f em-ib em-w" style={{ gap: "2px 12px", marginTop: 4 }}>
                        <span style={{ fontFamily: MONO, fontSize: 17, fontWeight: 500, color: C.ink2 }}>
                          {moneyM(requiredNetRevenue)}
                        </span>
                        <span style={{ fontSize: 11.5, color: C.faint }}>{t("rrNetLbl")}</span>
                      </div>
                      <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, margin: "10px 0 14px" }}>{t("rrPlain")}</div>

                      <Row label={t("rrCurGross")} value={moneyM(currentGross)} />
                      <Row label={t("rrCurNet")} value={moneyM(currentNetRevenue)} />
                      <Row label={t("rrGapGross")} value={moneyS(grossGap)} tone={grossGap >= 0 ? "ok" : "bad"} />
                      <Row label={t("rrGapNet")} value={moneyS(revenueGap)} tone={revenueGap >= 0 ? "ok" : "bad"} strong />
                      <div style={{ marginTop: 9 }}>
                        <span style={{ fontSize: 10.5, padding: "2px 8px", borderRadius: 2,
                          background: revenueGap >= 0 ? "#E1F5EE" : "#FAECE7", color: revenueGap >= 0 ? C.ok : C.danger }}>
                          {Math.abs(revenueGap) < 1 ? t("rrAt") : revenueGap > 0 ? t("rrAbove") : t("rrBelow")}
                        </span>
                      </div>

                      <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px dashed ${C.rule2}` }}>
                        <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 7 }}>
                          {t("rrResilLayer")}
                        </div>
                        {resilBinds ? (
                          <>
                            <Row label={t("rrGrossLbl")} value={moneyM(reqResilGross)} />
                            <Row label={t("rrNetLbl")} value={moneyM(reqResil)} />
                            <div style={{ fontFamily: MONO, fontSize: 11, color: C.warn, marginTop: 7 }}>
                              {t("reqExtra")}: {moneyM(extra)} · +{pctS(extra / requiredNetRevenue)}
                            </div>
                          </>
                        ) : (
                          <div style={{ fontSize: 11.5, color: C.ok, lineHeight: 1.55 }}>{t("rrResilNoBind")}</div>
                        )}
                      </div>

                      <div style={{ fontSize: 12.5, color: C.ink2, lineHeight: 1.6, marginTop: 14,
                        borderLeft: `2px solid ${deliverable ? C.ok : C.danger}`, paddingLeft: 12 }}>
                        {deliverable ? t("rrFeasOk") : t("rrFeasNo")}
                      </div>
                    </>
                  )}
                </div>
              </Card>

              <Card className="em-cell">
                <Eyebrow right={<Info onClick={() => setDetail("structureIntensity")} title={t("seeDef")} />}>{t("siTitle")}</Eyebrow>
                <div style={{ padding: "14px 16px" }}>
                  <SIBlock e={e} p={p} t={t} pctS={pctS} ppS={ppS} />
                  <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, marginTop: 14 }}>{t("siHelp")}</div>
                </div>
              </Card>

              <Card className="em-cell">
                <Eyebrow>{t("paths")}</Eyebrow>
                <div style={{ padding: "12px 16px 14px" }}>
                  <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.5, marginBottom: 12 }}>{t("pathsNote")}</div>

                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>
                      {t("rrAtRate")}
                    </div>
                    <Row label={t("rrReqHours")} value={requiredBillable == null ? "—" : nf(requiredBillable) + " h"} />
                    <Row label={t("pathU")} value={pctS(requiredU)} strong
                      tone={requiredU != null && requiredU > p.uMax ? "bad" : undefined} />
                    <Row label={T(V("maximumSustainableUtilization").name, lang)} value={pctS(p.uMax, 0)} />
                    {requiredU != null && requiredU > p.uMax && (
                      <div style={{ fontSize: 11, color: C.danger, marginTop: 5, lineHeight: 1.5 }}>{t("pathUFail")}</div>
                    )}
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>
                      {t("rrAtUtil")}
                    </div>
                    <Row label={t("pathR")} value={requiredR == null ? "—" : money(requiredR) + "/h"} strong
                      tone={requiredR != null && requiredR > p.mixCeiling ? "bad" : undefined} />
                    <Row label={T(V("seniorityMixRateCeiling").name, lang)} value={money(p.mixCeiling) + "/h"} />
                    {requiredR != null && requiredR > p.mixCeiling && (
                      <div style={{ fontSize: 11, color: C.danger, marginTop: 5, lineHeight: 1.5 }}>{t("pathRFail")}</div>
                    )}
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>
                      {t("rrMarket")}
                    </div>
                    <Row label={t("requiredNR")} value={requiredNetRevenue == null ? "—" : moneyM(requiredNetRevenue)} />
                    <Row label={t("rrDemandNet")} value={moneyM(e.coverageNet)} strong
                      tone={requiredNetRevenue != null && requiredNetRevenue > e.coverageNet ? "bad" : "ok"} />
                    <div style={{ fontSize: 11, marginTop: 5, lineHeight: 1.5,
                      color: requiredNetRevenue != null && requiredNetRevenue > e.coverageNet ? C.danger : C.muted }}>
                      {requiredNetRevenue != null && requiredNetRevenue > e.coverageNet ? t("rrDemandNo") : t("rrDemandOk")}
                    </div>
                  </div>

                  <div style={{ paddingTop: 12, borderTop: `1px dashed ${C.rule2}` }}>
                    <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 6 }}>
                      {t("pathF")}
                    </div>
                    <Row label={t("pathF")} value={supportedFixedCost == null ? "—" : moneyM(supportedFixedCost)} strong />
                    {costGap != null && (
                      <div style={{ fontSize: 11, color: costGap > 0 ? C.warn : C.muted, marginTop: 5, lineHeight: 1.5 }}>
                        {(costGap > 0 ? t("pathFCut") : t("pathFHead")).replace("{x}", moneyM(Math.abs(costGap)))}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>

            {/* cascade */}
            <Card style={{ marginTop: 16 }}>
              <Eyebrow right={<span style={{ fontSize: 10.5, color: C.faint }}>{t("cascadeSub")}</span>}>{t("cascadeTitle")}</Eyebrow>
              <div className="em-cascade">
                <div className="em-cell" style={{ padding: "10px 16px 14px" }}>
                <div className="em-f em-ib em-jb em-g3" style={{ paddingBottom: 6 }}>
                  <span />
                  <span className="em-f em-ib em-g4" style={{ fontFamily: MONO, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.08em", color: C.faint }}>
                    <span style={{ width: 92, textAlign: "right", display: "inline-block" }}>{t("perHour")}</span>
                    <span style={{ width: 62, textAlign: "right", display: "inline-block" }}>{t("ofNR")}</span>
                  </span>
                </div>
                <CascadeRow mono={MONO} label={t("cRate")} perHour={money(p.R, 2)} pct={pctS(1, 1)} />
                <CascadeRow mono={MONO} label={t("cDirect")} kind="neg"
                  perHour={"−" + money(bh > 0 ? e.otherDirect / bh : 0, 2)} pct={"−" + pctS(e.netRev > 0 ? e.otherDirect / e.netRev : 0)} />
                {e.externalBillable > 0 && (
                  <CascadeRow mono={MONO} label={t("cExternal")} kind="neg"
                    perHour={"−" + money(bh > 0 ? e.externalCost / bh : 0, 2)} pct={"−" + pctS(e.netRev > 0 ? e.externalCost / e.netRev : 0)} />
                )}
                <CascadeRow mono={MONO} label={t("cContrib")} kind="total"
                  perHour={money(e.contribHour, 2)} pct={pctS(e.netRev > 0 ? e.contribution / e.netRev : 0)} />
                <CascadeRow mono={MONO} label={t("cPayroll")} kind="neg"
                  perHour={"−" + money(bh > 0 ? p.pFim / bh : 0, 2)} pct={"−" + pctS(e.netRev > 0 ? p.pFim / e.netRev : 0)} />
                <CascadeRow mono={MONO} label={t("cGross")} kind="total"
                  perHour={money(bh > 0 ? (e.contribution - p.pFim) / bh : 0, 2)} pct={pctS(e.grossProjectMargin)} />
                <CascadeRow mono={MONO} label={t("cStructure")} kind="neg"
                  perHour={"−" + money(e.structurePerBillableHour, 2)} pct={"−" + pctS(e.netRev > 0 ? e.structureTotal / e.netRev : 0)} />
                <CascadeRow mono={MONO} label={t("cNet")} kind="total"
                  perHour={money(bh > 0 ? e.ebitda / bh : 0, 2)} pct={pctS(e.margin)} />
                </div>
                <div className="em-cell em-cascade-r">
                <div className="em-f em-w em-ib" style={{ gap: "4px 20px", padding: "0 0 12px", marginBottom: 6, borderBottom: `1px dashed ${C.rule2}` }}>
                  <span style={{ fontFamily: MONO, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.faint }}>{t("taxStrip")}</span>
                  <span style={{ fontFamily: MONO, fontSize: 11.5, color: C.muted }}>{t("billedRate")} {money(e.grossRatePerHour, 2)}/h</span>
                  <span style={{ fontFamily: MONO, fontSize: 11.5, color: C.muted }}>{t("grossRev")} {moneyM(e.grossRevenue)}</span>
                  <span style={{ fontFamily: MONO, fontSize: 11.5, color: C.faint }}>t = {pctS(p.t, 2)}</span>
                </div>
                {e.structureIntensity != null && (
                  <div style={{ marginTop: 14, background: C.paper, border: `1px solid ${C.rule}`, padding: "12px 14px" }}>
                    <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 8 }}>
                      {t("siReading")}
                    </div>
                    {[[t("siRevLine"), pctS(1, 1), null],
                      ["− " + t("siDirLine"), pctS(p.d), "neg"],
                      ["− " + t("siStrLine"), pctS(e.structureIntensity), "neg"],
                      ["= " + t("siEbLine"), pctS(e.margin), "total"]].map(([l, v, kind]) => (
                      <div key={l} className="em-f em-ib em-jb em-g3"
                        style={{ padding: kind === "total" ? "7px 0 0" : "3px 0",
                          borderTop: kind === "total" ? `1px solid ${C.rule2}` : "none" }}>
                        <span style={{ fontSize: 12.5, color: kind === "neg" ? C.danger : kind === "total" ? C.ink : C.ink2,
                          fontWeight: kind === "total" ? 600 : 400 }}>{l}</span>
                        <span style={{ fontFamily: MONO, fontSize: 12.5, fontWeight: kind === "total" ? 600 : 400,
                          color: kind === "neg" ? C.danger : C.ink }}>{v}</span>
                      </div>
                    ))}
                    <div style={{ fontSize: 11, color: e.structureIntensityGap > 0 ? C.warn : C.faint, lineHeight: 1.55, marginTop: 10 }}>
                      {t("siMaxCtx").replace("{x}", pctS(p.m, 0)).replace("{y}", pctS(e.maxStructureIntensity))}
                    </div>
                  </div>
                )}
                <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, marginTop: 12 }}>{t("cNetNote")}</div>
                <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, marginTop: 6 }}>
                  {t("cIdleNote").replace("{x}", money(e.internalCostPerBillableHour, 2)).replace("{y}", money(e.H > 0 ? p.pFim / e.H : 0, 2))}
                </div>
                <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, marginTop: 6 }}>{t("taxNote")}</div>
                </div>
              </div>
            </Card>

            {/* ══ LEVEL 2 ══ */}
            <Level tag={t("lvl2")} question={t("qLimit")}>
              <span style={{ fontSize: 11, color: e.feasible ? C.ok : C.danger }}>{e.feasible ? t("inside") : t("outsideShort")}</span>
            </Level>

            <Card>
              <div className="em-cons">
              {e.cs.map((c) => (
                <div key={c.id} className="em-cons-cell">
                  <div className="em-f em-is em-g3" style={{ padding: "10px 14px" }}>
                    <span style={{ width: 3, height: 34, background: c.color, flexShrink: 0, marginTop: 2 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="em-f em-ib em-w" style={{ gap: 6, fontSize: 12.5 }}>
                        {T(c.name, lang)}
                        <span style={{ fontSize: 10, color: C.faint }}>{T(c.owner, lang)}</span>
                        <span style={{ fontFamily: MONO, fontSize: 10, color: C.faint }}>{readings[c.id]}</span>
                        {c.id === e.binding.id && (
                          <span style={{ fontSize: 9.5, padding: "1px 6px", borderRadius: 2, background: C.accentSoft, color: C.accent }}>{t("bindingTag")}</span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: c.slack >= 0 ? C.muted : C.danger, marginTop: 4, lineHeight: 1.5 }}>
                        {T(c.slack >= 0 ? c.ok : c.bad, lang)}
                      </div>
                      {c.id === "econ" && e.structureIntensity != null && (
                        <div style={{ marginTop: 7, paddingTop: 7, borderTop: `1px dashed ${C.rule}`, maxWidth: 320 }}>
                          <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 4 }}>
                            {t("siTitle")}
                          </div>
                          <SIBlock e={e} p={p} t={t} pctS={pctS} ppS={ppS} compact />
                        </div>
                      )}
                      <div className="em-f em-w em-ic" style={{ gap: 5, marginTop: 6 }}>
                        {c.vars.map((vid) => (
                          <button key={vid} onClick={() => setDetail(vid)}
                            style={{ fontFamily: MONO, fontSize: 9.5, padding: "1px 5px", borderRadius: 2, border: `1px solid ${C.rule2}`, background: C.surface, color: C.ink2, cursor: "pointer" }}>
                            {V(vid).symbol}
                          </button>
                        ))}
                        {(c.diag || []).length > 0 && (
                          <>
                            <span style={{ fontSize: 9, color: C.faint, marginLeft: 3 }}>{t("relatedDiag")}</span>
                            {c.diag.map((vid) => (
                              <button key={vid} onClick={() => setDetail(vid)}
                                style={{ fontFamily: MONO, fontSize: 9.5, padding: "1px 5px", borderRadius: 2, border: `1px dashed ${C.rule}`, background: "transparent", color: C.faint, cursor: "pointer" }}>
                                {V(vid).symbol}
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    </div>
                    <div style={{ width: 58, flexShrink: 0, paddingTop: 2 }}>
                      <div style={{ height: 4, background: C.paper, position: "relative", overflow: "hidden" }}>
                        <div style={{ position: "absolute", left: 0, top: 0, height: 4, width: `${Math.min(100, Math.abs(c.slack) * 33)}%`, background: c.slack >= 0 ? C.ok : C.danger }} />
                      </div>
                      <div style={{ fontFamily: MONO, fontSize: 10.5, marginTop: 3, textAlign: "right", color: c.slack >= 0 ? C.ok : C.danger }}>
                        {c.slack >= 0 ? "+" : "−"}{nf(Math.abs(c.slack), 2)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              </div>
              <div style={{ padding: "11px 14px 4px", fontSize: 11, color: C.faint, lineHeight: 1.55 }}>{t("relatedNote")}</div>
              <div style={{ padding: "0 14px 11px", fontSize: 11, color: C.faint, lineHeight: 1.55 }}>{t("scalesNote")}</div>
            </Card>

            {detail && (
              <div style={{ marginTop: 14 }}>
                <VariableDetail v={V(detail)} lang={lang} sym={sym} onClose={() => setDetail(null)} onOpen={openInDictionary} />
              </div>
            )}

            {/* region + robust + price */}
            <div className="em-region" style={{ marginTop: 16 }}>
              <Card className="em-cell">
                <Eyebrow right={<div className="em-f em-g1 noprint"><Btn active={showWithout} onClick={() => setShowWithout(true)}>{t("withWithout")}</Btn><Btn active={!showWithout} onClick={() => setShowWithout(false)}>{t("withOnly")}</Btn></div>}>
                  {t("regionTitle")}
                </Eyebrow>
                <div style={{ padding: "10px 14px 0", fontSize: 11.5, color: C.muted, lineHeight: 1.5 }}>{t("regionSub")}</div>
                <div className="em-chart" style={{ padding: "6px 8px 0" }}>
                  <Region p={pDef} current={{ U: p.U, R: p.R }} best={best} showWithout={showWithout} lang={lang}
                    fmtRateAxis={(r) => sym + nf(conv(r))} />
                </div>
                <div className="em-f em-w" style={{ padding: "4px 14px 12px", gap: "6px 14px", fontSize: 10.5, color: C.muted }}>
                  {CONSTRAINTS.filter((c) => c.id !== "deliv").map((c) => (
                    <span key={c.id} className="em-f em-ic em-g1"><span style={{ width: 12, height: 2, background: c.color, display: "inline-block" }} />{T(c.name, lang)}</span>
                  ))}
                  <span className="em-f em-ic em-g1">
                    <span style={{ width: 12, height: 2, background: "#4A7C7E", display: "inline-block" }} />{t("contribFloorLegend")}
                  </span>
                  <span className="em-f em-ic em-g1"><span style={{ width: 9, height: 9, background: C.ink, borderRadius: 5, display: "inline-block" }} />{t("current")}</span>
                  <span className="em-f em-ic em-g1"><span style={{ width: 9, height: 9, background: C.ok, borderRadius: 5, display: "inline-block" }} />{t("robustTitle").toLowerCase()}</span>
                </div>
                <div style={{ borderTop: `1px solid ${C.rule}`, padding: "12px 14px" }}>
                  <div style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginBottom: 5 }}>{t("pvfTitle")}</div>
                  <div style={{ fontSize: 12, color: C.ink2, lineHeight: 1.6 }}>{t("pvfBody")}</div>
                </div>
              </Card>

              <div className="em-cell em-f em-fc em-g4">
                {best && (() => {
                  const eb = evaluate(best.U, best.R, pDef);
                  return (
                    <Card>
                      <Eyebrow>{t("robustTitle")}</Eyebrow>
                      <div style={{ padding: "14px" }}>
                        <div className="em-f em-g6 em-w">
                          {[[t("utilization"), pctS(best.U), ppS(best.U - p.U)],
                            [t("rate"), money(best.R), (best.R >= p.R ? "+" : "−") + money(Math.abs(best.R - p.R))]].map(([l, v, sub]) => (
                            <div key={l}>
                              <div style={{ fontSize: 10.5, color: C.faint, marginBottom: 4 }}>{l}</div>
                              <div style={{ fontFamily: MONO, fontSize: 17, fontWeight: 600 }}>{v}</div>
                              <div style={{ fontFamily: MONO, fontSize: 11, color: C.muted, marginTop: 3 }}>{sub}</div>
                            </div>
                          ))}
                        </div>
                        <div style={{ marginTop: 14, borderTop: `1px solid ${C.rule}`, paddingTop: 12 }}>
                          <Row label={t("marginEbitdaThere")} value={pctS(eb.margin)} strong tone={eb.margin >= p.m ? "ok" : "bad"} />
                          <Row label={t("grossThere")} value={pctS(eb.grossProjectMargin)} />
                          <Row label={t("minSlack")} value={nf(best.min, 2)} />
                        </div>
                        <div style={{ fontFamily: MONO, fontSize: 11, color: C.muted, marginTop: 8 }}>
                          {t("vsTargetThere").replace("{x}", pctS(p.m, 0))} · {ppS(eb.margin - p.m)}
                        </div>
                        <button onClick={() => setP((s) => ({ ...s, U: best.U, R: best.R }))} className="noprint"
                          style={{ marginTop: 12, fontSize: 11.5, padding: "5px 12px", borderRadius: 2, border: `1px solid ${C.accent}`, background: C.accentSoft, color: C.accent, cursor: "pointer" }}>
                          {t("moveThere")}
                        </button>
                        <div style={{ fontSize: 11, color: C.faint, marginTop: 10, lineHeight: 1.55 }}>{t("robustDisclaim")}</div>
                      </div>
                    </Card>
                  );
                })()}

                <Card>
                  <Eyebrow>{t("priceRobust")}</Eyebrow>
                  <div style={{ padding: "6px 16px 12px" }}>
                    <Row label={t("reqTargetEco")} value={requiredNetRevenue == null ? "—" : moneyM(requiredNetRevenue)} />
                    <Row label={t("reqResil")} value={reqResil == null ? "—" : moneyM(reqResil)} />
                    <Row label={t("reqExtra")}
                      value={extra == null ? "—" : extra > 0 ? `${moneyM(extra)}  ·  +${pctS(extra / requiredNetRevenue)}` : t("noBind")}
                      tone={extra != null && extra > 0 ? "bad" : "ok"} strong />
                    <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, marginTop: 11 }}>{t("priceNote")}</div>
                  </div>
                </Card>
              </div>
            </div>

            {/* ══ LEVEL 3 ══ */}
            <Level tag={t("lvl3")} question={t("qExplore")} />

            <div className="em-levers">
              <Card className="em-cell">
                <Eyebrow>{t("levers")}</Eyebrow>
                <div style={{ padding: "14px 16px 4px" }}>
                  <Slider lang={lang} varId="fixedOperatingCost" value={e.F} min={3000000} max={16000000} step={100000} onChange={setF} display={moneyM} onInfo={setDetail} />
                  <Slider lang={lang} varId="managedDeliveryCapacityHours" value={e.H} min={6000} max={150000} step={600} onChange={setH} display={(v) => nf(v)} suffix="h" onInfo={setDetail} />
                  <div style={{ fontFamily: MONO, fontSize: 10.5, color: C.muted, margin: "-9px 0 14px" }}>
                    {t("hDerived").replace("{fte}", nf(p.fte, 1)).replace("{h}", nf(p.hoursPerFte)).replace("{a}", pctS(p.deliveryAllocation, 0))}
                  </div>
                  <Slider lang={lang} varId="internalBillableUtilization" value={p.U} min={0.4} max={0.95} step={0.005} onChange={set("U")} display={pctS} onInfo={setDetail} />
                  <Slider lang={lang} varId="netRevenuePerBillableHour" value={p.R} min={150} max={520} step={5} onChange={set("R")} display={(v) => money(v)} suffix="/h" onInfo={setDetail} />
                  <Slider lang={lang} varId="directProjectCostRatio" value={p.d} min={0} max={0.4} step={0.005} onChange={set("d")} display={pctS} onInfo={setDetail} />
                </div>

                <div style={{ borderTop: `1px solid ${C.rule}`, padding: "13px 16px 4px" }}>
                  <div style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.12em", textTransform: "uppercase", color: C.muted, marginBottom: 9 }}>{t("extTitle")}</div>
                  <Slider compact lang={lang} varId="externalDeliveryFte" value={p.extFte} min={0} max={30} step={0.5} onChange={set("extFte")} display={(v) => nf(v, 1)} suffix="FTF" onInfo={setDetail} />
                  <Slider compact lang={lang} varId="externalHoursPerFte" value={p.extHoursPerFte} min={800} max={2000} step={50} onChange={set("extHoursPerFte")} display={(v) => nf(v)} suffix="h" onInfo={setDetail} />
                  <Slider compact lang={lang} varId="externalDeliveryCostPerHour" value={p.extCostPerHour} min={50} max={400} step={5} onChange={set("extCostPerHour")} display={(v) => money(v)} suffix="/h" onInfo={setDetail} />
                  {p.extFte > 0 ? (
                    <>
                      <div style={{ fontFamily: MONO, fontSize: 10.5, color: C.muted, padding: "2px 0 6px" }}>
                        {t("extDerived").replace("{n}", nf(p.extFte, 1)).replace("{h}", nf(p.extHoursPerFte)).replace("{tot}", nf(extHours))}
                      </div>
                      <div className="em-f em-w" style={{ gap: "4px 18px", fontFamily: MONO, fontSize: 11, color: C.muted, paddingBottom: 8 }}>
                        <span>{t("extBillable")}: {nf(bh)} h</span>
                        <span>{t("extShare")}: {pctS(e.externalShare, 0)}</span>
                        <span style={{ color: extMargin >= 0 ? C.muted : C.danger }}>{t("extMarginPerHour")}: {money(extMargin, 2)}</span>
                      </div>
                      <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.5, paddingBottom: 8 }}>
                        {t("extDilution").replace("{x}", money(p.R * (1 - p.d), 2))}
                      </div>
                      <div style={{ fontSize: 11, color: C.warn, lineHeight: 1.5, paddingBottom: 8 }}>{t("extWarnD")}</div>
                      {p.U < p.uMax - 0.005 && (
                        <div style={{ fontSize: 11, color: C.warn, lineHeight: 1.5, paddingBottom: 8 }}>{t("extWarnIdle")}</div>
                      )}
                      {extMargin < 0 && (
                        <div style={{ fontSize: 11, color: C.danger, lineHeight: 1.5, paddingBottom: 8 }}>{t("extNegative")}</div>
                      )}
                    </>
                  ) : (
                    <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.5, padding: "2px 0 10px" }}>{t("extSub")}</div>
                  )}
                </div>

                <Acc label={t("capDetails")} right={`H = ${nf(e.H)} h`} open={showCapacity} onToggle={() => setShowCapacity(!showCapacity)}>
                  <Slider compact lang={lang} varId="deliveryFte" value={p.fte} min={5} max={120} step={0.5} onChange={set("fte")} display={(v) => nf(v, 1)} onInfo={setDetail} />
                  <Slider compact lang={lang} varId="availableHoursPerFte" value={p.hoursPerFte} min={800} max={1700} step={20} onChange={set("hoursPerFte")} display={(v) => nf(v)} suffix="h" onInfo={setDetail} />
                  <Slider compact lang={lang} varId="clientDeliveryAllocation" value={p.deliveryAllocation} min={0.2} max={1} step={0.01} onChange={set("deliveryAllocation")} display={(v) => pctS(v, 0)} onInfo={setDetail} />
                  <div style={{ fontFamily: MONO, fontSize: 11, color: C.muted, padding: "2px 0 12px" }}>
                    H = {nf(p.fte, 1)} × {nf(p.hoursPerFte)} × {pctS(p.deliveryAllocation, 0)} = {nf(e.H)} h
                  </div>
                </Acc>

                <Acc label={t("structDetails")} right={moneyM(e.F)} open={showStructure} onToggle={() => setShowStructure(!showStructure)}>
                  <Slider compact lang={lang} varId="deliveryPayroll" value={p.pFim} min={0} max={16000000} step={100000} onChange={set("pFim")} display={moneyM} onInfo={setDetail} />
                  <Slider compact lang={lang} varId="structureCost" value={p.pMeio} min={0} max={8000000} step={50000} onChange={set("pMeio")} display={moneyM} onInfo={setDetail} />
                  <Slider compact lang={lang} varId="nonPeopleOverhead" value={p.overhead} min={0} max={6000000} step={50000} onChange={set("overhead")} display={moneyM} onInfo={setDetail} />
                  <Slider compact lang={lang} varId="globalSharedAllocation" value={p.shared} min={0} max={4000000} step={50000} onChange={set("shared")} display={moneyM} onInfo={setDetail} />
                  <div style={{ fontFamily: MONO, fontSize: 11, color: C.muted, padding: "2px 0 12px" }}>
                    F = {moneyM(p.pFim)} + {moneyM(p.pMeio)} + {moneyM(p.overhead)} + {moneyM(p.shared)} = {moneyM(e.F)}
                  </div>
                </Acc>
              </Card>

              <div className="em-cell em-f em-fc em-g4">
                <Card>
                  <Eyebrow>{t("guardrails")}</Eyebrow>
                  <div style={{ padding: "14px 16px 4px" }}>
                    <Slider compact lang={lang} varId="ebitdaTargetMargin" value={p.m} min={0} max={0.4} step={0.005} onChange={set("m")} display={pctS} onInfo={setDetail} />
                    <Slider compact lang={lang} varId="maximumSustainableUtilization" value={p.uMax} min={0.6} max={0.95} step={0.01} onChange={set("uMax")} display={(v) => pctS(v, 0)} onInfo={setDetail} />
                  </div>
                  <Acc label={t("advBoundaries")} open={showBounds} onToggle={() => setShowBounds(!showBounds)}>
                    <Slider compact lang={lang} varId="revenueTaxRate" value={p.t} min={0} max={0.35} step={0.0005} onChange={set("t")} display={(v) => pctS(v, 2)} onInfo={setDetail} />
                    <div style={{ fontSize: 10.5, color: C.faint, lineHeight: 1.5, margin: "-4px 0 12px" }}>{t("taxProfitWarn")}</div>
                    <Slider compact lang={lang} varId="availableDemand" value={p.coverage} min={5000000} max={30000000} step={250000} onChange={set("coverage")} display={moneyM} onInfo={setDetail} />
                    <div className="em-f em-ic em-g2" style={{ margin: "-4px 0 12px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: 11, color: C.muted }}>{t("demandBasis")}</span>
                      <Btn active={!p.coverageIsGross} onClick={() => setP((st) => ({ ...st, coverageIsGross: false }))}>{t("basisNet")}</Btn>
                      <Btn active={p.coverageIsGross} onClick={() => setP((st) => ({ ...st, coverageIsGross: true }))}>{t("basisGross")}</Btn>
                      {p.coverageIsGross && (
                        <span style={{ fontFamily: MONO, fontSize: 10.5, color: C.warn }}>{t("demandConverted").replace("{x}", moneyM(e.coverageNet))}</span>
                      )}
                    </div>
                    <Slider compact lang={lang} varId="contributionPerHourFloor" value={p.contribFloor} min={50} max={400} step={5} onChange={set("contribFloor")} display={(v) => money(v)} onInfo={setDetail} />
                    <Slider compact lang={lang} varId="seniorityMixRateCeiling" value={p.mixCeiling} min={200} max={700} step={10} onChange={set("mixCeiling")} display={(v) => money(v)} onInfo={setDetail} />
                  </Acc>
                </Card>

                <Card>
                  <button onClick={() => setShowStress(!showStress)} className="em-f em-ic em-jb"
                    style={{ width: "100%", padding: "10px 14px", background: "none", border: "none", cursor: "pointer",
                      borderBottom: showStress ? `1px solid ${C.rule}` : "none" }}>
                    <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: C.muted }}>{t("stressTest")}</span>
                    <span style={{ fontFamily: MONO, fontSize: 11, color: C.faint }}>{showStress ? "−" : "+"}</span>
                  </button>
                  {showStress && (
                    <div style={{ padding: "14px 16px 4px" }}>
                      <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.55, marginBottom: 8 }}>{t("stressNote")}</div>
                      <div style={{ fontSize: 11, color: C.warn, lineHeight: 1.55, marginBottom: 13 }}>{t("extFlexNote")}</div>
                      <Slider compact lang={lang} varId="demandShock" value={p.shock} min={0} max={0.5} step={0.01} onChange={set("shock")} display={(v) => pctS(v, 0)} onInfo={setDetail} />
                      <Slider compact lang={lang} varId="fixedCostElasticity" value={p.elasticity} min={0} max={0.6} step={0.01} onChange={set("elasticity")} display={(v) => pctS(v, 0)} onInfo={setDetail} />
                      <Slider compact lang={lang} varId="savingsLatency" value={p.latency} min={0} max={9} step={1} onChange={set("latency")} display={(v) => nf(v)} suffix={t("months")} onInfo={setDetail} />
                      <Slider compact lang={lang} varId="downsideMarginFloor" value={p.downsideFloor} min={-0.1} max={0.15} step={0.005} onChange={set("downsideFloor")} display={pctS} onInfo={setDetail} />
                    </div>
                  )}
                </Card>
              </div>
            </div>

            <Level tag={t("lvl4")} question={t("qExplain")}>
              <button onClick={() => setTab("dictionary")} className="noprint"
                style={{ fontSize: 11.5, padding: "5px 12px", borderRadius: 2, border: `1px solid ${C.accent}`, background: C.accentSoft, color: C.accent, cursor: "pointer" }}>
                {t("goDict")}
              </button>
            </Level>
            <div style={{ fontSize: 11.5, color: C.muted, lineHeight: 1.6, maxWidth: 700 }}>
              {t("sourceNote")} {t("illustrative")}
            </div>
          </>
        )}

        {tab === "dictionary" && (
          <>
            <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.55, maxWidth: 660, margin: "14px 0" }}>{t("leadDict")}</div>

            <div className="em-f em-w em-ic em-g2 noprint" style={{ marginBottom: 8 }}>
              <input value={query} onChange={(ev) => setQuery(ev.target.value)} placeholder={t("search")}
                style={{ flex: 1, minWidth: 170, fontSize: 12.5, padding: "6px 10px", border: `1px solid ${C.rule2}`, borderRadius: 2, outline: "none", background: C.surface, fontFamily: SANS }} />
              <div className="em-f em-g1 em-w">
                <Btn active={group === "all"} onClick={() => setGroup("all")}>{t("all")}</Btn>
                {GROUPS.map((g) => (<Btn key={g.id} active={group === g.id} onClick={() => setGroup(g.id)}>{T(g.name, lang)}</Btn>))}
              </div>
              <Btn active={order === "latency"} onClick={() => setOrder(order === "group" ? "latency" : "group")}>
                {order === "group" ? t("sortLatency") : t("sortGroup")}
              </Btn>
            </div>
            <div className="em-f em-w em-ic em-g1 noprint" style={{ marginBottom: 14 }}>
              <span style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint, marginRight: 4 }}>{t("statusFilter")}</span>
              <Btn active={statusF === "all"} onClick={() => setStatusF("all")}>{t("all")}</Btn>
              {Object.keys(STATUS).map((k2) => (
                <Btn key={k2} active={statusF === k2} onClick={() => setStatusF(k2)}>
                  {T(STATUS[k2].l, lang)} <span style={{ opacity: 0.6 }}>{VARIABLES.filter((x) => x.modelStatus === k2).length}</span>
                </Btn>
              ))}
            </div>

            <Card>
              <div className="em-f em-ic" style={{ padding: "8px 14px", borderBottom: `1px solid ${C.rule}`, fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint }}>
                <span style={{ flex: 1 }}>{t("variable")}</span><span style={{ width: 82 }}>{t("latency")}</span>
              </div>
              {list.map((v) => (
                <div key={v.id} style={{ borderBottom: `1px solid ${C.rule}` }}>
                  <div onClick={() => setOpen(open === v.id ? null : v.id)} className="em-f em-is em-g3"
                    style={{ padding: "12px 14px", cursor: "pointer", background: open === v.id ? "#FAFBFB" : "transparent" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="em-f em-ib em-w" style={{ gap: 8 }}>
                        <span style={{ fontFamily: MONO, fontSize: 12, color: C.accent, fontWeight: 500 }}>{v.symbol}</span>
                        <span style={{ fontSize: 13.5, fontWeight: 500 }}>{T(v.name, lang)}</span>
                        <span style={{ fontSize: 9.5, padding: "1px 6px", borderRadius: 2, background: TYPES[v.type].bg, color: TYPES[v.type].c }}>{T(TYPES[v.type].l, lang)}</span>
                        <span style={{ fontSize: 9.5, padding: "1px 6px", borderRadius: 2, background: STATUS[v.modelStatus].bg, color: STATUS[v.modelStatus].c }}>{T(STATUS[v.modelStatus].l, lang)}</span>
                        <span style={{ fontFamily: MONO, fontSize: 10, color: C.faint }}>{v.money ? sym + " " + T(v.unit, lang) : T(v.unit, lang)}</span>
                      </div>
                      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4, lineHeight: 1.55 }}>{T(v.definition, lang)}</div>
                    </div>
                    <LatencyBar months={v.horizon.latency} lang={lang} />
                  </div>
                  {open === v.id && (
                    <div style={{ padding: "0 14px 14px", background: "#FAFBFB" }}>
                      <VariableDetail v={v} lang={lang} sym={sym} />
                      {v.field && (
                        <button onClick={() => { setTab("simulator"); setDetail(v.id); }} className="noprint"
                          style={{ marginTop: 10, fontSize: 11.5, padding: "5px 12px", borderRadius: 2, border: `1px solid ${C.accent}`, background: C.accentSoft, color: C.accent, cursor: "pointer" }}>
                          {t("adjustSim")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {list.length === 0 && (<div style={{ padding: "24px 14px", fontSize: 12.5, color: C.muted }}>{t("noMatch")}</div>)}
            </Card>

            <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.6, marginTop: 14, maxWidth: 720 }}>{t("sourceNote")}</div>
          </>
        )}

        <div style={{ fontSize: 11, color: C.faint, lineHeight: 1.6, marginTop: 20, maxWidth: 720 }}>
          {t("footer").replace("{v}", VARIABLES.length).replace("{c}", CONSTRAINTS.length)}
        </div>
      </div>
    </div>
  );
}
