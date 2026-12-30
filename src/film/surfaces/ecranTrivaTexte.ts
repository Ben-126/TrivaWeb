/** Mise en page de la réponse : calculée une fois sur le texte entier, puis dévoilée sans rien bouger. */
import { REPONSE } from '../contenu';
import { ecrire, mesurer, police, type Contexte, type Rect, type TexteDessine } from './commun';

export const CORPS = { fonte: police(17), couleur: '#ffffff', interligne: 22 } as const;
export const CITATION = { fonte: police(13, 500), couleur: '#0a84ff', interligne: 22 } as const;
/** La citation descend un peu sous la ligne, comme dans l'app. */
export const DESCENTE_CITATION = 0.8;

interface Fragment {
  readonly texte: string;
  readonly x: number;
  readonly ligne: number;
  readonly phrase: number;
  readonly citation: boolean;
  /** Rang du premier caractère dans la réponse entière. */
  readonly debut: number;
}

export interface MiseEnPageReponse {
  readonly fragments: readonly Fragment[];
  readonly lignes: number;
  readonly caracteres: number;
  /** Pour chaque phrase, un rectangle par ligne occupée (sans la citation). */
  readonly phrases: readonly (readonly Rect[])[];
  readonly citations: readonly Rect[];
}

type Morceau = Pick<Fragment, 'texte' | 'phrase' | 'citation'>;

/** Un mot = un ou plusieurs morceaux insécables (le dernier porte la citation et le point). */
function mots(): Morceau[][] {
  return REPONSE.phrases.flatMap((entiere, phrase) => {
    const trouve = /^(.*) (\[\d\])\.$/.exec(entiere);
    if (!trouve) throw new Error(`Phrase sans citation finale : ${entiere}`);
    const [, texte = '', citation = ''] = trouve;
    const liste: Morceau[][] = texte.split(' ').map((mot) => [{ texte: mot, phrase, citation: false }]);
    liste.at(-1)?.push(
      { texte: citation, phrase, citation: true },
      { texte: '.', phrase, citation: false },
    );
    return liste;
  });
}

const styleDe = (m: Morceau) => (m.citation ? CITATION : CORPS);
/** L'espace insécable qui précède [n] a la largeur d'une espace ordinaire du corps : relevé sur la capture. */
const espaceAvantCitation = (ctx: Contexte): number => mesurer(ctx, ' ', CORPS.fonte);

function disposer(ctx: Contexte, largeurMax: number): { fragments: Fragment[]; caracteres: number } {
  const espace = mesurer(ctx, ' ', CORPS.fonte);
  const fragments: Fragment[] = [];
  let x = 0;
  let ligne = 0;
  let debut = 0;
  for (const mot of mots()) {
    const largeurs = mot.map((m) => mesurer(ctx, m.texte, styleDe(m).fonte) + (m.citation ? espaceAvantCitation(ctx) : 0));
    const largeur = largeurs.reduce((a, b) => a + b, 0);
    if (x > 0 && x + espace + largeur > largeurMax) {
      x = 0;
      ligne += 1;
    } else if (x > 0) {
      x += espace;
    }
    mot.forEach((m, i) => {
      // La citation est posée après son espace.
      fragments.push({ ...m, x: m.citation ? x + espaceAvantCitation(ctx) : x, ligne, debut });
      x += largeurs[i] ?? 0;
      debut += m.texte.length;
    });
    debut += 1;
  }
  return { fragments, caracteres: debut - 1 };
}

export function mettreEnPageReponse(ctx: Contexte, x: number, y: number, largeurMax: number): MiseEnPageReponse {
  const { fragments, caracteres } = disposer(ctx, largeurMax);
  const rectDe = (f: Fragment): Rect => ({
    x: x + f.x,
    y: y + f.ligne * CORPS.interligne,
    l: mesurer(ctx, f.texte, styleDe(f).fonte),
    h: CORPS.interligne,
  });
  const phrases = REPONSE.phrases.map((_, phrase) => {
    const parLigne = new Map<number, Rect>();
    for (const f of fragments.filter((g) => g.phrase === phrase && !g.citation)) {
      const r = rectDe(f);
      const deja = parLigne.get(f.ligne);
      parLigne.set(f.ligne, deja ? { ...deja, l: r.x + r.l - deja.x } : r);
    }
    return [...parLigne.values()];
  });
  const citations = fragments.filter((f) => f.citation).map(rectDe);
  const lignes = (fragments.at(-1)?.ligne ?? 0) + 1;
  return { fragments, lignes, caracteres, phrases, citations };
}

export function ecrireReponse(
  ctx: Contexte,
  journal: TexteDessine[],
  page: MiseEnPageReponse,
  origine: { readonly x: number; readonly y: number; readonly largeurMax: number },
  options: { readonly progression: number; readonly citations: boolean },
): void {
  const visibles = Math.round(options.progression * page.caracteres);
  for (const f of page.fragments) {
    if (f.debut >= visibles || (f.citation && !options.citations)) continue;
    const place = {
      x: origine.x + f.x,
      y: origine.y + f.ligne * CORPS.interligne + (f.citation ? DESCENTE_CITATION : 0),
      largeurMax: origine.largeurMax - f.x,
    };
    ecrire(ctx, journal, f.texte.slice(0, visibles - f.debut), styleDe(f), place);
  }
}
