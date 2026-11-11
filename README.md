# João Ricardo — portfólio

Portfólio e blog em HTML, CSS e JavaScript nativos, sem build ou framework.

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000/`. O site deve ser servido por HTTP para carregar módulos JavaScript.

- `/`: portfólio, projetos, ferramentas e apresentação.
- `/blog/`: publicações, categorias e leitura de artigos pelo Firestore.
- `/saep/`, `/radar/`, `/exame/`, `/hub/`: projetos existentes, preservados.

A identidade compartilhada está em `assets/css/tokens.css` e `assets/css/styles.css`. Idioma PT/EN, navegação por âncoras e metadados usam `assets/js/site.js`.

Consulte [configuração e publicação de artigos](blog/README.md), [design system](docs/design-system.md) e [testes locais](tests/README.md). Regras e índices do Firebase foram preparados em arquivos; não são publicados automaticamente.
