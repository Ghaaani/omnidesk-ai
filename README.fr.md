# OmniDesk

[**Ouvrir la démo**](https://ghaaani.github.io/omnidesk-ai/) · [English](README.md) · [Code](docs/app.js) · [Test](tests/smoke.py)

Traitez des demandes depuis une boîte de réception commune. Affectez une demande, insérez une réponse en français ou en anglais, modifiez-la puis validez-la localement. Quatre conversations fictives permettent de commencer.

![OmniDesk — aperçu sur ordinateur](docs/preview.webp)

## Réalisé avec

- **Langages :** HTML, CSS et JavaScript pour l’application, Python pour le test navigateur
- **Dans le navigateur :** modules ES, `localStorage`, `<dialog>` natif, Web Audio, presse-papiers et export JSON
- **Tests et hébergement :** Playwright et GitHub Pages
- **Compétences :** conception d’un circuit de support, règles de mots-clés qui s’expliquent, réponses en français et en anglais, confidentialité des exports

Sans framework, sans compilation et sans modèle d’IA distant.

## Prise en main rapide

1. Ouvrez **Guest 104**, choisissez **IT support** et ajoutez une note. **Insert saved reply** propose une réponse en français sur l’accès au compte.
2. Relisez et modifiez le texte. **Approve reply** ajoute la réponse au fil avec un tampon de validation, et **Copy** copie le texte validé. Rien n’est envoyé. **Resolve** clôt la demande. Rouvrez-la pour poursuivre.
3. Avec **New request**, choisissez l’anglais et saisissez « I need my invoice today. ». Pendant la saisie, la fenêtre indique où ira la demande et quels mots l’ont décidé. Ouvrez l’onglet **Urgent**. Corrigez la catégorie à la main si la suggestion est fausse.
4. Téléchargez le JSON avec **Export approved**. Vérifiez que les notes internes, les messages entrants et les brouillons sont absents.

## Fonctionnement

### Circuit de validation

- Chaque exemple reçoit un numéro local. La première règle reconnue détermine la catégorie parmi accès, admission, planning, frais et demandes générales. Seuls les mots entiers comptent et l’opérateur peut corriger la catégorie. Les mots décisifs sont soulignés dans le message. Une règle distincte détecte les urgences. L’opérateur choisit le service.
- Chaque catégorie possède deux réponses types. Le changement de langue s’applique à la prochaine insertion. Une confirmation protège le brouillon existant.
- Seule la validation ajoute le texte à la liste des réponses approuvées. L’export sélectionne le numéro, le canal, la langue et le texte validé. Les données personnelles saisies dans une réponse validée apparaîtraient dans le fichier.
- La clé locale `omnidesk.inbox.1` conserve aussi les notes et les brouillons. **Reset inbox** restaure les exemples d’origine.

## Exécution locale

Clonez le dépôt et servez les fichiers statiques avec Python 3. L’application web ne nécessite ni compilation ni clé API.

```sh
git clone https://github.com/Ghaaani/omnidesk-ai.git
cd omnidesk-ai
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Ouvrez [localhost:8080](http://127.0.0.1:8080/). GitHub Pages utilise `main` → `/docs`.

## Vérification

Le test couvre les suggestions en français, l’affectation, la validation, la clôture puis la réouverture, le rechargement, l’export, le classement d’une facture urgente en anglais et une recherche vide.

Depuis la racine du dépôt, lancez le test dans un second terminal en laissant le serveur actif.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/smoke.py
```

## Périmètre et limites

Cette édition reproduit la relecture des demandes reçues par une passerelle de messagerie. Les suggestions reposent sur des règles et des modèles de texte, sans service d’IA distant ni identifiants. Les canaux sont simulés. Aucun envoi, webhook, traitement vocal, contrôle d’accès ou partage entre appareils. Toute personne utilisant ce navigateur peut lire les notes. Utilisez des données fictives.

## Référence de conception

[Chatwoot · Shared inbox](https://www.chatwoot.com/features/shared-inbox) — la boîte commune et les réponses enregistrées ont inspiré la séparation des brouillons, des notes et des validations.
