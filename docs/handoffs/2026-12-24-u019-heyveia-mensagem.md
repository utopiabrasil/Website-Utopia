# U-019: botão da HeyVeia com mensagem própria

Branch `front/u019-heyveia`, a partir de `design/u019-heyveia` (`ba8ab73`). O desenho do bloco está em `2026-12-24-u019-design.md`. Sem push: publicar só com novo ok do Sócio.

## O que mudou

- O botão da HeyVeia abre o WhatsApp com "Olá! Vi a HeyVeia no site da Utopia e quero saber mais."
- No HTML, `href="@zap"` continua usando a `mensagem` da página. `href="@zap:nome"` usa `mensagens.nome` da página, em `site.config.js`.
- Nome sem mensagem para o build com um erro que diz o nome e a página.
- Comparado com o site gerado antes: só `index.html` mudou, e só na linha desse botão. Os outros links ficaram iguais.

Não mudou: textos e desenho do bloco, cena 3 na versão 3A, limite de 15 KB do HTML.

## Resultado dos testes

| Bateria | Comando | Resultado |
|---|---|---|
| Unitários | `npm test` | 114 passaram |
| Site gerado | `npm run test:dist` | 63 passaram |
| Navegador | projeto `site` do Playwright | 310 passaram, 32 pulados |
| Desempenho | projeto `custo`, sozinho, com `--no-deps` | 8 passaram |

- Home: 12.776 bytes comprimidos, limite de 15 KB.
- Foto da abertura em rede lenta: 2108 ms em 390 e 2424 ms em 1440, limite de 2500 ms. O computador já estava com 58% e 62% do processador em uso. A folga em 1440 é pequena.

## Não testado

Celular de verdade, leitor de tela e o clique abrindo o WhatsApp. O endereço do link é conferido nos testes.
