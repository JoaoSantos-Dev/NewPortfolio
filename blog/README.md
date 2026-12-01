# Blog de João Ricardo

Blog e editor visual em HTML, CSS e JavaScript, sem framework nem build. O editor usa uma cópia local do **Quill 2.0.3** (licença BSD em `vendor/quill/LICENSE`). Os leitores não baixam essa biblioteca nem o Firebase Authentication.

## Escrever uma publicação

1. Abra **Blog → Escrever** (`blog/editor.html`).
2. Escreva o título, o resumo e o conteúdo. A barra permite títulos, negrito, itálico, sublinhado, tachado, tamanhos, cores, listas, recuos, alinhamento, citações, código, links, separadores, desfazer e refazer.
3. Cole um link de mídia diretamente no texto, na posição desejada. Também pode usar **Imagem / GIF** ou **Vídeo** para informar descrição acessível e legenda. Cada mídia tem botões para editar ou remover; o teclado também permite apagar os blocos.
4. Em **Capa e detalhes da publicação**, escolha capa por URL, categoria, tags, idioma e endereço. O endereço é sugerido a partir do título; depois de publicado, mantenha-o para preservar links compartilhados.
5. Use **Visualizar** para conferir a leitura no estilo “Sobre este jogo” da Steam.
6. Entre com sua conta Google de autor. Escolha **Salvar rascunho** ou **Publicar** e confirme a publicação.

A lista lateral abre textos existentes e permite buscar ou filtrar rascunhos/publicados. Depois de publicar, **Atualizar publicação** salva revisões, **Retirar do ar** devolve o texto a rascunho e **Excluir publicação** remove o artigo após confirmação. Publicação não é agendamento: fica pública quando a gravação termina.

O editor guarda uma cópia local após pequenas pausas na escrita, ao sair da aba e ao fechar a página. Ao reabrir, use **Recuperar texto**. Essa cópia pertence àquele navegador; não substitui um rascunho salvo no blog. Se o armazenamento do navegador estiver bloqueado, há aviso e o editor continua funcionando. **Baixar rascunho** exporta um arquivo JSON com texto, formatação e links; **Abrir rascunho** importa esse arquivo como um novo texto. Nenhuma mídia é incluída nesse arquivo.

Atalhos: **Ctrl/Cmd+B**, **I**, **U**, **Z**; **Ctrl/Cmd+K** insere link; **Ctrl/Cmd+S** salva rascunho ou pede confirmação para atualizar uma publicação. Sem login, o último atalho guarda a cópia local.

## Mídias por link, sem Firebase Storage

- Imagens e GIFs: URL pública direta do arquivo (`.jpg`, `.png`, `.webp`, `.avif`, `.gif`, etc.). URLs sem extensão também podem ser inseridas pelo botão **Imagem / GIF**.
- Vídeos: YouTube, incluindo `youtu.be` e Shorts, Vimeo, ou link direto para MP4, WebM/OGV. URLs de arquivos sem extensão podem ser inseridas por **Vídeo**.
- O botão de mídia aceita um endereço, nunca código de incorporação/HTML. Links de páginas de álbuns, Google Drive privado, redes sociais ou sites que proíbem incorporação precisam ser substituídos por um endereço público compatível.
- GIFs têm controle de reprodução; começam parados quando o visitante prefere movimento reduzido. Vídeos usam controles e não reproduzem automaticamente. YouTube usa `youtube-nocookie.com`.
- O Firestore recebe somente URLs, texto e formatação. Não há upload, uso do SDK Storage, arquivos em base64 nem envio de imagens da área de transferência. Colar ou arrastar arquivos locais mostra orientação para usar um link.

Os arquivos continuam nos provedores escolhidos. Se o provedor remover a mídia ou impedir incorporação, o post mostra uma mensagem com opção de abrir o original. Imagens e vídeos externos fazem requisições aos respectivos provedores.

## Executar localmente

Na raiz do portfólio:

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000/blog/editor.html`. O editor, a formatação, a prévia e os arquivos de rascunho funcionam antes da configuração do Firebase. Para login e gravação no blog, faça a configuração abaixo. Módulos não funcionam por `file://`.

## Ativar a publicação no Firebase (uma única vez)

**Nenhum deploy, alteração no Authentication ou gravação no banco real foi executado durante esta implementação.** Os arquivos são uma configuração revisável; precisam ser aplicados ao projeto para habilitar a gravação.

