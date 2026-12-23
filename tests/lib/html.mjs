const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', middot: '·' };

export function decodificar(texto) {
  return texto.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (inteiro, nome) => {
    if (nome[0] !== '#') return ENTIDADES[nome.toLowerCase()] ?? inteiro;
    const hexa = nome[1].toLowerCase() === 'x';
    return String.fromCodePoint(Number.parseInt(nome.slice(hexa ? 2 : 1), hexa ? 16 : 10));
  });
}

const limpar = (html) => html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, ' ');

export function metadados(html) {
  const cabeca = limpar(html);
  const titulos = [...cabeca.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => decodificar(m[1]));
  const metas = {};
  for (const [, chave, valor] of cabeca.matchAll(/<meta\s+(?:name|property)="([^"]+)"\s+content="([^"]*)"/g)) {
    metas[chave] = [...(metas[chave] ?? []), decodificar(valor)];
  }
  const canonicos = [...cabeca.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"/g)].map((m) => decodificar(m[1]));
  return { titulos, metas, canonicos };
}

/** Texto que a pessoa lê ou ouve no corpo: texto visível, alt e aria-label. */
export function textoDoCorpo(html) {
  const corpo = limpar(html.match(/<body\b[\s\S]*<\/body>/i)?.[0] ?? '');
  const atributos = [...corpo.matchAll(/\s(?:alt|aria-label)="([^"]*)"/g)].map((m) => m[1]);
  // O contador escreve 0 no HTML e anima até data-count: o valor final também é lido.
  const contados = [...corpo.matchAll(/\sdata-count="(\d+)"[^>]*>\s*\d*([^<\d]*)</g)].map((m) => `${m[1]}${m[2].trim()}`);
  const visivel = corpo.replace(/<[^>]+>/g, ' ');
  return decodificar([visivel, ...atributos, ...contados].join(' \n ')).replace(/[ \t]+/g, ' ');
}

export const ids = (html) => new Set([...limpar(html).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

export const referencias = (html) =>
  [...limpar(html.replace(/<script\b[^>]*\ssrc="([^"]+)"[^>]*><\/script>/gi, '<a href="$1">'))
    .matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => decodificar(m[1]));
