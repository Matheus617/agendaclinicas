import type { Agendamento } from "./types";
import { normalizarHora } from "./horas";

export function parseCSV(texto: string): string[][] {
  const linhas: string[][] = [];
  let atual: string[] = [];
  let campo = "";
  let dentroDeAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentroDeAspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; }
        else { dentroDeAspas = false; }
      } else campo += c;
    } else {
      if (c === '"') dentroDeAspas = true;
      else if (c === ",") { atual.push(campo); campo = ""; }
      else if (c === "\n") { atual.push(campo); linhas.push(atual); atual = []; campo = ""; }
      else if (c === "\r") { /* ignora */ }
      else campo += c;
    }
  }
  if (campo.length > 0 || atual.length > 0) { atual.push(campo); linhas.push(atual); }
  return linhas;
}

function normalizar(s: string): string {
  return (s || "").toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

const TERMOS_CABECALHO = ["data","nome","telefone","fone","celular","whatsapp","idade","comparec","vira","responsavel","status","matric"];

function pontuarLinha(linha: string[]): number {
  return linha.reduce((soma, celula) => {
    const n = normalizar(celula);
    if (!n) return soma;
    return soma + (TERMOS_CABECALHO.some((t) => n.includes(t)) ? 1 : 0);
  }, 0);
}

export function detectarLinhaCabecalho(linhas: string[][]): number {
  const limite = Math.min(linhas.length, 10);
  let melhorIdx = -1;
  let melhorPontos = 1;
  for (let i = 0; i < limite; i++) {
    const pontos = pontuarLinha(linhas[i]);
    if (pontos > melhorPontos) { melhorPontos = pontos; melhorIdx = i; }
  }
  return melhorIdx;
}

function acharColuna(cabecalho: string[], termos: string[], evitar: string[] = []): number {
  for (let i = 0; i < cabecalho.length; i++) {
    const n = normalizar(cabecalho[i]);
    if (!n) continue;
    if (evitar.some((e) => n.includes(e))) continue;
    if (termos.some((t) => n.includes(t))) return i;
  }
  return -1;
}

type Mapa = { data: number; hora: number; dataContato: number; nome: number; telefone: number; idade: number; compareceu: number; status: number; };

function mapearColunas(cabecalho: string[]): Mapa {
  let data = acharColuna(cabecalho, ["data que vira", "que vira", "que vem", "data da aula", "data aula"]);
  if (data === -1) data = acharColuna(cabecalho, ["vira"]);
  if (data === -1) data = acharColuna(cabecalho, ["data"], ["contato", "cadastro", "nascimento"]);
  if (data === -1) data = acharColuna(cabecalho, ["data"]);
  let dataContato = acharColuna(cabecalho, ["data de contato", "data contato"]);
  if (dataContato === -1) dataContato = acharColuna(cabecalho, ["contato", "cadastro"]);
  return {
    data,
    hora: acharColuna(cabecalho, ["hora", "horario"]),
    dataContato,
    nome: acharColuna(cabecalho, ["nome", "aluno", "crianca", "responsavel"]),
    telefone: acharColuna(cabecalho, ["telefone", "fone", "celular", "whatsapp", "contato numero"]),
    idade: acharColuna(cabecalho, ["idade", "nasc"]),
    compareceu: acharColuna(cabecalho, ["comparec"]),
    status: acharColuna(cabecalho, ["ativo", "matric", "status", "convert", "situacao"]),
  };
}

export function parseDataBR(valor: string): string | null {
  if (!valor) return null;
  const s = valor.trim();
  const m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
  if (!m) return null;
  let dia = parseInt(m[1], 10);
  let mes = parseInt(m[2], 10);
  let ano = parseInt(m[3], 10);
  if (ano < 100) ano += 2000;
  if (mes < 1 || mes > 12) return null;
  if (dia < 1 || dia > 31) return null;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${ano}-${pad(mes)}-${pad(dia)}`;
}

export function extrairAgendamentos(csvTexto: string, unidade: string): Agendamento[] {
  const linhas = parseCSV(csvTexto);
  if (linhas.length === 0) return [];
  const idxCabecalho = detectarLinhaCabecalho(linhas);
  if (idxCabecalho === -1) return [];
  const cabecalho = linhas[idxCabecalho];
  const mapa = mapearColunas(cabecalho);
  const corpo = linhas.slice(idxCabecalho + 1);
  const agendamentos: Agendamento[] = [];
  corpo.forEach((linha, i) => {
    const pega = (idx: number) => (idx >= 0 && idx < linha.length ? (linha[idx] || "").trim() : "");
    const nome = pega(mapa.nome);
    const dataBruta = pega(mapa.data);
    const data = parseDataBR(dataBruta);
    const dataContatoBruta = pega(mapa.dataContato);
    const dataContato = parseDataBR(dataContatoBruta);
    if (!nome && !data && !dataBruta && !dataContato && !dataContatoBruta) return;
    agendamentos.push({
      id: `${unidade}::${idxCabecalho + 1 + i}`,
      unidade,
      nome: nome || "(sem nome)",
      telefone: pega(mapa.telefone),
      idade: pega(mapa.idade),
      data,
      hora: normalizarHora(pega(mapa.hora)),
      dataContato,
      compareceu: pega(mapa.compareceu),
      status: pega(mapa.status),
    });
  });
  return agendamentos;
}
