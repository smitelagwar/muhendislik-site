/**
 * Cümle içi serbest kelime aralığı seçimi için saf 2B uzamsal geometri motoru.
 * DOM'a bağımlı değildir; çok satırlı, ortalanmış, boşluklu veya kenar boşluğuna taşan
 * parmak/fare sürüklemelerini deterministik olarak hedef kelime indeksine çözümler.
 */

export interface TokenBox {
  wordIndex: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface VisualTextLine {
  top: number;
  bottom: number;
  midY: number;
  left: number;
  right: number;
  tokens: TokenBox[];
}

/**
 * Satır üstüne/altına taşma eşikleri (px):
 * - Kullanıcı son satırın hemen altında (<= 14 px) yatay gezerken hâlâ son satırdaki
 *   kelimeleri tek tek seçebilir (başparmak ofseti konforu).
 * - Son satırın > 14 px altına indiğinde tüm cümleyi son kelimeye kadar tek hamlede seçer.
 * - İlk satırın > 14 px üstüne çıktığında tüm cümleyi ilk kelimeye (0) kadar seçer.
 */
export const LINE_OVERSHOOT_SNAP_PX = 14;

/**
 * Boşluk/tırnak/noktalama üstüne basıldığında en yakın kelimeye yapışma yarıçapı (px).
 */
export const START_WORD_SNAP_PX = 18;

/**
 * Token dikdörtgenlerini görsel satırlara (üstten alta, satır içi soldan sağa) gruplar.
 * Farklı satır yüksekliklerine ve inline `<mark>` sarmalayıcılarına karşı dayanıklıdır.
 */
export function groupTokenRectsIntoLines(
  rects: readonly TokenBox[]
): VisualTextLine[] {
  if (rects.length === 0) return [];

  const valid = rects
    .filter(
      (r) =>
        Number.isFinite(r.wordIndex) &&
        r.wordIndex >= 0 &&
        r.right > r.left &&
        r.bottom > r.top
    )
    .slice()
    .sort((a, b) => a.wordIndex - b.wordIndex);

  if (valid.length === 0) return [];

  const lines: VisualTextLine[] = [];

  for (const box of valid) {
    const boxMidY = (box.top + box.bottom) / 2;
    const boxHeight = box.bottom - box.top;

    let targetLine: VisualTextLine | null = null;
    for (const line of lines) {
      const lineHeight = line.bottom - line.top;
      const verticalOverlap =
        Math.min(line.bottom, box.bottom) - Math.max(line.top, box.top);
      const minHeight = Math.max(1, Math.min(lineHeight, boxHeight));
      const sameRowByOverlap = verticalOverlap >= minHeight * 0.35;
      const sameRowByCenter =
        Math.abs(boxMidY - line.midY) <= minHeight * 0.55;

      if (sameRowByOverlap || sameRowByCenter) {
        targetLine = line;
        break;
      }
    }

    if (!targetLine) {
      lines.push({
        top: box.top,
        bottom: box.bottom,
        midY: boxMidY,
        left: box.left,
        right: box.right,
        tokens: [box],
      });
    } else {
      targetLine.tokens.push(box);
      targetLine.top = Math.min(targetLine.top, box.top);
      targetLine.bottom = Math.max(targetLine.bottom, box.bottom);
      targetLine.midY = (targetLine.top + targetLine.bottom) / 2;
      targetLine.left = Math.min(targetLine.left, box.left);
      targetLine.right = Math.max(targetLine.right, box.right);
    }
  }

  lines.sort((a, b) => a.midY - b.midY);
  for (const line of lines) {
    line.tokens.sort((a, b) => a.left - b.left || a.wordIndex - b.wordIndex);
  }

  return lines;
}

function resolveWordOnLine(line: VisualTextLine, clientX: number): number {
  const { tokens } = line;
  if (tokens.length === 1) return tokens[0].wordIndex;

  if (clientX <= tokens[0].left) {
    return tokens[0].wordIndex;
  }
  const last = tokens[tokens.length - 1];
  if (clientX >= last.right) {
    return last.wordIndex;
  }

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (clientX >= tok.left && clientX <= tok.right) {
      return tok.wordIndex;
    }
    const next = tokens[i + 1];
    if (next && clientX > tok.right && clientX < next.left) {
      const midGap = (tok.right + next.left) / 2;
      return clientX <= midGap ? tok.wordIndex : next.wordIndex;
    }
  }

  // Fallback: yatay merkeze en yakın kelime
  let best = tokens[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const tok of tokens) {
    const midX = (tok.left + tok.right) / 2;
    const dist = Math.abs(clientX - midX);
    if (dist < bestDist) {
      bestDist = dist;
      best = tok;
    }
  }
  return best.wordIndex;
}

