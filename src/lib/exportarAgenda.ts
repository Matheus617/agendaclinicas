import * as XLSX from "xlsx";
import { ETAPA_ROTULO } from "./types";
import type { Especialidade, Especialista, Paciente, Visita } from "./types";

function fmtData(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export function exportarAgendaExcel(opts: {
  data: string;
  visitas: Visita[];
  pacientes: Paciente[];
  especialidades: Especialidade[];
  especialistas: Especialista[];
  unidade?: string;
}) {
  const { data, visitas, pacientes, especialidades, especialistas } = opts;
  const doDia = visitas
    .filter((v) => v.data === data && v.hora_inicio)
    .sort((a, b) => (a.hora_inicio || "").localeCompare(b.hora_inicio || ""));

  const linhas = doDia.map((v) => {
    const p = pacientes.find((x) => x.id === v.paciente_id);
    return {
      Horário: (v.hora_inicio || "").slice(0, 5),
      Término: (v.hora_fim || "").slice(0, 5),
      Cliente: p?.nome || "Sem cliente",
      Telefone: p?.telefone || "",
      Especialidade: especialidades.find((e) => e.id === v.especialidade_id)?.nome || "",
      Especialista: especialistas.find((e) => e.id === v.especialista_id)?.nome || "",
      Situação: ETAPA_ROTULO[v.etapa] || v.etapa,
      Confirmado: "",
      Observações: v.observacoes || "",
    };
  });

  const ws = XLSX.utils.json_to_sheet(
    linhas.length
      ? linhas
      : [
          {
            Horário: "",
            Término: "",
            Cliente: "Nenhuma visita agendada",
            Telefone: "",
            Especialidade: "",
            Especialista: "",
            Situação: "",
            Confirmado: "",
            Observações: "",
          },
        ],
  );
  ws["!cols"] = [
    { wch: 9 }, { wch: 9 }, { wch: 28 }, { wch: 18 }, { wch: 20 },
    { wch: 20 }, { wch: 16 }, { wch: 12 }, { wch: 32 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Agenda");
  XLSX.writeFile(wb, `agenda-${data}.xlsx`);
  return linhas.length;
}
