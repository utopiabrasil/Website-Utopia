# Onde o objeto 3D se encaixa

O objeto mora em `modelo.js`. Hoje é um provisório. Para trocar, substitua o arquivo e mantenha a função abaixo; `cena.js`, `laco.js`, `carregar.js` e `pausa.js` não mudam.

```js
export async function criarModelo({ cena, renderer, medidas, sinal, pedirQuadro }) {
  // monte o objeto e as luzes em `cena`; pode esperar downloads (use fetch(url, { signal: sinal }))
  return { atualiza(quadro) {}, qualidade(nivel) {}, soltar() {} };
}
```

- `medidas.registrar(elemento)`: na montagem, para cada bloco da página que o objeto segue.
- `pedirQuadro()`: algo chegou depois (textura, por exemplo) e é preciso desenhar de novo.
- `atualiza(quadro)`: posiciona o objeto e devolve `true` se alguma parte está na tela. `false` limpa a tela e para o laço até a próxima rolagem.
- `qualidade(1)`: tire o que pesa (verniz). O motor já baixa os pixels. Depois disso, só a imagem parada.
- `soltar()`: libere geometrias, materiais e texturas.

## O que vem em `quadro`

| Campo | O que é |
|---|---|
| `tempo` | milissegundos de movimento; não anda na pausa |
| `rolagem`, `viagem`, `passo` | rolagem em pixels; 0 a 1 da abertura até a máquina; exemplo da vez (0 até a seção presa existir) |
| `largura`, `altura`, `celular` | tela 3D em pixels de CSS; `celular` é abaixo de 900 |
| `caixa(elemento)` | posição na tela sem ler a página: use sempre que puder |
| `caixaPresa(elemento)` | leitura ao vivo, só para bloco preso (sticky): no máximo 6 por quadro |
| `ponto(x, y)`, `unidade` | pixel da tela para o plano z = 0; tamanho de 1 pixel na cena |

## Limites que os testes cobram

Os números estão em `tests/lib/regras.mjs`. Vêm de `2026-12-23-u008-limites-3d.md` e `2026-12-23-u009-limites-cobra.md`.
Seção da página não pode ganhar camada própria (`transform`, `opacity`, `filter`, `isolation`, `will-change`, `z-index`): o objeto sumiria atrás dela.
