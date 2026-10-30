import { describe, expect, it } from "vitest";
import { ARTIGOS, artigosPara, pesquisar } from "./manual";
import { etapasPara } from "./tour";

describe("manual", () => {
  it("encontra o cadastro de paciente", () => {
    expect(pesquisar("Como cadastrar um paciente?", artigosPara("unidade"))[0].id).toBe("clientes-cadastrar");
  });
  it("encontra cancelamento de agendamento", () => {
    expect(pesquisar("Como cancelar um agendamento?", artigosPara("unidade"))[0].id).toBe("agenda-editar-cancelar");
  });
  it("unidade não vê artigos de administração", () => {
    expect(artigosPara("unidade").some((a) => a.categoria === "Administração")).toBe(false);
    expect(artigosPara("master").some((a) => a.categoria === "Administração")).toBe(true);
  });
  it("unidade não recebe etapas exclusivas do administrador", () => {
    expect(etapasPara("unidade").some((e) => e.id === "painel-unidades")).toBe(false);
    expect(etapasPara("master").some((e) => e.id === "painel-unidades")).toBe(true);
  });
  it("toda etapa com 'Saiba mais' aponta para artigo existente", () => {
    for (const e of etapasPara("master")) if (e.artigo) expect(ARTIGOS.some((a) => a.id === e.artigo)).toBe(true);
  });
});

describe("trilhas do manual", () => {
  it("artigos de cliente e anamnese têm passo a passo guiado de várias etapas", async () => {
    const { trilhaDoArtigo } = await import("./manual");
    for (const id of ["clientes-cadastrar", "clientes-anamnese"]) {
      const a = ARTIGOS.find((x) => x.id === id)!;
      expect(etapasPara("unidade", trilhaDoArtigo(a)!).length).toBeGreaterThan(2);
    }
  });
});
