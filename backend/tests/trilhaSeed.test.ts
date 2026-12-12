/*
 * Os gabaritos do currículo inicial precisam bater com o que o Python produz.
 *
 * Exercício com gabarito errado é pior que exercício nenhum: a pessoa resolve
 * certo, o terminal mostra a saída certa, e o sistema diz que ela errou. Como
 * ninguém reexecuta um gabarito à mão depois de escrevê-lo, o teste resolve
 * cada exercício e compara com o que está cadastrado.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

// O runner compila os testes para .tmp/, então __dirname não aponta para o
// código: a raiz do backend é o diretório de onde o npm test é chamado.
const fonte = readFileSync(join(process.cwd(), 'src/utils/trilhaSeed.ts'), 'utf8');

// Uma solução de referência por exercício, escrita de forma independente do
// enunciado: se as duas concordam, o gabarito está certo.
const SOLUCOES: Record<string, string> = {
  'Média das medições': 'm=[6,7,8,9]\nprint(round(sum(m)/len(m),1))',
  'Contagem por classe':
    "r=['boi','ovelha','boi','cavalo','ovelha','boi']\nc={}\nfor x in r: c[x]=c.get(x,0)+1\nfor k in sorted(c): print(f'{k}: {c[k]}')",
  'Filtrar imagens da pasta':
    "a=['foto01.jpg','notas.txt','mapa.png','dados.csv','foto02.jpg']\nfor n in a:\n  if n.endswith(('.jpg','.png')): print(n)",
  'Área da caixa delimitadora': 'c=(120,80,320,180)\nprint((c[2]-c[0])*(c[3]-c[1]))',
  'Limiar na matriz de pixels':
    "i=[[10,200,130],[12,90,255],[180,140,20]]\nfor l in i: print(' '.join('1' if p>128 else '0' for p in l))",
  'Acurácia do modelo':
    "p=['boi','boi','ovelha','boi','ovelha']\nv=['boi','ovelha','ovelha','boi','ovelha']\nprint(f'{sum(1 for a,b in zip(p,v) if a==b)/len(v)*100:.1f}%')",
  'Matriz de confusão simples':
    "p=['boi','boi','ovelha','boi','ovelha']\nv=['boi','ovelha','ovelha','boi','ovelha']\nc='boi'\nprint('VP:',sum(1 for a,b in zip(p,v) if a==c and b==c))\nprint('FP:',sum(1 for a,b in zip(p,v) if a==c and b!=c))\nprint('FN:',sum(1 for a,b in zip(p,v) if a!=c and b==c))",
};

const exercicios = [...fonte.matchAll(
  /\{\s*title: '([^']+)',\s*titleEn:[\s\S]*?expectedOutput: '((?:[^'\\]|\\.)*)',[\s\S]*?hintEn: '[^']*',\s*\}/g,
)].map((m) => ({ titulo: m[1], gabarito: m[2].replace(/\\n/g, '\n') }));

const links = [...fonte.matchAll(/url: '([^']+)'/g)].map((m) => m[1]);

test('todo material de estudo é um endereço http(s)', () => {
  /*
   * O link vai parar num href do portal. Um "javascript:..." aqui executaria
   * no navegador de quem clicasse — e o currículo entra no banco pela subida,
   * sem passar pela recusa que o controlador faz no cadastro pela tela.
   */
  assert.ok(links.length >= 30, `esperava ao menos 30 materiais de estudo, achei ${links.length}`);
  for (const link of links) {
    assert.match(link, /^https?:\/\//, `material de estudo com esquema inesperado: ${link}`);
  }
});

test('o currículo tem um módulo de escrita científica com LaTeX', () => {
  // A escrita é a parte teórica pura da trilha: nenhum exercício de terminal,
  // e por isso ela depende de o material de estudo estar lá.
  assert.ok(fonte.includes("chave: 'escrita'"), 'o módulo de escrita saiu do currículo');
  const doOverleaf = links.filter((l) => l.includes('overleaf.com')).length;
  assert.ok(doOverleaf >= 10, `esperava ao menos 10 materiais de LaTeX, achei ${doOverleaf}`);
});

test('o currículo inicial tem exercícios cadastrados', () => {
  assert.ok(exercicios.length >= 7, `esperava ao menos 7 exercícios, achei ${exercicios.length}`);
});

test('toda solução de referência corresponde a um exercício do currículo', () => {
  const titulos = new Set(exercicios.map((e) => e.titulo));
  for (const titulo of Object.keys(SOLUCOES)) {
    assert.ok(titulos.has(titulo), `a solução "${titulo}" não corresponde a nenhum exercício`);
  }
});

for (const { titulo, gabarito } of exercicios) {
  test(`gabarito confere: ${titulo}`, () => {
    const solucao = SOLUCOES[titulo];
    assert.ok(solucao, `exercício "${titulo}" entrou no currículo sem solução de referência no teste`);
    // -I isola o interpretador: nada do diretório atual entra no import.
    const saida = execFileSync('python3', ['-I', '-c', solucao], { encoding: 'utf8' }).trim();
    assert.equal(saida, gabarito.trim(), `a saída real não bate com o gabarito de "${titulo}"`);
  });
}
