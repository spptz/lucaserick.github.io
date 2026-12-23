<p align="center">
  <a href="https://spptz.github.io/lucaserick.github.io/">
    <img src="img/og-image.png" width="100%" alt="Preview do portfólio de Lucas Erick" />
  </a>
</p>

<h1 align="center">Lucas Erick | Portfólio</h1>

<p align="center">
  Portfólio pessoal com o <b>menu lateral fixo</b>, tipografia grande e um "L" cursivo desenhado em linhas animadas.
</p>

<p align="center">
  <a href="https://spptz.github.io/lucaserick.github.io/"><img src="https://img.shields.io/badge/Ver_o_site-0F1222?style=for-the-badge&logo=googlechrome&logoColor=4CE6F2" /></a>
  <img src="https://img.shields.io/badge/HTML5-0F1222?style=for-the-badge&logo=html5&logoColor=B98AFF" />
  <img src="https://img.shields.io/badge/CSS3-0F1222?style=for-the-badge&logo=css&logoColor=4CE6F2" />
  <img src="https://img.shields.io/badge/JavaScript-0F1222?style=for-the-badge&logo=javascript&logoColor=B98AFF" />
</p>

---

## Sobre o projeto

Site estático feito com **HTML, CSS e JavaScript puro**, sem framework, sem build e sem dependências externas. A exceção é o mundo 3D, que usa three.js e cannon-es hospedados no próprio repositório. Ele reúne minha trajetória, competências e projetos em uma página só, publicada pelo GitHub Pages.

O fundo é neutro e a cor fica para o que importa: violeta é a identidade da marca e ciano é a ação. As duas cores formam o logo: um **L** de Lucas em duas camadas (`img/logo.svg`), que também é a primeira letra do nome no título. O menu fica fixo à esquerda no desktop e vira uma barra no topo em telas menores.

## Destaques

- **Menu lateral**: acompanha a leitura e destaca a seção ativa.
- **Entradas suaves**: os blocos aparecem conforme a rolagem.
- **Mundo 3D** (`/mundo`): uma versão jogável do portfólio. Você dirige um carro de F1 de desenho animado por uma ilha que vai da noite ao dia, com pontes, farol, boliche, TNT, café, 12 conquistas e uma pista com corrida contra o relógio e fantasma da melhor volta. Tem menu, mapa, som sintetizado e três níveis de qualidade. Funciona com teclado, toque e controle de videogame. No celular a tela fica livre: um anel no chão em volta do carro mostra para onde o dedo aponta (atrás dele, dá ré), um toque no carro pula e um segundo dedo liga o turbo.
- **6 idiomas**: português, inglês, espanhol, francês, alemão e italiano. O idioma do aparelho é detectado automaticamente e pode ser trocado no menu.
- **Carrossel de projetos**: do mais novo para o mais antigo, com navegação por botões e por toque.
- **Arte em canvas no hero**: uma única fita de linhas finas que desenha um "L" e reage ao movimento do mouse.
- **Acessibilidade**: respeita `prefers-reduced-motion`, usa HTML semântico e traduz também os `aria-labels`.
- **Responsivo**: layout ajustado para desktop, tablet e celular, com menu mobile.
- **Performance**: fontes hospedadas localmente (Archivo, IBM Plex Sans, Martian Mono e Covered By Your Grace), imagens em WebP e carregamento *lazy*.
- **Compartilhamento**: metatags Open Graph com imagem de preview para LinkedIn, WhatsApp etc.

## Estrutura

```
├── index.html      # conteúdo da página (em português)
├── css/
│   └── style.css   # estilos, tema e responsividade
├── js/
│   ├── script.js   # menu, animações de entrada, carrossel e arte do hero
│   └── i18n.js     # traduções e troca de idioma
├── mundo/          # versão 3D (three.js + cannon-es, já incluídos em vendor/)
│   ├── index.html      # fichas de cada área, menu e mapa
│   ├── mundo.css       # interface por cima da cena
│   ├── mundo.js        # montagem, câmera e o que acontece a cada quadro
│   ├── mapa.js         # forma da ilha, caminhos, pontes e pista
│   ├── terreno.js      # chão, água, grama, marcas de pneu e o anel da entrada
│   ├── cenario.js      # árvores, pedras, lampiões, cercas e folhas
│   ├── construcoes.js  # pontes, quiosque, tendas, farol, píer e barco
│   ├── ceu.js          # luz e passagem do dia
│   ├── pista.js        # asfalto, obstáculos, corrida e recordes
│   ├── diversao.js     # caixotes, TNT, boliche e café
│   ├── areas.js        # nome, projetos, experiência, competências, educação e contato
│   ├── carro.js        # modelo, piloto e física do carro
│   ├── pintura.js      # pintura do carro, capacete e macacão do piloto
│   ├── controles.js    # teclado, toque, mouse e controle de videogame
│   ├── direcional.js   # o anel no chão que dirige o carro no celular
│   ├── pontos.js       # rótulos de interação
│   ├── rastros.js      # turbo, poeira, explosões e vento
│   ├── som.js          # motor, batidas, ambiente e música, tudo sintetizado
│   ├── efeitos.js      # brilho e desfoque (qualidade alta)
│   ├── menu.js         # menu, opções, conquistas e mapa
│   ├── textos.js       # traduções do mundo 3D
│   ├── estado.js       # recados entre as partes e o que fica salvo no aparelho
│   ├── base.js         # materiais e ajudantes de modelagem
│   ├── fisica.js       # colisões e objetos soltos
│   ├── letras.js       # contornos das letras do nome
│   ├── fotos/          # imagens do menu
│   └── vendor/         # bibliotecas e licenças
├── fonts/          # fontes locais (.woff2)
└── img/            # foto, logo, previews dos projetos e imagem de compartilhamento
```

## Rodando localmente

Não precisa instalar nada. Clone o repositório e abra o `index.html` no navegador (o mundo 3D precisa do servidor local descrito abaixo):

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

<sub>Feito com <code>💜</code> no Brasil 🇧🇷</sub>
