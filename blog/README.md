# Blog de João Ricardo

HTML, CSS e módulos JavaScript nativos. O site só lê artigos. Não há editor, autenticação de visitantes, escrita no banco ou conteúdo demonstrativo publicado.

## Executar

Na raiz do portfólio:

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000/blog/`. Use HTTP; módulos JavaScript não devem ser abertos por `file://`.

O SDK modular 13.2.0 é carregado do CDN oficial, somente no blog. App e Firestore foram verificados nessa mesma versão. `js/firebase.js` mantém uma única instância nomeada `portfolio-blog`; as credenciais dos outros projetos do repositório não são usadas.

## Configurar o Firebase Console

Nenhuma destas ações foi executada remotamente durante a implementação.

1. Abra o projeto **blog-9b77e** no [Firebase Console](https://console.firebase.google.com/project/blog-9b77e/overview).
2. Em **Build → Firestore Database**, crie o banco padrão `(default)`, se ainda não existir. Escolha a localização adequada e comece com regras restritas, sem modo de teste aberto.
3. Na aba **Rules**, copie o conteúdo de [firestore.rules](firestore.rules), revise e publique pelo Console.
4. Na aba **Indexes**, crie os índices de coleção `posts` descritos em [firestore.indexes.json](firestore.indexes.json):
   - `status` crescente + `publishedAt` decrescente;
   - `status` crescente + `category` crescente + `publishedAt` decrescente;
   - `status` crescente + `slug` crescente.
   Aguarde a conclusão da criação. Uma consulta pode falhar enquanto o índice está sendo preparado. A isenção de índice do campo `content` no JSON é recomendada porque esse texto não participa de pesquisas.
5. Em **Data**, crie a coleção `posts` e um documento com ID automático. Cadastre inicialmente `status: "draft"`.
6. Preencha os campos abaixo. Para publicar, altere `status` para `published` e preencha `publishedAt` como **Timestamp**. Apenas trocar a data não agenda publicação; o controle público é `status`.

Firebase Authentication não é necessário para os leitores nem para quem edita pelo Firebase Console. O acesso ao Console usa as permissões administrativas/IAM da conta Google. Essas operações administrativas são distintas da escrita via SDK web, que fica negada.

## Documento de artigo

| Campo | Tipo no Console | Uso |
| --- | --- | --- |
| `title` | string | Título obrigatório; até 180 caracteres |
| `slug` | string | Obrigatório e único, exemplo `meu-primeiro-devlog`; letras minúsculas sem acento, números e hífens, até 120 caracteres |
| `excerpt` | string | Resumo do card e dos metadados, até 320 caracteres |
| `content` | string | Texto/Markdown limitado; use quebras de linha reais, até 250 mil caracteres |
| `coverImage` | string | URL pública HTTP/HTTPS da capa; vazio quando não houver material real |
| `coverAlt` | string | Descrição da capa quando ela acrescentar informação ao artigo |
| `category` | string | Um dos identificadores abaixo; ausência assume `gamedev` na apresentação, mas o filtro exige o campo preenchido |
| `tags` | array de strings | Tecnologias e assuntos, exemplo `Unity`, `C#`, `Gameplay` |
| `status` | string | `draft` ou `published`; outros valores também não ficam públicos |
| `publishedAt` | timestamp | Obrigatório para aparecer na listagem e para leitura |
| `updatedAt` | timestamp | Opcional; data da última revisão |
| `language` | string | `pt` ou `en`; ausência assume `pt` |

Categorias: `gamedev`, `devlog`, `gameplay`, `ai`, `architecture`. Elas correspondem a desenvolvimento de jogos, devlogs, programação de gameplay, IA aplicada a jogos e arquitetura/otimização.

Artigos com slug, título ou data inválidos não são apresentados. Slugs duplicados geram erro na leitura individual para evitar mostrar o artigo errado. A URL fica em `blog/post.html?slug=meu-primeiro-devlog`.

A listagem busca 12 documentos por página, em ordem decrescente de publicação. O filtro de categoria é aplicado no Firestore, antes da paginação. Cards apresentam tags, categoria, data e resumo. Não há artigos de exemplo no banco ou na interface.

## Formato seguro do conteúdo

Suporte a parágrafos, títulos `##`/`###`/`####`, listas simples com `-` ou `1.`, citações com `>`, **negrito**, código entre crases, blocos cercados por três crases e links `[texto](https://exemplo.com)`.

O título principal vem do campo `title`. Um `#` dentro do conteúdo vira subtítulo, evitando múltiplos H1. Não há suporte a HTML, scripts, iframes, estilos, imagens embutidas ou Markdown completo. Tags HTML são exibidas como texto; não são executadas. Links e capas passam por validação de protocolo. Conteúdo, títulos e resumos são inseridos por APIs de texto do DOM, sem `innerHTML`.

Quando não houver capa, o card mostra **Artigo sem capa**. Quando o texto estiver vazio, a página informa que o conteúdo ainda não foi adicionado.

## Segurança e estados

- A configuração e a API key web são públicas e não concedem poderes administrativos.
- O banco permite leitura pública somente de documentos com `status == 'published'` e nega toda escrita do cliente, inclusive de usuários autenticados.
- As consultas sempre incluem esse filtro; regras não filtram automaticamente uma consulta irrestrita. Rascunhos não são enviados ao navegador para depois serem escondidos.
- Campos privados não devem ser colocados em documentos públicos de `posts`: um artigo publicado disponibiliza o documento inteiro.
- A interface distingue carregamento, coleção/categoria vazia, falha de leitura e artigo ausente/não publicado. Rede, regras, índices ou banco não configurado produzem estado de erro com nova tentativa, sem fingir que a coleção está vazia.
- Há limite de espera de 12 segundos na interface. Uma falha ao baixar o próprio módulo SDK exige recarregar a página; o botão de nova tentativa faz isso nesse caso.
- Não há Analytics, Authentication, Storage, listeners permanentes, escrita ou persistência local de artigos. A mídia externa do portfólio é carregada somente após clique.

## Idioma, identidade e SEO

O blog usa os tokens e componentes de `../assets/css/`, além de `../assets/js/site.js` para idioma, âncoras e metadados. PT/EN da interface compartilha a preferência do portfólio. O texto do autor não é traduzido automaticamente: `language` informa o idioma do artigo.

A página inicial possui título, descrição e canonical estáticos. Um artigo válido atualiza título, descrição, canonical, Open Graph e JSON-LD `BlogPosting`. Páginas de artigo vazias, inválidas ou com erro mantêm `noindex`. O sitemap inicial inclui apenas a home e a listagem; URLs reais de artigos devem ser adicionadas depois de publicados.

O conteúdo dos artigos depende de JavaScript e do Firestore. Robôs que não executam JavaScript, incluindo muitos geradores de prévias sociais, verão apenas o HTML inicial. Pré-renderização/exportação estática de artigos e metadados é uma melhoria futura; não há alegação de SEO completo ou HTML de artigo entregue pelo servidor nesta etapa. Não foram criadas URLs de idioma separadas nem `hreflang` fictício.

## Verificação local

Veja [tests/README.md](../tests/README.md). Os testes de interface substituem apenas os módulos CDN do SDK por dados locais, exercitando os módulos reais de consulta e renderização. Os testes de regras usam o emulador com projeto `demo-portfolio-blog`, sem conexão ao banco de produção.

Referências: [SDK por CDN](https://firebase.google.com/docs/web/alt-setup), [versão 13.2.0](https://firebase.google.com/support/release-notes/js), [regras e consultas](https://firebase.google.com/docs/firestore/security/rules-query).
