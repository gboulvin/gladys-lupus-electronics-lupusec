# Lupus Electronics LUPUSEC

Alarme LUPUSEC : armer, désarmer, capteurs de porte et de mouvement, sirène

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Lupus Electronics LUPUSEC** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse de la centrale** : adresse IP (ou nom) de la centrale LUPUSEC, avec un port facultatif. Donnez-lui une IP fixe dans votre routeur.
- **Utiliser HTTPS** et **Accepter le certificat auto-signé** : seulement si l'interface web de la centrale est en HTTPS.
- **Identifiant** et **Mot de passe** : ceux de l'interface web de la centrale.
- **Intervalle de rafraîchissement** : fréquence de lecture de la centrale (30 s par défaut, 10 s minimum).

Le bouton **Tester la connexion** vérifie l'adresse et l'identifiant. Tout reste sur votre réseau local (accès local uniquement) : aucun compte cloud n'est nécessaire.

## Utilisation

Ouvrez l'onglet Découverte pour ajouter les appareils : la **centrale d'alarme** (interrupteurs _Armée (absence)_ et _Armée (présence)_, et une _Sirène_ en lecture seule), ainsi que chaque **contact de porte/fenêtre** et **détecteur de mouvement** signalé par la centrale. Les autres types de capteurs sont ignorés pour le moment.

Activer _Armée (absence)_ ou _Armée (présence)_ arme la centrale ; désactiver celui qui est actif la désarme. Les états sont rafraîchis à l'intervalle configuré.

Les points d'accès de l'API suivent la bibliothèque communautaire `lupupy` utilisée par Home Assistant ; ils n'ont pas été vérifiés sur chaque modèle de centrale. Signalez tout modèle qui se comporte autrement.

## Scènes et tableaux de bord

**Déclencheurs** : _Mode de l'alarme modifié_ (filtre sur le nouveau mode), _Alarme déclenchée_, _Porte ou fenêtre ouverte_ et _Mouvement détecté_ (filtre sur le capteur). Un événement est émis par transition, détectée à chaque rafraîchissement.

**Actions** : _Armer ou désarmer l'alarme_ (mode : désarmée, armée absence, armée présence ; sortie `mode`) et _Rafraîchir l'état de l'alarme_ (sorties `mode`, `open_sensors`). Une action n'émet pas _Mode de l'alarme modifié_ : une scène ne peut donc pas boucler sur elle-même.

**Widget** _Alarme_ : tuiles d'état en direct, capteurs actifs et boutons armer / désarmer (avec confirmation).

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-lupus-electronics-lupusec/issues).
