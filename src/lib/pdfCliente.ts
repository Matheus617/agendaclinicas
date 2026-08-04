import { jsPDF } from "jspdf";
import { ETAPA_ROTULO, PAGAMENTO_ROTULO } from "./types";
import type { AgendaDados } from "./types";

function br(iso?: string | null) {
  return iso ? iso.split("-").reverse().join("/") : "sem data";
}
function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function exportarProntuarioPdf(dados: AgendaDados, pacienteId: string) {
  const cliente = dados.pacientes.find((p) => p.id === pacienteId);
  if (!cliente) return;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const larg = doc.internal.pageSize.getWidth();
  const alt = doc.internal.pageSize.getHeight();
  const margem = 48;
  let y = margem;

  function quebra(precisa = 16) {
    if (y + precisa > alt - margem) {
      doc.addPage();
      y = margem;
    }
  }
  function titulo(t: string) {
    quebra(30);
    y += 8;
    doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(15, 138, 134);
    doc.text(t, margem, y);
    y += 6;
    doc.setDrawColor(15, 138, 134).line(margem, y, larg - margem, y);
    y += 14;
    doc.setTextColor(30, 30, 30);
  }
  function paragrafo(t: string, negrito = false, tam = 10) {
    doc.setFont("helvetica", negrito ? "bold" : "normal").setFontSize(tam);
    const linhas = doc.splitTextToSize(t, larg - margem * 2) as string[];
    for (const l of linhas) {
      quebra(14);
      doc.text(l, margem, y);
      y += 14;
    }
  }

  doc.setFont("helvetica", "bold").setFontSize(18).setTextColor(15, 138, 134);
  doc.text("Prontuário do cliente", margem, y);
  y += 22;
  doc.setTextColor(30, 30, 30);
  paragrafo(cliente.nome, true, 14);
  paragrafo(
    [
      cliente.telefone || "sem telefone",
      cliente.data_nascimento
        ? `Nascimento: ${cliente.data_nascimento.split("-").reverse().join("/")}`
        : cliente.idade
          ? `${cliente.idade} anos`
          : null,
      cliente.email || null,
    ]
      .filter(Boolean)
      .join(" · "),
  );
  paragrafo(
    `Plano: ${cliente.plano_pagamento || "não informado"}${
      cliente.valor_plano != null ? ` · ${moeda(cliente.valor_plano)}` : ""
    }${cliente.sessoes_contratadas ? ` · ${cliente.sessoes_contratadas} sessões contratadas` : ""}`,
  );
  paragrafo(`Emitido em ${new Date().toLocaleString("pt-BR")}`, false, 9);

  const perguntas = dados.perguntas.filter((p) => p.ativo);
  if (perguntas.length) {
    titulo("Anamnese");
    for (const p of perguntas) {
      const r = dados.respostas.find((x) => x.paciente_id === pacienteId && x.pergunta_id === p.id);
      paragrafo(p.texto, true);
      paragrafo(r?.resposta?.trim() || "—");
      y += 4;
    }
  }

  const visitas = dados.visitas
    .filter((v) => v.paciente_id === pacienteId)
    .sort((a, b) => `${a.data || ""}${a.hora_inicio || ""}`.localeCompare(`${b.data || ""}${b.hora_inicio || ""}`));

  titulo("Histórico de visitas");
  if (!visitas.length) paragrafo("Nenhuma visita registrada.");
  for (const v of visitas) {
    const esp = dados.especialistas.find((e) => e.id === v.especialista_id)?.nome || "sem especialista";
    const espec = dados.especialidades.find((e) => e.id === v.especialidade_id)?.nome || "sem especialidade";
    paragrafo(`${br(v.data)}${v.hora_inicio ? ` · ${v.hora_inicio}` : ""} · ${ETAPA_ROTULO[v.etapa]}`, true);
    paragrafo(
      `${espec} · ${esp} · ${v.valor != null ? moeda(v.valor) : "sem valor"} · ${
        PAGAMENTO_ROTULO[v.pagamento || "pendente"]
      }${v.observacoes ? ` · ${v.observacoes}` : ""}`,
    );
    y += 2;
  }

  const relatorios = dados.relatorios
    .filter((r) => r.paciente_id === pacienteId)
    .sort((a, b) => a.data.localeCompare(b.data));
  titulo("Relatórios de sessão");
  if (!relatorios.length) paragrafo("Nenhum relatório registrado.");
  for (const r of relatorios) {
    const esp = dados.especialistas.find((e) => e.id === r.especialista_id)?.nome || "profissional não informado";
    paragrafo(`${br(r.data)} · ${esp}`, true);
    paragrafo(r.texto);
    y += 4;
  }

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120);
    doc.text(`${cliente.nome} · página ${i} de ${total}`, margem, alt - 24);
  }

  doc.save(`prontuario-${cliente.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
}
