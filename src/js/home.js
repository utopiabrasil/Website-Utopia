import './site.js';
import { prepararCena } from './cena/carregar.js';
import { montarEmPartes } from './home/montagem.js';
import { ligarMovimento, soltarPalcos } from './home/movimento.js';

// Estado que a página escreve e a cena 3D lê. `aVista`: a abertura na tela; `fimAVista`: o logo do fim. `cena` diz se o 3D está ativo ou por que ficou a imagem parada.
window.utopia = { servico: 0, pausado: false, aVista: false, fimAVista: false, cena: null };

const montada = montarEmPartes();
prepararCena(window.utopia, { carregarCena: () => import('./cena/cena.js'), montada, aoParar: soltarPalcos });
ligarMovimento(window.utopia, { montada, vaiTentar3d: window.utopia.cena?.situacao !== 'parada' });
