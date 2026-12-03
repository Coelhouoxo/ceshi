# Virtual wallet, food delivery and gifting

Open a one-to-one chat, then choose **外卖** or **购物** in its plus menu. Purchases are fictional, use the app's existing yuan balance, and do not submit real merchant orders. Delivery distances and tracking are simulated catalog information.

## Wallet

- Card, statement and settings tabs. Six card appearances, separate card balances, default payment card, day-grouped receipts, transaction search, editable notes and delivery addresses.
- Existing total balance is migrated once onto the first existing card. Other existing decorative cards start at zero; the total is preserved.
- Adjust virtual funds through the account settings or the card detail page. Adjustments produce ledger records.
- Six-digit payment PIN: first-use confirmation, salted PBKDF2 verifier, verification on every outgoing payment, and a short lockout after five failures. Changing the PIN requires the current PIN. No real card numbers or bank integrations are collected.
- The PIN verifier, cards, orders and ledger are included in the existing wallet backup.

## Orders

Catalog → restaurant/product → options and quantity → bag → delivery information and gift note → card selection → PIN → receipt and chat card.

Amounts are integer cents. The canonical order and its selected-card debit are stored together in one wallet write. Repeated submission with the same order ID is idempotent. Failed or cancelled authorization does not charge the wallet. Cancellation before dispatch refunds the original card once. Receipt metadata retains the card identity after its removal. Cards with funds or active orders cannot be removed.

Orders link to their ledger entry and vice versa. Persisted timestamps drive simulated tracking across reloads. Unsent chat cards remain in an outbox and are retried when opening commerce. Order snapshots are also included in chat backups.

## AI gifts

The chat prompt advertises the fixed catalog and these commands:

- `[FOOD_GIFT:coffee-oat:1:记得好好吃饭]`
- `[SHOP_GIFT:flowers:1:今天的花送给你]`

Only catalog IDs and quantities from 1 to 5 are accepted, with at most one gift per AI response. AI-funded orders do not debit or credit the user's wallet. They produce incoming order cards with store, price, distance, item details and simulated tracking.

## Validation

Run `node --test tests/commerce-model.test.cjs tests/wallet-native.test.cjs`. No test dependencies are required.

Food/shopping order tabs are scoped to that app and the active chat. The wallet settings provide the single global order list. Reordering requires confirmation before replacing a nonempty bag. Card forms replace their route after saving; external storage events preserve unsaved form inputs. PIN verification rechecks the active verifier inside the wallet write to reject stale authorization after a password update.
