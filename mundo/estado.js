/* Recados entre as partes do mundo e o que fica guardado neste aparelho */
const ears = {};
export function on(name, listener) { (ears[name] = ears[name] || []).push(listener); }
export function tell(name, data) { (ears[name] || []).forEach(listener => listener(data)); }

const PREFIX = 'mundo.';
export const memory = {
    get(key, fallback) {
        try {
            const raw = localStorage.getItem(PREFIX + key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) { return fallback; }
    },
    set(key, value) {
        try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* modo privado */ }
    },
    clear(keys) {
        keys.forEach(key => { try { localStorage.removeItem(PREFIX + key); } catch (e) { /* modo privado */ } });
    }
};

/* Textos no idioma atual; o português está em textos.js */
export const say = key => (window.I18N ? window.I18N.t(key) : key);
