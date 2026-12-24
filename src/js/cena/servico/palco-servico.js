// A cena das páginas de serviço: o motor com a cobra e o objeto de cada tela. Arquivo à parte: a home não o baixa.
import { ligarCena } from '../motor.js';
import { PALCO } from '../palco.js';
import { criarModelo } from './modelo.js';

export const iniciar = (opcoes) => ligarCena({ criarModelo, PALCO }, opcoes);
