# Onde o objeto 3D se encaixa

O motor (`motor.js`, `laco.js`, `carregar.js`) não sabe o que desenha. Cada página junta o motor a um objeto:

| Página | Arquivo que a página baixa | Objeto |
|---|---|---|
| Home | `cena.js` | `modelo.js`: a cobra, montada com as partes de `cobra/` |
| Serviço com cena | `servico/palco-servico.js` | `servico/modelo.js`: a mesma cobra e um objeto que muda a cada tela |

A página diz qual baixar em `prepararCena(estado, { carregarCena })`. Para outro objeto, mantenha o que está abaixo.

Numa página de serviço: `data-cena` marca a caixa onde o objeto fica em cada tela (a ordem é a de `servico/objetos-agentes.js`), `data-passa` marca as seções por onde a cobra passa, `.ninho` é onde ela começa enrolada e `.chamada__simbolo`, onde fecha no logo. A rolagem vira movimento em `cobra/rolagem.js`, igual nas duas.

```js
export const PALCO = { fov, distancia, perto, longe }; // câmera
export async function criarModelo({ cena, renderer, medidas, sinal, pedirQuadro }) {
  // monte o objeto e as luzes em `cena`; pode esperar downloads (use fetch(url, { signal: sinal }))
  return { medir() {}, atualiza(quadro) {}, qualidade(nivel) {}, soltar() {} };
}
```

- `medidas.registrar(elemento)`: na montagem, para cada bloco da página que o objeto segue.
- `pedirQuadro()`: algo chegou depois (textura, por exemplo) e é preciso desenhar de novo.
- `medir()`: a página mudou de tamanho; leia de novo o que precisar. É o único lugar para ler a página.
- `atualiza(quadro)`: posiciona o objeto e devolve `true` se alguma parte está na tela. `false` limpa a tela e para o laço até a próxima rolagem.
- `qualidade(1)`: tire o que pesa (verniz). O motor já baixa os pixels. Depois disso, o descanso (abaixo).
- `soltar()`: libere geometrias, materiais e texturas.

## Quando o laço desenha

O laço segue desenhando com a página parada só enquanto há algo em movimento à vista (`emCena`): o símbolo da abertura (`estado.aVista`) ou o logo da chamada final (`estado.fimAVista`). `home/pausa.js` observa os dois. Fora deles, página parada é zero quadros.

Há dois botões de pausa, `#pausa` na abertura e `#pausa-fim` na chamada final, com o mesmo estado. Na pausa `tempo` não anda, e quem está no fim vê o logo pronto.

## Quando o 3D não entra, descansa ou para

`window.utopia.cena` diz a situação (`carregando`, `ativa`, `descansando`, `parada`) e o motivo. As contas estão em `regras.js`.

- Não entra: movimento reduzido, economia de dados, menos de 4 GB de memória, sem WebGL 2 ou rede lenta.
- Rede lenta pede duas provas: o navegador diz `2g` ou `slow-2g` **e** a resposta mais rápida da página levou 600 ms ou mais. O palpite do navegador sozinho cai com o computador ocupado, até em localhost. 3g não desliga nada; quem demora mais de 10 s para baixar cai em `demorou`.
- Quadro lento (média acima de 40 ms em 2 s): primeiro menos qualidade, depois descanso. No descanso aparece a imagem parada e nada é desenhado; `descanso.js` conta um segundo de quadros vazios após 4, 8, 16 e 32 s. Aliviou (até 35 ms por quadro), o 3D volta, no máximo duas vezes por visita. Sem alívio em oito olhadas, ou lento de novo depois das duas voltas, para de vez e solta a memória.

## O que vem em `quadro`

| Campo | O que é |
|---|---|
| `tempo`, `passou`, `pausado` | milissegundos de movimento (não anda na pausa); milissegundos desde o último desenho; se está pausado |
| `rolagem`, `servico` | rolagem em pixels; posição na lista de serviços (2,5 = meio do terceiro) |
| `largura`, `altura`, `celular` | tela 3D em pixels de CSS; `celular` é abaixo de 900 |
| `caixa(elemento)` | posição na tela sem ler a página: use sempre que puder |
| `caixaPresa(elemento)` | leitura ao vivo, só para bloco preso (sticky): no máximo 6 por quadro |
| `ponto(x, y)`, `unidade` | pixel da tela para o plano z = 0; tamanho de 1 pixel na cena |

## Entrada

`entrada.js` cuida das classes no `<html>`:

| Classe | Quando | Efeito |
|---|---|---|
| `tem3d` | tudo baixado, compilado e o primeiro quadro desenhado | a tela 3D aparece por cima da foto do logo |
| `entrou` | um quadro depois | a foto sai; ninguém vê a troca, porque o quadro é igual a ela |
| `cobra-pronta` | no primeiro quadro calculado, junto de `tem3d` (a cobra já nasce formada, U-012), ou sem 3D | os balões aparecem |

- O tempo e a forma da entrada e do fecho estão em `cobra/transicao.js`, em contas puras. `cobra/rolagem.js` avança esse estado; `cobra/fusao.js` leva cada ponto do corpo ao bloco do logo (`cobra/bloco.js`).
- Enquanto nenhum sulco abriu, quem aparece é a peça inteira (`cobra/peca.js`).
- `.marca`, em `home.css`, é a régua: a foto e o 3D medem a mesma caixa.
- O 3D tem um raio só, o do logo da abertura. `cobra/pagina.js` passa esse tamanho para a caixa do logo do fim em `--teto`.
- As quatro fotos `assets/home/logo3d*.webp` são deste material, luz e ângulo. Mudou algum deles, peça fotos novas ao Designer.

## Preparar sem travar

`carregar.js` só pede a cena com a página carregada e montada (`home/montagem.js` solta uma seção por quadro). Na cena, `folga.js` divide o preparo: `respirar()` entre uma parte e outra, `esperarPlaca()` antes de usar o que a placa ainda compila. Trabalho novo e demorado no preparo segue o mesmo caminho.

A luz da cobra (`cobra/estudio.js`) prepara os programas da placa antes de usar, com partes internas do three 0.184.0. Ao trocar a versão, rode `cena-custo.spec.mjs` de novo.

## Limites que os testes cobram

Os números estão em `tests/lib/regras.mjs`. Vêm de `2026-12-23-u008-limites-3d.md` e `2026-12-23-u009-limites-cobra.md`.
Seção da página não pode ganhar camada própria (`transform`, `opacity`, `filter`, `isolation`, `will-change`, `z-index`): o objeto sumiria atrás dela.

## Sombra das letras quando a cobra passa atrás

- A cobra nunca é apagada: quem escurece é a sombra das próprias letras, em CSS (`.cobra-atras`, em `home-movimento.css`).
- `cobra/letras.js` liga a classe só no texto onde o corpo encosta e solta ao sair, ao parar e ao descansar. Lê no máximo 2 textos por quadro.
- Texto novo no caminho da cobra: entra na lista de `letras.js` e na de transição do CSS. Fundo novo: definir `--atras` na seção.
- Contraste ao lado da letra, com a cobra atrás: 4,5:1 no texto comum e 3:1 no grande.
