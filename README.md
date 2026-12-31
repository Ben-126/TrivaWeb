<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/logo-sombre.png" />
    <img src=".github/logo-clair.png" alt="Triva" width="344" />
  </picture>
</p>

<h3 align="center">Une question. Une loupe. Une porte immense.</h3>

<p align="center">
  Le site de <a href="https://github.com/Ben-126/Triva">Triva</a>, raconté comme un film qui avance quand on défile.
</p>

<p align="center">
  <a href="https://trivaweb.vercel.app"><b>Voir le site</b></a> ·
  <a href="https://github.com/Ben-126/Triva"><b>Voir le code de l'app</b></a>
</p>

> [!WARNING]
> **En cours de construction : le site n'est pas fini.** La version en ligne est mise à jour au fil du travail. Elle peut être incomplète, et tout peut encore changer.

## Le film

Tout part d'une question que tout le monde s'est déjà posée : **« Pourquoi le ciel est bleu ? »**

Derrière elle se dresse une porte haute comme un immeuble. Derrière la porte, il y a le web : ses sites, ses pubs, ses pop-ups et ses 847 cookies à accepter. Une petite loupe bleue va devoir y mettre de l'ordre.

**Chercher. Trier. Répondre.** La suite se découvre en défilant.

## Après le film

- **L'app à toucher** : l'écran de Triva refait dans la page, avec des réponses préparées.
- **« Où va ta question ? »** : ce qui part, et chez qui, pour chacun des trois moteurs.
- **La clé qui voyage** : elle ouvre l'iPhone, l'iPad, puis le Mac, avec la même conversation partout.
- **« Partout chez elle. »** : six moments sur l'iPhone, l'iPad et le Mac, joués tout seuls : Dynamic Island, Siri, widget, Spotlight, Handoff et barre des menus. Une fois la partie vue, on touche un mot pour revoir un moment.
- **« Pourquoi Triva existe ? »** : l'histoire de Ben, présentée comme une réponse de Triva. Écrite par Ben, pas par une IA.

## Triva, c'est quoi ?

Une app de recherche IA pour iPhone, iPad et Mac. Elle cherche sur le web, lit, trie, répond, et montre ses sources.

- **Pas de compte, pas de pub**, pas de serveur au milieu.
- **Des sources sous les yeux** : des citations numérotées mènent aux pages consultées.
- **Trois moteurs au choix** : Apple Intelligence, un modèle local, ou ta propre clé.
- **Même sans Internet**, elle répond, et prévient alors que c'est sans source.

L'app n'est pas encore disponible : elle arrivera plus tard sur l'App Store. En attendant, [son code est public](https://github.com/Ben-126/Triva).

## Où en est le site

- [x] Scénario, storyboard et textes
- [x] Base technique et modèle 3D de la loupe
- [x] Test technique : la loupe en verre et la porte
- [x] Le film en entier, en brouillon, au bon rythme
- [x] La suite de la page, en brouillon
- [x] Les scènes finales et l'app à toucher
- [x] Finitions : téléphone, animations réduites, vitesse de chargement
- [x] « Partout chez elle. » : Triva dans l'iPhone, l'iPad et le Mac
- [ ] Sortie

## Fabriqué avec

| Outil | Pour quoi faire |
|---|---|
| [Three.js](https://threejs.org) | la 3D, dont le verre de la loupe |
| [GSAP et ScrollTrigger](https://gsap.com) | le film qui suit le défilement |
| [Sculta](https://github.com/wrong-nebula/sculta) | les modèles 3D de la loupe, de la serrure et de l'iPhone, écrits en code |
| [Vite](https://vite.dev) et TypeScript | le développement et la version publiée |
| [Vercel](https://vercel.com) | l'hébergement |

## Lancer le site chez toi

Il faut Node.js 26.

```sh
git clone https://github.com/Ben-126/TrivaWeb.git
cd TrivaWeb
npm install
npm run dev
```

| Commande | Effet |
|---|---|
| `npm run dev` | lance le site sur ton ordinateur |
| `npm run build` | prépare la version à publier, dans `dist/` |
| `npm run modeles` | régénère les modèles 3D depuis `modeles/` (facultatif, demande Sculta) |

## Les dossiers

```
src/       le code du site
modeles/   les modèles 3D, version modifiable
public/    les fichiers servis tels quels : icônes, modèles 3D prêts à l'emploi
```

## Licence

Le code écrit pour ce site est sous [licence MIT](LICENSE). Elle ne couvre ni le nom et le logo Triva, ni GSAP, ni les textes, photos et vidéos d'autres auteurs : tout est détaillé dans [Crédits et licences](https://trivaweb.vercel.app/credits/).

---

<p align="center">Fait par Ben.</p>
