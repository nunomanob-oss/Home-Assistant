// Geometria em metros. x cresce para este, y para sul. O observador está a sudeste.
const EPS = 1e-6;

export function area(p) {
  const soma = p.reduce((s, [x, y], i) => {
    const [x2, y2] = p[(i + 1) % p.length];
    return s + x * y2 - x2 * y;
  }, 0);
  return Math.abs(soma) / 2;
}

export function contemPonto(p, [x, y]) {
  let dentro = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/** Converte 'ret', 'circulo' ou 'poligono' numa lista de vértices com sentido horário no ecrã. */
export function volumeParaPoligono({ ret, circulo, poligono }) {
  if (ret) {
    const [x0, y0, x1, y1] = ret;
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  }
  if (circulo) {
    const [cx, cy, r] = circulo;
    const lados = 32;
    return Array.from({ length: lados }, (_, i) => {
      const a = (2 * Math.PI * i) / lados;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
  }
  if (poligono) return poligono;
  throw new Error("Volume sem forma: falta 'ret', 'circulo' ou 'poligono'");
}

/** Arestas com a normal para fora. Exige vértices no sentido usado em todo o ficheiro. */
export function arestas(p) {
  return p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, b, n: [(b[1] - a[1]) / l, (a[0] - b[0]) / l] };
  });
}

/** Normal (a apontar de `a` para `b`) de cada reta que separa dois polígonos convexos. */
function* retasSeparadoras(a, b) {
  for (const [p, outro, sinal] of [[a, b, 1], [b, a, -1]]) {
    for (const { a: v, n } of arestas(p)) {
      const fora = outro.every((q) => (q[0] - v[0]) * n[0] + (q[1] - v[1]) * n[1] >= -EPS);
      if (fora) yield [n[0] * sinal, n[1] * sinal];
    }
  }
}

export function separados(a, b) {
  return !retasSeparadoras(a, b).next().done;
}

/**
 * Ordem de pintura entre dois polígonos convexos disjuntos:
 * -1 se `a` está atrás de `b`, 1 se está à frente, 0 se não se tapam.
 */
export function profundidade(a, b) {
  const [linha] = retasSeparadoras(a, b);
  if (!linha) throw new Error("Volumes sobrepostos");
  const faixa = (p) => {
    const xs = p.map(([x, y]) => x - y); // posição horizontal no ecrã
    return [Math.min(...xs), Math.max(...xs)];
  };
  const [a0, a1] = faixa(a);
  const [b0, b1] = faixa(b);
  if (a1 <= b0 + EPS || b1 <= a0 + EPS) return 0;
  // Se há sobreposição no ecrã, qualquer reta separadora dá a mesma ordem.
  return linha[0] + linha[1] > 0 ? -1 : 1; // o observador olha a partir de (+x, +y)
}
