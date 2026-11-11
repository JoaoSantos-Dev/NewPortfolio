# Verificação — 9 de novembro de 2026

## Interface

Chromium 148.0.7778.96, Playwright 1.64.1 e axe-core 4.14.0. O teste completo está em `tests/browser_check.py`; o relatório de execução local e as capturas ficam em `/tmp/portfolio-blog-qa/`.

- Portfólio, blog vazio, listagem e artigo verificados em 320, 390, 640, 768, 1024 e 1440 px, sem rolagem horizontal. A verificação compara a largura do documento com a área útil, incluindo o espaço da barra de rolagem.
- Âncoras com cabeçalho fixo, destino de foco, quatro detalhes de projeto e retorno de foco.
- Vídeo real carregado somente depois do clique e removido ao fechar.
- PT/EN, persistência entre páginas e funcionamento com localStorage bloqueado.
- Listagem, filtro de categoria no servidor, paginação, falha ao carregar mais sem perder os cards e nova tentativa.
- Carregamento, vazio, erro, timeout, falha do CDN e recuperação após recarga.
- Artigo publicado, ausente, rascunho e slug inválido.
- HTML e protocolos perigosos não são executados; títulos e trechos de código são preservados como texto.
- Capas válidas e URLs de capa bloqueadas; fallback explícito quando não há capa.
- Texto ampliado a 200%, espaçamento de texto e conteúdo estático sem JavaScript.
- Sem erros JavaScript não tratados nos cenários executados.

Axe WCAG 2.2 A/AA: sem ocorrências nos 13 estados/layouts auditados, incluindo modal, celular/desktop, listagem vazia/preenchida, leitura e falhas. A navegação por teclado foi revisada; não foi realizada avaliação completa com leitor de tela.

Os detalhes técnicos de Arena SAEP e Radar GameDev foram conferidos no código local (`restoreParticipationState`, `getFilteredResources` e `matchesQuery`) e na interface em PT/EN após a última atualização. Não foram criadas métricas. Mercado de Bairro e ROME OF THE DEAD mantêm placeholders explícitos onde falta documentação técnica.

## Firebase

Os módulos reais `firebase-app.js` e `firebase-firestore.js` 13.2.0 retornaram HTTP 200 e foram importados no navegador. A instância nomeada `portfolio-blog` inicializou com o projeto fornecido e exportou as funções modulares necessárias. Essa verificação não consultou ou escreveu artigos de produção.

A interface foi testada com os módulos CDN substituídos por fixtures locais, preservando os módulos reais de consulta e renderização. Todas as consultas observadas exigem `status == 'published'`.

As regras reais foram executadas no Firestore Emulator 1.19.8, com Firebase CLI 14.24.0 e projeto local `demo-portfolio-blog`. Os 12 checks passaram: leitura de publicado, bloqueio de rascunho e coleções privadas, consulta publicada permitida, consulta irrestrita negada e escrita anônima/autenticada negada (criação, atualização e exclusão).

Nenhuma regra, índice, artigo ou configuração foi publicado no Firebase real. Banco, regras e índices de produção precisam ser habilitados/publicados manualmente conforme `blog/README.md`.

## SEO e estrutura

HTML sem IDs duplicados e com referências locais válidas; módulos JavaScript, JSON dos índices/configuração e sitemap XML válidos. Títulos, descrições, canonical, Open Graph, Person e BlogPosting foram conferidos, inclusive `noindex` em artigos ausentes ou inválidos. Não foram presumidos Search Console, ranking, Core Web Vitals de produção ou capacidade de prévia social sem JavaScript. As limitações e os próximos passos estão no README do blog.
