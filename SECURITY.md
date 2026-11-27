# Sécurité

## Versions prises en charge

La branche `main` et la dernière version publiée sont maintenues.

## Signaler une vulnérabilité

N’ouvrez **pas** d’issue publique pour une vulnérabilité. Utilisez les
[avis de sécurité GitHub](https://github.com/rouchdi-tech/Argania-export/security/advisories/new)
du dépôt et décrivez :

- la version ou le commit concerné ;
- les étapes de reproduction ;
- l’impact estimé ;
- une proposition de correction, si disponible.

Nous accuserons réception dès que possible et coordonnerons la divulgation.

## Données et secrets

- Le dépôt ne doit contenir aucun secret, jeton, mot de passe ni clé d’API.
- Les variables sensibles se configurent dans l’environnement d’exécution
  (`ARGANIA_TOKEN`, `ALLOWED_ORIGINS`), jamais dans le code source.
- Le projet ne traite que des données **fictives**. N’ajoutez jamais de données
  réelles de douane, de paiement, d’assurance ou de client.

## Périmètre

Ce projet est un démonstrateur pédagogique. Il ne constitue ni un logiciel de
dédouanement, ni un service bancaire, ni un outil de conformité réglementaire.
