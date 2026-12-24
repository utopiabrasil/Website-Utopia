# U-015, a sombra das letras (e os ajustes da U-013 que vieram antes)

Branch `front/u013-cobra-suave`. Sem push, sem merge e sem publicar. Espera o Sócio ver a prévia.

## O que mudou
- **Sombra do texto (`ae4eba8`).** Antes, o 3D escurecia a cobra dentro de caixas em volta de cada bloco de texto. Agora a sombra é das próprias letras, em CSS, e só liga no texto por onde a cobra passa. O corpo fica com a cor cheia até a borda da letra. Quem decide é `src/js/cena/cobra/letras.js`; o desenho está em `home-movimento.css`. Regras em `src/js/cena/CONTRATO.md`.
- O texto cinza sobe um tom enquanto a cobra está atrás dele, para manter a leitura.
- **O 3D que sumia (`08646e4`).** Rede que o navegador só supõe lenta não desliga mais a cobra. Com o computador cheio, o 3D descansa e volta, no máximo duas vezes.
- **Teste da abertura (`071aea5`).** Dois casos de `entrada.spec.mjs` reprovavam desde a U-012: cobravam que os balões esperassem o logo virar cobra, e essa entrada não existe mais.

## Verificação
- Unitários 101 de 101; site montado 63 de 63.
- Navegador (projeto `site`): 160 testes. Na bateria sobre `ae4eba8` passaram 158; os dois da abertura passaram depois de atualizados.
- `sombra-letras.spec.mjs` reprova na versão antiga em 1440: só 3% da cobra com cor cheia na faixa do título, para um mínimo de 60%.
- Recarregar no meio da página, mudar a janela (1024, 1920, 844x390, 360) e subir a página inteira, em 1440 e 390: todo texto à vista com a cobra atrás estava com a sombra.
- Contraste nos pontos colados às letras, com a cobra atrás: nenhum texto abaixo do mínimo (4,5 no comum, 3 no grande) em 95% dos pontos. O 1% pior chegou a 5,17. Com o código final foi medido o trecho do Colibri, o mais apertado; o resto da página, com a mesma sombra, antes do último ajuste de distância.

| Rolando a home inteira | Antes | Depois |
|---|---|---|
| 1440: meio / 95% dos quadros (ms) | 3,3 / 3,5 | 3,3 / 3,5 |
| 1440: quadros acima de 33 ms | 0,4% | 0,6% |
| 390: meio / 95% dos quadros (ms) | 3,3 / 3,5 | 3,3 / 3,6 |
| 390: quadros acima de 33 ms | 0,1% | 0,5% |

Medido com o computador perto de 90% ocupado por outros trabalhos. Numa primeira volta em 390, os 95% deram 6,5 ms.

## Atenção
- Em telas com menos de 900 px, a lista de serviços e a de etapas ficam fora: o texto passa por baixo do palco, não na frente da cobra.
- Quando a cobra passa escondida atrás da tela do Colibri, a sombra liga sem aparecer (preto sobre preto).

## Não provado
- Android e iPhone reais, Safari e Firefox.
- Testes de custo (`cena-custo.spec.mjs`): esperam o computador livre.
- A queda da aba do navegador segue sem causa. Aconteceu de novo uma vez, ao abrir a página para medir, com o processador em 100% e 5,8 GB de memória reservável livres; a repetição não caiu. Falta de memória é só uma suspeita.
