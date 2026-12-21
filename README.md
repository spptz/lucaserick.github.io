<p align="center">
  <a href="https://spptz.github.io/lucaserick.github.io/">
    <img src="img/og-image.png" width="100%" alt="Preview do portfólio de Lucas Erick" />
  </a>
</p>

<h1 align="center">Lucas Erick | Portfólio</h1>

<p align="center">
  Portfólio pessoal com o conceito de <b>pipeline de execução</b>: a página funciona como uma automação rodando, e cada seção vira uma etapa concluída conforme você rola.
</p>

<p align="center">
  <a href="https://spptz.github.io/lucaserick.github.io/"><img src="https://img.shields.io/badge/Ver_o_site-0F1222?style=for-the-badge&logo=googlechrome&logoColor=4CE6F2" /></a>
  <img src="https://img.shields.io/badge/HTML5-0F1222?style=for-the-badge&logo=html5&logoColor=B98AFF" />
  <img src="https://img.shields.io/badge/CSS3-0F1222?style=for-the-badge&logo=css&logoColor=4CE6F2" />
  <img src="https://img.shields.io/badge/JavaScript-0F1222?style=for-the-badge&logo=javascript&logoColor=B98AFF" />
</p>

---

## Sobre o projeto

Site estático feito com **HTML, CSS e JavaScript puro**, sem framework, sem build e sem dependências externas. Ele reúne minha trajetória, competências e projetos em uma página só, publicada pelo GitHub Pages.

A linha vertical à esquerda (a *spine*) representa o fluxo de uma automação: ela se preenche com a rolagem e marca cada seção como uma etapa executada. Violeta é a identidade da marca e ciano é a "execução" (o `;` do logo).

## Destaques

- **Pipeline de rolagem**: a spine acompanha a leitura e destaca a seção ativa no menu.
- **6 idiomas**: português, inglês, espanhol, francês, alemão e italiano. O idioma do aparelho é detectado automaticamente e pode ser trocado no menu.
- **Carrossel de projetos**: do mais novo para o mais antigo, com navegação por botões e por toque.
- **Fundo animado em canvas**: pulsos que reagem ao movimento do mouse.
- **Acessibilidade**: respeita `prefers-reduced-motion`, usa HTML semântico e traduz também os `aria-labels`.
- **Responsivo**: layout ajustado para desktop, tablet e celular, com menu mobile.
- **Performance**: fontes hospedadas localmente (IBM Plex Sans e Martian Mono), imagens em WebP e carregamento *lazy*.
- **Compartilhamento**: metatags Open Graph com imagem de preview para LinkedIn, WhatsApp etc.

## Estrutura

```
├── index.html      # conteúdo da página (em português)
├── css/
│   └── style.css   # estilos, tema e responsividade
├── js/
│   ├── script.js   # spine, menu, carrossel, digitação e animação do fundo
│   └── i18n.js     # traduções e troca de idioma
├── fonts/          # fontes locais (.woff2)
└── img/            # foto, logo, previews dos projetos e imagem de compartilhamento
```

## Rodando localmente

Não precisa instalar nada. Clone o repositório e abra o `index.html` no navegador:

```bash
git clone https://github.com/spptz/lucaserick.github.io.git
cd lucaserick.github.io
```

Se preferir um servidor local (recomendado para as fontes carregarem sem bloqueio do navegador):

```bash
npx serve .
# ou
python -m http.server 8000
```

## Projetos em destaque no site

| Projeto | Tipo | Stack |
| --- | --- | --- |
| [Vintém Bank](https://github.com/spptz/vintem-bank) | Full Stack | Java 21, Spring Boot, React, TypeScript, MySQL |
| [ReservasJá](https://github.com/spptz/ReservasJa) | Web App | Java, JavaScript, HTML, CSS |
| [Controle Financeiro](https://github.com/spptz/personal-finance-tracker) | Full Stack | Java, Spring Boot, MySQL, JavaScript |
| [Grand Prix PitStop Manager](https://github.com/spptz/Grand-Prix-Pitstop-Manager) | Desktop | C#, .NET |

## Contato

<p>
  <a href="https://www.linkedin.com/in/lukkstw/"><img src="https://img.shields.io/badge/LinkedIn-0F1222?style=flat-square&logo=linkedin&logoColor=B98AFF" /></a>
  <a href="mailto:lucaserick179@outlook.com"><img src="https://img.shields.io/badge/E--mail-0F1222?style=flat-square&logo=maildotru&logoColor=4CE6F2" /></a>
  <a href="https://github.com/spptz"><img src="https://img.shields.io/badge/GitHub-0F1222?style=flat-square&logo=github&logoColor=E8EAF4" /></a>
</p>

<sub>Feito com <code>;</code> no Brasil 🇧🇷</sub>
