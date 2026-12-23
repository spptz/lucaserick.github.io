/* Pinturas do carro e do piloto, desenhadas em canvas. As cores vêm do kart, do
   macacão e do capacete do Lucas: branco, vermelho e preto, com o 17 no amarelo
   e os prédios em azul, cinza e preto. */
import { THREE } from './vendor/libs.js';

export const TONE = { white: '#e6e7ec', blue: '#1b62c4', grey: '#9ba4b0', black: '#17161c', yellow: '#ffd500', red: '#dd2229', wine: '#8e1a22' };
const FONT = 'Archivo, Arial, sans-serif';

function paint(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}
const poly = (g, color, points) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.closePath();
    g.fill();
};

/* Prédios feitos de barras, como na carenagem do kart. (x, base) = canto de baixo */
const CITY = [
    ['black', 2, 0.18, 0.3], ['blue', 4, 0.5, 0.95], ['grey', 2, 0.86, 0.66], ['black', 4, 0.78, 0.36], ['black', 3, 0.32, 0.6],
    ['grey', 2, 0.6, 0.8], ['blue', 4, 1, 0.6], ['grey', 2, 0.42, 0.3], ['black', 2, 0.3, 0.16]
];
/* from e to escolhem um pedaço da cidade */
function city(g, x, base, wide, high, from = 0, to = CITY.length) {
    const part = CITY.slice(from, to);
    const bars = part.reduce((sum, b) => sum + b[1], 0);
    const step = wide / bars;
    let k = 0;
    part.forEach(([color, count, low, top]) => {
        for (let i = 0; i < count; i += 1) {
            const at = u => base - high * (low + (top - low) * u);
            const a = x + k * step;
            const b = a + step * 0.7;
            poly(g, TONE[color], [[a, base], [a, at(i / count)], [b, at((i + 0.66) / count)], [b, base]]);
            k += 1;
        }
    });
}

/* O 17 no amarelo; (x, y) = centro */
function plate(g, x, y, w) {
    const h = w * 0.72;
    g.save();
    g.translate(x, y);
    [[1, TONE.black], [0.93, TONE.yellow]].forEach(([k, color]) => {
        g.fillStyle = color;
        g.beginPath();
        g.roundRect(-w / 2 * k, -h / 2 * k, w * k, h * k, h * 0.26);
        g.fill();
    });
    g.fillStyle = TONE.black;
    g.font = `800 ${h * 0.86}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('17', 0, h * 0.05);
    g.restore();
}

/* Monocoque aberto: esquerda = traseira, direita = bico; no meio a parte de cima,
   em cima o lado esquerdo do carro e embaixo o direito. */
export const tubPaint = () => paint(1024, 768, (g, w, h) => {
    g.fillStyle = TONE.white;
    g.fillRect(0, 0, w, h);
    // friso preto que contorna o bico, como na carenagem do kart
    g.fillStyle = TONE.black;
    g.fillRect(0, 0, w, h * 0.13);
    g.fillRect(0, h * 0.87, w, h * 0.13);
    poly(g, TONE.black, [[w * 0.955, 0], [w, 0], [w, h], [w * 0.955, h]]);
    poly(g, TONE.red, [[w * 0.935, 0], [w * 0.955, 0], [w * 0.955, h], [w * 0.935, h]]);
    // prédios nas duas faces do bico
    g.save();
    g.beginPath();
    g.rect(w * 0.5, h * 0.13, w * 0.43, h * 0.74);
    g.clip();
    city(g, w * 0.56, h * 0.87, w * 0.37, h * 0.2);
    g.translate(w * 0.93, h * 0.13);
    g.rotate(Math.PI);
    city(g, 0, 0, w * 0.37, h * 0.2);
    g.restore();
    // o número, lido de frente
    g.save();
    g.translate(w * 0.83, h * 0.5);
    g.rotate(-Math.PI / 2);
    plate(g, 0, 0, h * 0.18);
    g.restore();
});

/* Lateral do carro. "seen" = 1 para o lado direito e -1 para o esquerdo: a textura
   corre sempre da traseira para a frente, então o lado esquerdo é pintado ao contrário
   para os números saírem no sentido certo. */
export const podPaint = seen => paint(820, 1100, (g, w, h) => {
    g.fillStyle = TONE.white;
    g.fillRect(0, 0, w, h);
    g.fillStyle = TONE.black;
    g.fillRect(0, h * 0.59, w, h * 0.41);
    g.fillStyle = TONE.red;
    g.fillRect(0, h * 0.578, w, h * 0.014);
    // entre as rodas: o número no meio dos prédios
    city(g, w * 0.47, h * 0.578, w * 0.19, h * 0.16, 0, 4);
    city(g, w * 0.84, h * 0.578, w * 0.16, h * 0.16, 5);
    const upright = (x, y, draw) => {
        g.save();
        g.translate(x, y);
        g.scale(seen, 1);
        draw();
        g.restore();
    };
    upright(w * 0.75, h * 0.497, () => plate(g, 0, 0, w * 0.205));
});

/* Nome na asa traseira; at = altura do texto na placa */
export const wingPaint = (tall, high, at) => paint(1024, tall, (g, w, h) => {
    g.fillStyle = TONE.black;
    g.fillRect(0, 0, w, h);
    g.fillStyle = TONE.red;
    g.fillRect(0, h * 0.93, w, h * 0.07);
    g.fillStyle = TONE.white;
    g.font = `italic 800 ${h * high}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('LUCAS ERICK', w * 0.5, h * at, w * 0.84);
});

