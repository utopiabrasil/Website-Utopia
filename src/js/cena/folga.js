// Divide a montagem em partes curtas: toque e rolagem não esperam tudo de uma vez.
const ESPERA_MAXIMA_MS = 1000;

/** Devolve a vez ao navegador. */
export const respirar = () => new Promise((ok) => { setTimeout(ok); });

/** Deixa a tela pintar o que mudou e só então segue. */
export const depoisDePintar = () => new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok)); });

/**
 * Espera a placa de vídeo terminar o que já recebeu. Perguntar qualquer coisa a ela antes disso prende a página até a
 * resposta; aqui a página segue livre. Placa que não responde em um segundo não segura a montagem.
 */
export async function esperarPlaca(contexto) {
  const marca = contexto.fenceSync(contexto.SYNC_GPU_COMMANDS_COMPLETE, 0);
  contexto.flush();
  const limite = performance.now() + ESPERA_MAXIMA_MS;
  const terminou = () => contexto.isContextLost() || contexto.getSyncParameter(marca, contexto.SYNC_STATUS) === contexto.SIGNALED;
  do await respirar(); while (marca && !terminou() && performance.now() < limite);
  contexto.deleteSync(marca);
}
