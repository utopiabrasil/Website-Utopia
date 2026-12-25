import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ESCAPES[c]);
const meta = (tipo, chave, valor) => `<meta ${tipo}="${chave}" content="${escapar(valor)}" />`;

/**
 * Conversa do WhatsApp com a mensagem já escrita. Nas páginas e nos parciais: href="@zap" leva a `mensagem` da página;
 * href="@zap:nome" leva a de `mensagens.nome`.
 */
function conversa(site, pagina, caminho, nome) {
  const proprias = new Map(Object.entries(pagina.mensagens ?? {}));
  const mensagem = nome === undefined ? pagina.mensagem : proprias.get(nome);
  const link = nome === undefined ? '@zap' : `@zap:${nome}`;
  if (!mensagem) throw new Error(`utopia-html: falta a mensagem de ${link} em ${caminho} (site.config.js)`);
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

function cabeca(site, pagina) {
  // Fora da busca não tem endereço próprio: sem canonical e sem prévia de link.
  if (pagina.foraDaBusca) {
    return [
      `<title>${escapar(pagina.title)}</title>`,
      meta('name', 'description', pagina.description),
      meta('name', 'robots', 'noindex'),
    ].join('\n  ');
  }
  const url = `${site.url}${pagina.path}`;
  const imagem = `${site.url}${site.ogImage}`;
  const titulo = pagina.ogTitle ?? pagina.title;
  const descricao = pagina.ogDescription ?? pagina.description;
  const og = [
    ['type', 'website'], ['site_name', site.name], ['locale', 'pt_BR'], ['url', url],
    ['title', titulo], ['description', descricao], ['image', imagem],
    ['image:width', '1200'], ['image:height', '630'], ['image:alt', site.name],
  ];
  const twitter = [
    ['card', 'summary_large_image'], ['title', titulo], ['description', descricao],
    ['image', imagem], ['image:alt', site.name],
  ];
  return [
    `<title>${escapar(pagina.title)}</title>`,
    meta('name', 'description', pagina.description),
    `<link rel="canonical" href="${escapar(url)}" />`,
    ...og.map(([chave, valor]) => meta('property', `og:${chave}`, valor)),
    ...twitter.map(([chave, valor]) => meta('name', `twitter:${chave}`, valor)),
  ].join('\n  ');
}

function incluir(root, nome) {
  const arquivo = join(root, 'partials', `${nome}.html`);
  if (!existsSync(arquivo)) throw new Error(`utopia-html: não existe partials/${nome}.html`);
  return readFileSync(arquivo, 'utf8').trimEnd();
}

function montar({ site, pages, root }, html, caminho) {
  const pagina = pages[caminho];
  if (!pagina) throw new Error(`utopia-html: ${caminho} não está em pages (site.config.js)`);
  // Substituição por função: "$" no conteúdo não é interpretado.
  const pronto = html
    .replace('<!-- @head -->', () => cabeca(site, pagina))
    .replace(/<!-- @include (header|footer) -->/g, (_, nome) => incluir(root, nome))
    .replace(/href="@zap(?::([^"]*))?"/g, (_, nome) => `href="${escapar(conversa(site, pagina, caminho, nome))}"`);
  if (pronto.includes('<!-- @')) throw new Error(`utopia-html: marcador não resolvido em ${caminho}`);
  // Comentário é recado para quem edita: não vai para quem visita.
  // Fim de linha único: o peso publicado não depende de como o git baixou os arquivos.
  return pronto.replace(/\r\n/g, '\n').replace(/[ \t]*<!--[\s\S]*?-->\n?/g, '');
}

function sitemap(site, pages) {
  const enderecos = Object.values(pages)
    .filter((pagina) => !pagina.foraDaBusca)
    .map((pagina) => `  <url><loc>${escapar(`${site.url}${pagina.path}`)}</loc></url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...enderecos,
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Páginas com `scriptAntesDePintar`: a primeira pintura espera o script, que muda a altura da página.
 * Sem isso o navegador monta a página inteira duas vezes. Se o script falhar, ela pinta do mesmo jeito.
 */
export function pintarDepoisDoScript({ pages }) {
  return {
    name: 'utopia-pintar-depois-do-script',
    transformIndexHtml: {
      order: 'post',
      handler: (html, ctx) => (pages[ctx.path]?.scriptAntesDePintar
        ? html.replace('<script type="module"', '<script type="module" blocking="render"')
        : html),
    },
  };
}

export default function utopiaHtml({ site, pages }) {
  let root = process.cwd();
  return {
    name: 'utopia-html',
    configResolved(config) {
      root = config.root;
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html, ctx) => montar({ site, pages, root }, html, ctx.path),
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(site, pages) });
    },
    configureServer(server) {
      const pasta = resolve(root, 'partials');
      server.watcher.add(pasta);
      server.watcher.on('change', (arquivo) => {
        if (resolve(arquivo).startsWith(pasta + sep)) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
