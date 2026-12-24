// Lugar dos blocos da página. Mede ao montar e quando o tamanho muda; no quadro, só desconta a rolagem.
const ler = (el) => {
  const r = el.getBoundingClientRect();
  return { esquerda: r.left, topo: r.top, largura: r.width, altura: r.height };
};

export function criarMedidas(rolagemAtual = () => window.scrollY) {
  const guardadas = new Map();
  const guardar = (el) => {
    const caixa = ler(el);
    guardadas.set(el, { ...caixa, topo: caixa.topo + rolagemAtual() });
  };
  return {
    registrar: guardar,
    medir: () => [...guardadas.keys()].forEach(guardar),
    naTela(el, rolagem) {
      const caixa = guardadas.get(el);
      if (!caixa) throw new Error('medidas: elemento não registrado');
      return { ...caixa, topo: caixa.topo - rolagem };
    },
    /** Só para o que fica preso (sticky) durante a rolagem: até 6 por quadro (U-009). */
    aoVivo: ler,
  };
}
