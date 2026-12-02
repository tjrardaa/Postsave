# PostSave pour X

Une extension open source pour Firefox, Chrome et Edge. Une flèche apparaît sur les vidéos et photos des publications X. Le téléchargement part en un clic et utilise les réglages habituels du navigateur.

## Installation locale

Décompresse l’archive dans un dossier.

- **Firefox 121 ou ultérieur**. Ouvre `about:debugging#/runtime/this-firefox`, clique sur **Charger un module complémentaire temporaire** et sélectionne `manifest.json`. Firefox retire le module temporaire au redémarrage. Pour une installation permanente sur Firefox standard, il faut une version signée par Mozilla.
- **Chrome 121 ou ultérieur**. Ouvre `chrome://extensions`, active **Mode développeur**, clique sur **Charger l’extension non empaquetée** et sélectionne le dossier décompressé.
- **Edge 121 ou ultérieur**. Suis la même procédure sur `edge://extensions`.

Recharge X si la page était déjà ouverte.

## Médias pris en charge

- MP4 direct. L’extension privilégie le débit annoncé le plus élevé parmi les variantes MP4 que X lui fournit.
- Photos. L’extension demande la version originale au CDN de X et conserve l’extension de l’image.
- HLS à pistes déjà réunies. Les fragments fMP4 sont assemblés en MP4. Les segments MPEG-TS sont assemblés en fichier `.ts`. Une page indique l’avancement pendant la récupération.
- Les directs, les flux chiffrés et les flux avec pistes audio et vidéo séparées ne sont pas pris en charge. La récupération HLS est limitée à 512 Mio.

Pour trouver une vidéo publique, l’extension interroge le service d’intégration de X à partir de l’identifiant de la publication, ou utilise l’adresse publique exposée par le lecteur. X peut modifier sa page ou ce service et certaines publications peuvent ne pas exposer de vidéo téléchargeable.

## Confidentialité

Le navigateur communique uniquement avec les domaines de X utilisés pour afficher la publication ou servir les médias. L’extension n’envoie pas de données à un serveur tiers et ne collecte aucune télémétrie. Télécharge les contenus que tu es autorisé à conserver.

## Licence

MIT. La licence s’applique au code de l’extension.
