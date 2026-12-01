# Identidade e componentes

Site pessoal leve e claro. No desktop, a apresentação (foto, nome, texto e redes) fica à esquerda e os produtos em duas colunas de cards à direita, lidos da esquerda para a direita (a mesma ordem do celular). No celular a página vira um linktree: nome em uma linha e os cards dos produtos logo abaixo. Apresentação e redes vêm depois. Seguem Projetos, Trabalhe comigo e Sobre mim. Regra: KISS. Sem rótulos em caixa alta, separadores "·", setas "→", modal ou vídeo embutido. Também não usamos conteúdo nem métricas inventados.

## Fonte de verdade

`assets/css/tokens.css` organiza três camadas: primitivas, semânticas e componentes. `styles.css` contém só o que o blog também usa (fontes, cabeçalho, botões, tags). `home.css` é exclusivo da página inicial. Blog e editor usam os mesmos tokens. O nome `--cyan` foi mantido por compatibilidade e significa "acento".

- Cor: fundo branco, texto `#1c2530`, cinza `#55616e`, linhas `#dde4ea` e um único acento verde-mar `#0b6477`, que tem uma versão suave (`--tint`) no destaque do curso.
- Tipografia: só Barlow (400 e 600). Títulos em sentence case.
- Fundo: off-white `#f6f8fa` com uma grade de pontos bem fraca e dois brilhos suaves verde-mar, um no canto superior direito e outro no inferior esquerdo, fixos na janela (`.home::before`). Os cards são brancos.
- Efeito: `assets/js/ripple.js` desenha anéis de água atrás da página quando o mouse se move ou clica. Ao sair de um card ou ícone das redes, uma onda suave sai do contorno dele; ao clicar, três ondas fortes. Não roda em telas de toque nem com "reduzir movimento" ativo.
- No PC, a tela inicial (apresentação e cards) ocupa a altura inteira da janela. Projetos só aparece ao rolar.
- Redes: uma linha de ícones abaixo do nome.
- O card do curso se diferencia só pela borda verde-mar fina e semitransparente; de resto é igual aos outros. Destaque discreto de propósito: um destaque forte faz o visitante ignorar os outros produtos. Não use a cor `--tint` nele, porque ela some sobre os brilhos do fundo.

## Adicionar um produto

Originais de fotos e logos ficam em `assets/originals/`; as versões usadas no site, em `assets/images/`. Em `index.html`, dentro de `.links`, copie um `<li>` e ajuste link, miniatura (`assets/images/thumbs/`, quadrada, 112 px) e textos. A ordem dos `<li>` é a ordem na tela: no PC, de dois em dois por linha. **O português fica só no `index.html`**: edite os textos ali e pronto. O `assets/js/script.js` guarda apenas a versão em inglês. Para um texto novo ter tradução, dê a ele um `data-i18n="nomeDaChave"` no HTML e adicione `nomeDaChave: 'texto em inglês'` em `script.js`. Sem tradução, ele continua em português no modo EN. Os textos do menu, comuns a todas as páginas, ficam em `assets/js/site.js`. O último card (`.link-card-soon`) é o "Em breve": atualize ou remova quando lançar.

`assets/js/site.js` cuida das âncoras, do idioma PT/EN e dos metadados de todas as páginas.

## Escrita e leitura de publicações

A página individual usa título condensado e uma coluna principal para o conteúdo, com seção marcada por uma linha ciano e uma faixa lateral de capa/autor. O corpo tem títulos ciano menores, texto cinza-azulado, citações, listas, código, imagens, GIFs e vídeos entre os parágrafos. Em telas pequenas, a faixa lateral passa para baixo do conteúdo. Não há rodapé ou marca-d’água.

A escrita tem uma lista lateral de publicações, campos de título/resumo, detalhes recolhíveis e barra de formatação. A única ação verde é publicar/atualizar. Prévia, rascunho e login usam ações secundárias. A prévia e a publicação compartilham o renderizador de conteúdo e as mídias; o Quill é carregado apenas no editor. A interface segue PT/EN, sem traduzir automaticamente o texto escrito pelo autor.
