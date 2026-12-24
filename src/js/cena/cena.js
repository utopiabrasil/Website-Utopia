// A cena da home: o motor com a cobra da home.
import { criarModelo, PALCO } from './modelo.js';
import { ligarCena } from './motor.js';

export const iniciar = (opcoes) => ligarCena({ criarModelo, PALCO }, opcoes);