export const endPaint = logo => paint(256, 372, (g, w, h) => {
    g.fillStyle = TONE.white;
    g.fillRect(0, 0, w, h);
    g.fillStyle = TONE.red;
    g.fillRect(0, h * 0.8, w, h * 0.2);
    if (logo) g.drawImage(logo, w * 0.14, h * 0.14, w * 0.72, w * 0.72);
});

export const flapPaint = () => paint(512, 256, (g, w, h) => {
    g.fillStyle = TONE.white;
    g.fillRect(0, 0, w, h);
    city(g, w * 0.03, h * 0.98, w * 0.94, h * 0.9);
});

/* Capacete aberto: 0° = nuca, 180° = rosto; a altura vai do topo à gola */
export const helmetPaint = () => paint(1440, 720, (g, w, h) => {
    const X = side => a => w / 2 + side * a / 180 * (w / 2);       // a = graus a partir do rosto
    const Y = b => b / 180 * h;
    const shape = (color, list) => [1, -1].forEach(side => poly(g, color, list.map(([a, b]) => [X(side)(a), Y(b)])));
    g.fillStyle = TONE.white;
    g.fillRect(0, 0, w, h);

    // coroa: riscos vermelhos para trás e a entrada de ar no topo
    shape(TONE.wine, [[0, 40], [34, 40], [58, 50], [40, 60], [0, 60]]);
    shape(TONE.red, [[30, 34], [44, 26], [74, 47], [56, 58], [46, 50]]);
    shape(TONE.black, [[22, 30], [34, 24], [40, 28], [28, 36]]);
    shape(TONE.red, [[84, 52], [168, 62], [168, 66], [84, 57]]);
    [92, 100, 108].forEach(a => shape(TONE.white, [[a, 50], [a + 3, 50], [a + 3, 66], [a, 66]]));
    // faixa preta que sai de cima da viseira e desce para a nuca
    shape(TONE.black, [[0, 57], [60, 57], [100, 60], [150, 72], [180, 80], [180, 92], [140, 84], [104, 78], [70, 74], [0, 72]]);
    shape(TONE.red, [[104, 78], [140, 84], [180, 92], [180, 95], [140, 87], [104, 81]]);
    // moldura da viseira
    shape(TONE.black, [[0, 60], [72, 60], [102, 74], [106, 92], [92, 112], [66, 114], [0, 114]]);

    // queixo: bochecha branca, faixa vermelha, preto, cinza e o laranja da nuca
    shape(TONE.black, [[0, 128], [22, 128], [26, 140], [0, 142]]);
    shape(TONE.red, [[34, 112], [58, 112], [44, 152], [18, 152]]);
    shape(TONE.black, [[58, 116], [100, 116], [112, 128], [96, 152], [44, 152]]);
    shape(TONE.white, [[31, 112], [34, 112], [18, 152], [15, 152]]);
    shape('#777f8b', [[98, 116], [150, 104], [142, 120], [156, 122], [138, 152], [96, 152], [112, 128]]);
    shape('#aab1bb', [[112, 120], [140, 112], [130, 124], [144, 126], [128, 142], [112, 142], [120, 128]]);
    shape('#ef5a24', [[150, 100], [180, 96], [180, 150], [140, 150], [158, 122], [145, 120]]);
    shape(TONE.red, [[164, 100], [180, 98], [180, 128], [168, 124]]);
    // base
    shape(TONE.black, [[0, 150], [180, 148], [180, 180], [0, 180]]);
    shape('#c9ccd3', [[70, 151], [180, 149], [180, 152], [70, 154]]);

    // o nome na faixa, no lugar do patrocinador
    [[1, 118], [-1, 118]].forEach(([side, a]) => {
        g.save();
        g.translate(X(side)(a), Y(72));
        g.rotate(side * 0.2);
        g.fillStyle = TONE.white;
        g.font = `italic 800 ${h * 0.058}px ${FONT}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('LUCAS', 0, 0);
        g.restore();
    });
});

/* Viseira espelhada: azul quase preto na frente e azul vivo nas pontas */
export const visorPaint = () => paint(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const glass = g.createLinearGradient(0, 0, w, h * 0.6);
    glass.addColorStop(0.1, '#1f3f9c');
    glass.addColorStop(0.36, '#14235f');
    glass.addColorStop(0.62, '#2a2a86');
    glass.addColorStop(0.9, '#4a2f9a');
    poly(g, glass, [[w * 0.14, 0], [w * 0.86, 0], [w * 0.9, h * 0.94], [w * 0.8, h], [w * 0.2, h], [w * 0.1, h * 0.94]]);
    // reflexo do céu
    g.globalAlpha = 0.75;
    poly(g, '#6fb4ff', [[w * 0.24, h * 0.1], [w * 0.62, h * 0.1], [w * 0.56, h * 0.3], [w * 0.22, h * 0.34]]);
    g.globalAlpha = 0.9;
    poly(g, '#dff2ff', [[w * 0.3, h * 0.13], [w * 0.42, h * 0.13], [w * 0.4, h * 0.22], [w * 0.29, h * 0.24]]);
    g.globalAlpha = 1;
    [false, true].forEach(flip => {
        g.save();
        if (flip) { g.translate(w, 0); g.scale(-1, 1); }
        poly(g, '#0c1024', [[w * 0.2, 0], [w * 0.165, 0], [w * 0.115, h], [w * 0.17, h]]);
        const side = g.createLinearGradient(0, 0, w * 0.16, h);
        side.addColorStop(0, '#46cdfb');
        side.addColorStop(1, '#138fe0');
        poly(g, side, [[w * 0.165, 0], [w * 0.065, h * 0.04], [0, h * 0.48], [w * 0.05, h * 0.96], [w * 0.115, h]]);
        g.fillStyle = '#0b3f7a';
        [[0.05, 0.3], [0.075, 0.42], [0.06, 0.55], [0.085, 0.68], [0.065, 0.8]].forEach(([a, b]) => { g.beginPath(); g.arc(w * a, h * b, 6, 0, 7); g.fill(); });
        g.restore();
    });
});

/* Macacão aberto: as pontas são as costas, o meio é o peito */
export const suitPaint = logo => paint(1024, 512, (g, w, h) => {
    g.fillStyle = TONE.white;
    g.fillRect(0, 0, w, h);
    const band = (color, a, b, top = 0, low = 1) => { g.fillStyle = color; g.fillRect(w * a, h * top, w * (b - a), h * (low - top)); };
    // costas vermelhas com as laterais brancas, flancos pretos
    band(TONE.red, 0, 0.13);
    band(TONE.red, 0.87, 1);
    band(TONE.black, 0.215, 0.3, 0.3);
    band(TONE.black, 0.7, 0.785, 0.3);
    poly(g, TONE.black, [[w * 0.3, h * 0.3], [w * 0.36, 0], [w * 0.375, 0], [w * 0.315, h * 0.5], [w * 0.3, h]]);
    poly(g, TONE.black, [[w * 0.7, h * 0.3], [w * 0.64, 0], [w * 0.625, 0], [w * 0.685, h * 0.5], [w * 0.7, h]]);
    band(TONE.red, 0.36, 0.64, 0.6, 0.66);
    band(TONE.black, 0, 1, 0.86);
    if (logo) g.drawImage(logo, w * 0.45, h * 0.16, w * 0.1, h * 0.34);
    // etiqueta com o nome, dividida pela emenda das costas
    [0, w].forEach(x => {
        g.fillStyle = TONE.white;
        g.fillRect(x - w * 0.095, h * 0.16, w * 0.19, h * 0.2);
        g.fillStyle = TONE.black;
        g.font = `800 ${h * 0.1}px ${FONT}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('LUCAS ERICK', x, h * 0.265, w * 0.175);
    });
});

/* Manga vermelha com um risco preto e marcas brancas, sem nome de marca nenhuma */
export const sleevePaint = () => paint(256, 256, (g, w, h) => {
    g.fillStyle = TONE.red;
    g.fillRect(0, 0, w, h);
    g.fillStyle = TONE.white;
    [[0.08, 0.2, 0.26, 0.09], [0.12, 0.36, 0.18, 0.07], [0.06, 0.52, 0.3, 0.1], [0.12, 0.7, 0.2, 0.08], [0.56, 0.26, 0.26, 0.09], [0.6, 0.45, 0.18, 0.08], [0.54, 0.64, 0.28, 0.09]].forEach(([x, y, a, b]) => g.fillRect(w * x, h * y, w * a, h * b));
    g.fillStyle = TONE.black;
    g.fillRect(w * 0.43, 0, w * 0.06, h);
    g.fillRect(w * 0.93, 0, w * 0.06, h);
});