export interface ResolveWordPointOptions {
  /** Satır üstü/altı tam-cümle yakalama eşiği (px, varsayılan 14) */
  overshootSnapPx?: number;
}

/**
 * Herhangi bir ekran koordinatını `(clientX, clientY)` cümledeki en doğal hedef
 * kelime indeksine çözümler:
 * - İlk satırın belirgin biçimde üstündeyse -> ilk kelime (`0`).
 * - Son satırın belirgin biçimde altındaysa -> son kelime (`lastWordIndex`).
 * - Satırlar arası dikey boşlukta -> orta çizgiden en yakın satır.
 * - Satırın sol/sağ boşluğunda -> o satırın ilk/son kelimesi.
 * - İki kelime arasındaki boşlukta -> orta noktadan en yakın kelime.
 */
export function resolveWordIndexAtPoint(
  lines: readonly VisualTextLine[],
  clientX: number,
  clientY: number,
  options?: ResolveWordPointOptions
): number | null {
  if (lines.length === 0) return null;

  const snapPx = options?.overshootSnapPx ?? LINE_OVERSHOOT_SNAP_PX;
  const firstLine = lines[0];
  const lastLine = lines[lines.length - 1];

  // 1) İlk satırın belirgin biçimde üstüne çıkıldı: cümle başına kilitle
  if (clientY < firstLine.top - snapPx) {
    return firstLine.tokens[0].wordIndex;
  }

  // 2) Son satırın belirgin biçimde altına inildi: cümle sonuna kilitle (komple cümle seçimi)
  if (clientY > lastLine.bottom + snapPx) {
    return lastLine.tokens[lastLine.tokens.length - 1].wordIndex;
  }

  // 3) İlk satırın hemen üst tamponunda veya son satırın hemen alt tamponunda: o satırda yatay izle
  if (clientY <= firstLine.bottom) {
    return resolveWordOnLine(firstLine, clientX);
  }
  if (clientY >= lastLine.top) {
    return resolveWordOnLine(lastLine, clientX);
  }

  // 4) Ara satırlar ve satırlar arası boşluklar: dikey orta noktayla ölü bölge bırakmadan satırı seç
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (clientY >= line.top && clientY <= line.bottom) {
      return resolveWordOnLine(line, clientX);
    }
    const next = lines[i + 1];
    if (next && clientY > line.bottom && clientY < next.top) {
      const splitY = (line.bottom + next.top) / 2;
      return resolveWordOnLine(clientY <= splitY ? line : next, clientX);
    }
  }

  // En yakın satıra yedek düşüş
  let closestLine = firstLine;
  let bestDy = Number.POSITIVE_INFINITY;
  for (const line of lines) {
    const dy = Math.abs(clientY - line.midY);
    if (dy < bestDy) {
      bestDy = dy;
      closestLine = line;
    }
  }
  return resolveWordOnLine(closestLine, clientX);
}

/**
 * Kullanıcı tırnak işaretine, noktalama işaretine veya iki kelime arasındaki boşluğa
 * basarsa (ör. dar "I" veya "a" kelimesinin hemen yanı) `maxDistancePx` içindeki en yakın
 * kelimeyi bulur.
 */
export function findNearestWordIndexForStart(
  rects: readonly TokenBox[],
  clientX: number,
  clientY: number,
  maxDistancePx: number = START_WORD_SNAP_PX
): number | null {
  if (rects.length === 0) return null;

  let bestIndex: number | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const box of rects) {
    const dx =
      clientX < box.left
        ? box.left - clientX
        : clientX > box.right
          ? clientX - box.right
          : 0;
    const dy =
      clientY < box.top
        ? box.top - clientY
        : clientY > box.bottom
          ? clientY - box.bottom
          : 0;
    const dist = Math.hypot(dx, dy);
    if (dist <= maxDistancePx && dist < bestDist) {
      bestDist = dist;
      bestIndex = box.wordIndex;
    }
  }

  return bestIndex;
}

/**
 * Uzun basma süresi dolmadan parmağın kaydırma/swipe niyetiyle hareket edip etmediğini
 * ölçer. Doğal başparmak titremesini iptal etmez, gerçek kaydırmayı anında serbest bırakır.
 */
export function shouldCancelLongPress(
  startX: number,
  startY: number,
  currentX: number,
  currentY: number,
  cancelRadiusPx: number
): boolean {
  return Math.hypot(currentX - startX, currentY - startY) > cancelRadiusPx;
}
