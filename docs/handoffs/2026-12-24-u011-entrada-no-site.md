# U-011, a entrada e o fecho no site

Branch `front/u006-fase2`, sobre a cobra (`7ba68d2`). Sem push, sem merge e sem publicar. Desenho: versão 2 aprovada (S23), `74ab0f7` do Designer, com a borda alisada.

## O que mudou
- Na abertura, o logo 3D vira a cobra em 1,9 s. No fim da página, a cobra volta a ser o logo 3D preto. Sem 3D ou com movimento reduzido, fica a foto do logo 3D.
- Contas da entrada em `cobra/transicao.js`, `bloco.js`, `fusao.js` e `peca.js`; classes da página em `entrada.js`. Tudo explicado em `src/js/cena/CONTRATO.md`.
- **A travada da entrada foi resolvida.** A home é montada uma seção por quadro (`home/montagem.js`) e o preparo do 3D foi dividido (`cena/folga.js`).
- As formas vão para a placa no preparo. Antes, uma peça que aparecia no meio da animação chegava inteira num quadro só (270 KB no celular).
- Diferenças do protótipo: `<picture>` no lugar de duas imagens no SVG, para não baixar a foto escondida; as cópias escuras perdem para o corpo quando se encostam, porque a lateral do logo saía listrada perto de 0,6 s.
- `window.__cobra` e a variável `foto` não foram trazidos.

## Verificação
`npm run check`: 275 testes de navegador passaram, saída 0. Processador 4 vezes mais lento, computador entre 28% e 48% ocupado:

| Medida | Celular 390x844 | Limite | Computador 1440x900 | Limite |
|---|---|---|---|---|
| Maior tarefa na entrada (ms) | 66 | 300 | 125 | 300 |
| Bloqueio total na entrada (ms) | 70 | 500 | 234 | 500 |
| Processador por quadro: entrada / fecho / rolagem (ms) | 3,2 / 2,5 / 6,2 | 10 | 3,3 / 4,3 / 3,6 | 10 |
| Dados por quadro, pior (KB) | 132,8 | 160 | 225 | 240 |
| Triângulos, pior | 26.104 | 30.000 | 39.304 | 60.000 |
| Chamadas de desenho, pior | 14 | 25 | 12 | 40 |
| Primeira carga (KB) | 99 | 180 | 110 | 180 |
| Código do 3D (KB) | 142 | 180 | 142 | 180 |
| Página inteira (KB) | 348 | 1300 | 367 | 2100 |

Com o computador entre 88% e 96% ocupado, antes do último ajuste, a entrada também coube: 190 e 109 ms na maior tarefa, 372 e 342 ms de bloqueio.

Movimento reduzido conferido em 390 e 1440: fotos carregadas na abertura e no fim, nenhuma tela 3D, balões à vista. Testes novos em `tests/e2e/entrada.spec.mjs`: ordem da troca, fecho e volta, pausa e rolagem no meio da entrada, chegada por âncora.

## Foto da abertura em rede lenta (S24)
Processador 4x mais lento, sem cache, 3 visitas cada; tempo até a foto aparecer, da menor à maior medida. Limite: 2,5 s.

| Rede | 390 | 1440 |
|---|---|---|
| 150 ms e 1,6 Mbps (PageSpeed) | 0,78 a 1,26 s | 0,89 a 1,27 s |
| 562 ms e 1,44 Mbps ("Slow 4G" do Chrome) | 1,63 a 1,91 s | 1,95 a 2,08 s |

Coube nas duas: a foto não foi reduzida (17 KB em 390, 29 KB em 1440). A rede mais dura virou teste em `cena-custo.spec.mjs`. O teste usa o servidor local, que não comprime os arquivos: 1,81 a 2,24 s em 390. Com outro build rodando no mesmo computador, duas das três visitas em 390 passaram do limite (2,68 s numa delas); por isso o teste espera o computador folgar e aceita até 3 visitas, como os outros testes de tempo. É simulação no computador: não inclui o tempo de abrir a conexão segura com o servidor.

## Logo do fim nas larguras do meio
Conferência do Designer (`e0c7009`): o encaixe está fiel ao protótipo, com um ajuste. Entre 600 e 1024 px o logo 3D do fim ficava 9% a 24% menor que a caixa. Agora a caixa acompanha o logo da abertura (`--teto`, de `cobra/pagina.js`). Teste novo em `entrada.spec.mjs`, em 390, 600, 768, 899, 900, 1024 e 1440: diferença abaixo de 2%. Antes do conserto, 768 dava 12,7%.

## Mudou nos testes
- **Decidido (S24):** a foto fica. A U-008 pede texto como maior elemento da abertura (LCP). A foto aprovada é maior que o texto em 390 e 1440. O teste agora aceita a foto, com pré-carga, e cobra o prazo de 2,5 s (sem lentidão: até 220 ms).
- Referências da home refeitas nas 4 larguras. Conferido antes: só os dois logos e os balões mudaram.
- O limite de 30 desenhos por segundo no celular é medido depois da entrada, que anda na velocidade da tela.
- Tempo máximo dos testes de custo: de 2 para 5 minutos. Nenhum limite de desempenho mudou.

## Atenção
- Se material, luz ou ângulo mudarem, as quatro fotos `assets/home/logo3d*.webp` precisam ser geradas de novo pelo Designer.
- As fotos são da perspectiva de 1440 e 390: em outras larguras a borda difere um pouco na troca.
- Sobram riscos finos onde um anel encontra o outro, como no protótipo.

## Não testado
- Android e iPhone reais, Safari e Firefox.
