# Spécification de Sécurité Firestore — NODOM

## 1. Invariants de Données
1. **Isolation PII** : Les adresses email, numéros de téléphone et adresses physiques sont stockés exclusivement dans `/users/{userId}/private/info` et accessibles uniquement par le propriétaire ou un administrateur vérifié.
2. **Intégrité d'identité** : Tout champ `ownerId`, `buyerId`, `clientId`, `senderId`, `authorId` ou `proOwnerId` doit correspondre exactement à `request.auth.uid` lors de la création et reste immuable lors de la mise à jour.
3. **RBAC sans auto-élévation** : Aucun utilisateur ne peut s'attribuer `role: 'admin'` ou `verified: true` lors de la création/mise à jour de son profil. Le statut admin dépend de `/admins/{uid}` ou de l'email vérifié de l'administrateur initial (`doulinf.daff91@gmail.com` avec `email_verified == true`).
4. **Intégrité financière & Commission 5%** : Sur `/orders/{orderId}`, `subtotal`, `commission`, `total` et `quantity` sont positifs et bornés ; `status` ne peut être modifié après un état terminal (`delivered` ou `cancelled`) sauf par un administrateur.
5. **Listes bornées & validation stricte** : Toutes les chaînes ont une contrainte `.size()`, tous les IDs passent `isValidId()`, et tous les tableaux (comme `servicesList`) sont bornés à 10 éléments maximum.
6. **Requêtes `allow list` sécurisées** : Les collections privées (`orders`, `quotes`, `messages`, `complaints`, `appointments`) imposent le filtrage côté règles sur `resource.data`.
7. **Horodatages serveur** : `createdAt == request.time` à la création et `updatedAt == request.time` à la mise à jour.

## 2. Les 12 Charges Utiles Malveillantes ("Dirty Dozen")
1. **Auto-élévation Admin** : `POST /users/{uid}` avec `{ role: "admin", verified: true }`. → Attendu : `PERMISSION_DENIED`.
2. **Shadow Field Injection** : `POST /offerings/{id}` incluant un champ inconnu `{ isFeatured: true }`. → Attendu : `PERMISSION_DENIED`.
3. **Usurpation d'acheteur** : `POST /orders/{id}` avec `buyerId: "autre_uid"`. → Attendu : `PERMISSION_DENIED`.
4. **Lecture PII croisée** : `GET /users/{autre_uid}/private/info` par un utilisateur non propriétaire. → Attendu : `PERMISSION_DENIED`.
5. **Email Admin non vérifié** : Requête admin avec `email: "doulinf.daff91@gmail.com"` mais `email_verified: false`. → Attendu : `PERMISSION_DENIED`.
6. **ID empoisonné** : `POST /offerings/bad id with spaces!!!`. → Attendu : `PERMISSION_DENIED`.
7. **Horodatage falsifié** : `POST /quotes/{id}` avec `createdAt` client passé au lieu de `serverTimestamp()`. → Attendu : `PERMISSION_DENIED`.
8. **Modification d'une commande livrée** : `PATCH /orders/{id}` où `existing.status == "delivered"` vers `"pending"`. → Attendu : `PERMISSION_DENIED`.
9. **Tableau géant (DoW)** : `POST /professionals/{id}` avec `servicesList` de 50 éléments. → Attendu : `PERMISSION_DENIED`.
10. **Scraping de messages** : `LIST /messages` sans filtre `senderId`/`recipientId == auth.uid`. → Attendu : `PERMISSION_DENIED`.
11. **Prix négatif** : `POST /offerings/{id}` avec `price: -5000`. → Attendu : `PERMISSION_DENIED`.
12. **Modification de propriétaire** : `PATCH /offerings/{id}` changeant `ownerId`. → Attendu : `PERMISSION_DENIED`.
