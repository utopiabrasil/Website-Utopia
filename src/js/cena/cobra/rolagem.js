// A rolagem vira movimento: a cabeça que persegue e a linha do tempo do fecho. Usado pela home e pelas páginas de serviço.
import { avancar, DURA, formaEm, rolagemDaCabeca } from './transicao.js';
import { mostrarBaloes } from '../entrada.js';

/** A cabeça persegue a rolagem com atraso curto: rolagem brusca não a faz pular. */
const ATRASO_S = 0.14;
/** Pixels antes do fim do rolo em que a cobra já começa a fechar. */
const FOLGA_DO_FIM = 6;

export function criarPerseguicao(pedirQuadro) {
  let macio = null;
  return ({ passou, pausado }, rolagem) => {
    if (macio === null || pausado) macio = rolagem;
    macio += (rolagem - macio) * (1 - Math.exp(-Math.min(50, passou) / 1000 / ATRASO_S));
    if (Math.abs(rolagem - macio) > 0.5) pedirQuadro();
    else macio = rolagem;
    return macio;
  };
}

/** A linha do tempo do fecho (cobra/transicao.js), ligada à rolagem. A entrada do logo saiu da abertura (U-012). */
export function criarTransicao() {
  let estado = { entrada: DURA, fecho: 0 };
  return {
    alvoDaCabeca: ({ roloFim }, { rolagem, pausado }) => (pausado ? rolagem : rolagemDaCabeca(estado, { rolagem, fim: roloFim.S1 })),
    avancar({ rota, macio, rolagem, altura, passou, pausado }) {
      const { heroi, roloFim } = rota;
      const antes = estado;
      const chegou = Math.min(macio, rolagem) >= roloFim.S1 - FOLGA_DO_FIM;
      const longe = (roloFim.S1 - rolagem) / altura;
      estado = avancar(antes, { dt: Math.min(50, passou) / 1000, rolagem, altura, chegou, longe, pausado });
      mostrarBaloes();
      return {
        forma: formaEm(estado, { rolagem, altura, heroi, roloFim }),
        fechando: !pausado && chegou && estado.fecho < 1,
        // Também no quadro em que acaba de reabrir: a cabeça ainda precisa sair do rolo.
        reabrindo: !pausado && !chegou && antes.fecho > 0,
      };
    },
  };
}