1. Abra o [Firebase Console do projeto blog-9b77e](https://console.firebase.google.com/project/blog-9b77e/overview). Em **Firestore Database**, crie o banco padrão `(default)` caso ainda não exista, com regras restritas.
2. Em **Authentication → Sign-in method**, habilite **Google**, selecione o e-mail de suporte e salve. Em **Settings → Authorized domains**, inclua o domínio real do portfólio. Para desenvolvimento, confira `localhost` e/ou `127.0.0.1`; os domínios não incluem porta nem `http://`.
3. Em **Firestore → Rules**, publique o conteúdo completo de [firestore.rules](firestore.rules). Ele permite somente artigos publicados para visitantes e autoriza escrita apenas para UIDs incluídos na lista de autores.
4. Abra o editor e entre com a conta Google que usará para escrever. Na primeira entrada, ela ainda não terá acesso de autor. Copie o **UID** exibido no editor (também disponível em **Authentication → Users**).
5. No Firestore, crie uma coleção **`blogAdmins`**, com um documento cujo **ID é exatamente esse UID**, e o campo **`enabled` do tipo boolean com valor `true`**. Essa é a única autorização manual: o site não permite que alguém adicione a si mesmo à lista.
6. Recarregue o editor. A mensagem passa a **Acesso de autor liberado**. A partir daí, escreva, salve e publique inteiramente pelo editor; não precisa cadastrar campos de artigos no Console.
7. Aplique os índices de [firestore.indexes.json](firestore.indexes.json) e aguarde sua criação. Para a coleção `posts`: `status` crescente + `publishedAt` decrescente; `status` crescente + `category` crescente + `publishedAt` decrescente; `status` crescente + `slug` crescente. Desative indexação dos campos grandes `content` e `contentDelta` conforme as isenções do arquivo. A listagem do autor usa leitura da coleção autorizada e ordenação local, sem índice adicional.

Para revogar uma conta, defina `blogAdmins/{uid}.enabled` como `false` no Console. Login com Google, sozinho, não concede permissão de autor. Leitores não precisam de login. Não use permissões públicas de escrita nem coloque chaves administrativas no site.

O SDK modular **13.2.0** usa a configuração pública de `js/firebase.js` e a instância nomeada `portfolio-blog`. Authentication e funções de escrita são carregados somente pelo editor. Módulos dos outros projetos do repositório não foram alterados.

## Dados e consistência

A coleção `posts` mantém `title`, `slug`, `excerpt`, `content`, `coverImage`, `coverAlt`, `category`, `tags`, `language`, `status`, `publishedAt`, `updatedAt` e `createdAt`. Os textos novos acrescentam:

```text
contentFormat: "delta-v1"
contentDelta: { ops: [...] }
```

`contentDelta` é um documento estruturado com formatação e mídias por URL, sem HTML executável. `content` contém a versão textual para compatibilidade. O artigo antigo em Markdown continua legível; ao abri-lo no editor, ele é convertido para formatação visual, com aviso para revisar a prévia antes de salvar.

Limites: título 180 caracteres, slug 120, resumo 320, até 12 tags de 64 caracteres, até 5 mil operações de formatação e 700 mil caracteres no conteúdo estruturado. O Firestore também aplica seu limite por documento. Rascunhos podem começar sem título; para publicar é obrigatório ter título e conteúdo. Datas de gravação e publicação vêm do servidor. Republicar preserva a data de publicação original.

Slugs são reservados em `postSlugs/{slug}` em uma transação, para evitar colisões entre abas; artigos antigos também são consultados antes da gravação. Um controle de versão impede sobrescrever uma revisão mais nova feita em outra aba. Em caso de conflito, baixe seu rascunho, reabra o texto pela lista atualizada e reconcilie as mudanças.

## Leitura, identidade e segurança

A página pública usa uma coluna de leitura, títulos ciano, separadores e mídia entre parágrafos, com uma faixa lateral discreta de autor/capa. Compartilha tokens, fontes locais, navegação e PT/EN do portfólio. O idioma do texto é definido pelo autor; o seletor traduz a interface, não o artigo.

- O leitor só consulta `status == 'published'`; rascunhos são bloqueados pelas regras, sem depender da interface.
- Uma conta autorizada pode gerenciar os posts. Usuários autenticados sem autorização continuam sem leitura de rascunhos ou escrita.
- As regras verificam o esquema de gravação. O renderizador público valida novamente texto, formatação e URLs; cria elementos pelo DOM e não interpreta HTML do banco. Iframes aceitam somente URLs construídas para YouTube/Vimeo. Protocolos executáveis, URLs com credenciais e arquivos em base64 são rejeitados.
- Não coloque informações privadas em documentos publicados: o documento inteiro é legível pelo visitante.
- Há estados distintos para carregamento, vazio, erro e artigo ausente, com nova tentativa. Falhas de gravação mantêm o texto no editor e na cópia local quando disponível.
- A API key web é configuração pública; a autorização está nas regras e na lista de UIDs.

O editor tem `noindex, nofollow`. Artigos válidos atualizam título, descrição, canonical, Open Graph e JSON-LD `BlogPosting`. Artigos ausentes/erros ficam com `noindex`. Como a leitura é feita no cliente, robôs que não executam JavaScript veem apenas o HTML inicial. Pré-renderização para prévias sociais e um sitemap de URLs publicadas continuam sendo melhorias futuras.

## Testes

Veja [tests/README.md](../tests/README.md). A interface é testada com SDKs substituídos por dados locais; as regras são executadas no emulador real, projeto `demo-portfolio-blog`. Nada é enviado ao Firebase de produção.

Referências: [Quill/Delta](https://quilljs.com/docs/delta), [login Google no Firebase](https://firebase.google.com/docs/auth/web/google-signin), [condições nas regras](https://firebase.google.com/docs/firestore/security/rules-conditions).
