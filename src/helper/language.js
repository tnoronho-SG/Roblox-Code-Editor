// Idioma da resposta que está sendo montada. Cada entrada do ajudante escolhe o idioma antes de começar.
let current = 'pt';
export const setLanguage = language => { current = language === 'en' ? 'en' : 'pt'; };
export const language = () => current;
export const say = (pt, en) => (current === 'pt' ? pt : en);
