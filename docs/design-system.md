# Identidade e componentes

A vitrine mantém sua organização e tipografia Barlow/Barlow Condensed. A base ficou mais escura, com superfícies sólidas e contrastes inspirados em interfaces de jogos. Gameplay é o foco da abertura; a foto e a trajetória ficam em Sobre mim. Não há brilho, degradê decorativo, rodapé ou conteúdo publicado fictício.

## Fonte de verdade

`assets/css/tokens.css` organiza três camadas: primitivas (paleta/escala), semânticas (fundo, texto, link, borda) e componentes (botão, card, foco). Portfólio e blog carregam esse arquivo antes de `styles.css`. `blog.css` acrescenta apenas listagem e leitura.

- Espaçamento: escala de 4 px (`--space-1` a `--space-16`), com `--page-gutter` e `--section-gap` semânticos.
- Tipografia: Barlow para leitura; Barlow Condensed para nome e títulos; fontes locais com `font-display: swap`.
- Ações: verde sólido para a ação principal; borda neutra e estado ciano para ações secundárias. Botões usam `--control-height`, `--radius-small` e as mesmas cores em todas as páginas.
- Estados: hover de cor/borda, active com deslocamento de 1 px, disabled com texto legível e foco visível de 2 px. Redução de movimento desativa transições e rolagem suave.
- Responsividade: 1100 px ajusta margens; 850 px reorganiza ferramentas/cards; 640 px usa cabeçalho em duas linhas, uma coluna e margens menores. Esses breakpoints são explícitos porque variáveis CSS não podem ser usadas diretamente em media queries nativas.

`assets/js/site.js` mede o cabeçalho com ResizeObserver, mantém `--header-height` e dá foco ao destino das âncoras. O mesmo módulo compartilha idioma e metadados, sem copiar controladores para cada página.

## Materiais e honestidade

A abertura usa a miniatura real do devlog #01 do Mercado de Bairro e carrega o vídeo somente após ação do visitante. A arte de ROME OF THE DEAD é uma capa tipográfica, não uma captura de gameplay. Os detalhes de Arena SAEP e Radar GameDev descrevem funções verificadas no código existente. Em Mercado de Bairro e ROME OF THE DEAD, os campos de desafio, solução e resultado são placeholders identificados até haver documentação fornecida pelo autor. Nenhuma métrica foi criada.

Acessibilidade automática complementa revisão de teclado, foco, contraste, reflow e estados de carregamento. Não substitui validação completa com leitores de tela. Limitações de SEO do blog estático estão documentadas em `blog/README.md`.
