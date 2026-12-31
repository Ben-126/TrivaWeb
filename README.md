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

> [!NOTE]
> Site en cours de construction.

## Le film

Tout part d'une question que tout le monde s'est déjà posée : **« Pourquoi le ciel est bleu ? »**

Derrière elle se dresse une porte haute comme un immeuble. Derrière la porte, il y a le web : ses sites, ses pubs, ses pop-ups et ses 847 cookies à accepter. Une petite loupe bleue va devoir y mettre de l'ordre.

**Chercher. Trier. Répondre.** La suite se découvre en défilant.

## Après le film

- **Essaie Triva dans la page** : son écran réagit quand on le touche, avec des réponses préparées.
- **« Où va ta question ? »** : ce qui reste sur l'appareil et ce qui en sort, selon l'IA choisie.
- **« Partout chez elle. »** : Triva dans la Dynamic Island, Siri, les widgets, Spotlight, Handoff et la barre des menus du Mac.
- **« Pourquoi Triva existe ? »** : l'histoire de l'app, écrite par Ben, pas par une IA.

## Triva, c'est quoi ?

Une app de recherche IA pour iPhone, iPad et Mac. Elle cherche sur le web, lit, trie, répond, et montre ses sources.

- **Pas de compte, pas de pub**, pas de serveur au milieu.
- **Des sources sous les yeux** : des citations numérotées mènent aux pages consultées.
- **Trois moteurs au choix** : Apple Intelligence, un modèle local, ou ta propre clé.
- **Même sans Internet**, elle répond, et prévient alors que c'est sans source.

L'app n'est pas encore sur l'App Store, mais [son code est public](https://github.com/Ben-126/Triva).

## Pour les devs

| Outil | Pour quoi faire |
|---|---|
| [Three.js](https://threejs.org) | la 3D, dont le verre de la loupe |
| [GSAP et ScrollTrigger](https://gsap.com) | le film qui suit le défilement |
| [Sculta](https://github.com/wrong-nebula/sculta) | les modèles 3D, écrits en code |
| [Vite](https://vite.dev) et TypeScript | le développement et la version publiée |
| [Vercel](https://vercel.com) | l'hébergement |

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

```
src/       le code du site
modeles/   les modèles 3D, version modifiable
public/    les fichiers servis tels quels : icônes, modèles 3D prêts à l'emploi
```

## Licence

Le code écrit pour ce site est sous [licence MIT](LICENSE). Elle ne couvre ni le nom et le logo Triva, ni GSAP, ni les textes, photos et vidéos d'autres auteurs : tout est détaillé dans [Crédits et licences](https://trivaweb.vercel.app/credits/).

---

<p align="center">Fait par Ben.</p>
