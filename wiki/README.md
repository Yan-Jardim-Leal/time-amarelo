# Wiki do Vigora (fonte)

Estes arquivos são as páginas da [wiki do repositório](https://github.com/Yan-Jardim-Leal/time-amarelo/wiki), no formato do GitHub Wiki (`Home.md`, `_Sidebar.md`, links sem `.md`).

## Publicar na wiki
1. Na aba **Wiki** do repositório, crie a primeira página (qualquer conteúdo) para o GitHub ativar a wiki.
2. Rode, na raiz do repositório:
```bash
git clone https://github.com/Yan-Jardim-Leal/time-amarelo.wiki.git /tmp/wiki
cp wiki/*.md /tmp/wiki/ && rm /tmp/wiki/README.md
cd /tmp/wiki && git add -A && git commit -m "Wiki do Vigora" && git push
```
