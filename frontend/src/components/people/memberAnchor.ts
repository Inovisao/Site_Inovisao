/**
 * Identificador de cada integrante dentro da página de Integrantes, derivado do
 * próprio nome. Serve de âncora ("/pt-br/integrantes#rafael-martins"), então
 * outras páginas conseguem apontar para uma pessoa específica.
 *
 * Descarta títulos acadêmicos e acentos de propósito: o mesmo integrante é
 * "Dr. Juliana Pereira" em inglês e "Dra. Juliana Pereira" em português, e a
 * âncora precisa ser a mesma nos dois idiomas.
 */
export const memberAnchorId = (name: string): string =>
  name
    .replace(/^(?:(?:prof|dr|dra|profa)\.\s*)+/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
