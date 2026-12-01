# Verificações locais

Os dados de exemplo existem somente dentro dos testes; não são importados pela aplicação nem enviados ao Firebase real.

## Navegador

Use Python 3 com `playwright==1.64.1` e um Chromium compatível. A auditoria usa `axe-core@4.14.0`. Instale ferramentas em um ambiente de desenvolvimento separado; a aplicação não exige Node ou build. O editor carrega o Quill local incluído no repositório.

```bash
python3 -m venv /tmp/portfolio-tests
/tmp/portfolio-tests/bin/pip install -r tests/requirements.txt
/tmp/portfolio-tests/bin/playwright install chromium
npm install --prefix /tmp/portfolio-a11y axe-core@4.14.0
python3 -m http.server 4173
```

Em outro terminal:

```bash
/tmp/portfolio-tests/bin/python tests/browser_check.py \
  --base-url http://127.0.0.1:4173 \
  --axe /tmp/portfolio-a11y/node_modules/axe-core/axe.min.js
```

Se já houver Chromium instalado, use `--browser /caminho/para/chrome`. Artefatos e relatório vão para `/tmp/portfolio-blog-qa` (alterável por `--out`). O teste substitui apenas os SDKs remotos por módulos locais: as consultas, paginação, validação, renderização de artigos e navegação são as reais da aplicação.

Cobertura: âncoras sob cabeçalho fixo; foco e fechamento dos quatro detalhes de projeto; vídeo sob demanda; PT/EN e persistência; listagem, filtro e paginação; vazio, erro e nova tentativa; artigo publicado, ausente ou rascunho; slug inválido; HTML/URLs maliciosos; timeout; falha do CDN e recuperação; URLs de capa; texto ampliado a 200% e espaçamento; storage bloqueado; conteúdo sem JavaScript; responsividade de 320 a 1440 px; axe WCAG 2.2 A/AA em desktop, celular e estados principais.

Axe automatizado não equivale a uma avaliação completa com leitores de tela.

## Regras reais no emulador

Requer Java e Firebase CLI. Foi verificado com `firebase-tools@14.24.0` e Java 11, sem autenticação do CLI e sem projeto de produção. Versões mais novas do emulador podem exigir Java 21. Se já houver ferramentas compatíveis, não é necessário reinstalar.

```bash
npm install --prefix /tmp/portfolio-firestore-tests firebase-tools@14.24.0
/tmp/portfolio-firestore-tests/node_modules/.bin/firebase emulators:exec \
  --config blog/firebase.json --only firestore --project demo-portfolio-blog \
  'python3 tests/firestore_rules_check.py'
```

O script recusa hosts fora de localhost. Semeia documentos apenas no emulador, usando o bypass administrativo local, e verifica leitura publicada, negação de rascunhos/coleções privadas, necessidade de filtro e negação de criação, atualização e exclusão para visitantes anônimos e contas sem autorização. Também valida criação/publicação/retirada do ar/exclusão por autor, revogação, esquema e proteção da lista de autores. Nada é publicado ou alterado remotamente.


## Editor visual

Com o mesmo servidor e ambiente Python:

```bash
/tmp/portfolio-tests/bin/python tests/editor_check.py \
  --base-url http://127.0.0.1:4173 \
  --axe /tmp/portfolio-a11y/node_modules/axe-core/axe.min.js
```

O teste usa o Quill real do repositório e substitui os SDKs de Auth/Firestore por módulos locais. Testa escrita e negrito; colagem de imagem, GIF e YouTube; inserção/edição de vídeo e legendas; rejeição de URL executável; prévia e leitura com o mesmo conteúdo; download do rascunho; login/autorização; salvar/publicar/atualizar/retirar do ar; falha de escrita; colisão de slug; revisão conflitante; recuperação após recarregar; PT/EN; storage bloqueado; telas de 320 a 1440 px; axe em estados do editor e do artigo. O pequeno vídeo em `fixtures/media-test.webm` foi gerado só para QA, sem áudio ou conteúdo de projetos, e nunca é usado pela aplicação.

Artefatos: `/tmp/portfolio-editor-qa`. Os testes de interface não comprovam a configuração do projeto Firebase real; a autorização é verificada separadamente pelas regras executadas no emulador.
