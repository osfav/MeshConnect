;; MeshConnect Bandwidth Token Contract
;; Clarity v2
;; Implements minting, burning, transferring, staking, and bandwidth reward distribution

(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INSUFFICIENT-BALANCE u101)
(define-constant ERR-INSUFFICIENT-STAKE u102)
(define-constant ERR-MAX-SUPPLY-REACHED u103)
(define-constant ERR-PAUSED u104)
(define-constant ERR-ZERO-ADDRESS u105)
(define-constant ERR-INVALID-AMOUNT u106)
(define-constant ERR-REWARD-CYCLE-NOT-ENDED u107)
(define-constant ERR-NO-REWARDS-AVAILABLE u108)

;; Token metadata
(define-constant TOKEN-NAME "MeshConnect Token")
(define-constant TOKEN-SYMBOL "MCT")
(define-constant TOKEN-DECIMALS u6)
(define-constant MAX-SUPPLY u1000000000) ;; 1B tokens (decimals accounted separately)
(define-constant REWARD-CYCLE-BLOCKS u1440) ;; Approx 1 day at 1 block/min

;; Admin and contract state
(define-data-var admin principal tx-sender)
(define-data-var paused bool false)
(define-data-var total-supply uint u0)
(define-data-var reward-cycle-start uint u0)
(define-data-var total-rewards-distributed uint u0)

;; Balances, stakes, and rewards
(define-map balances principal uint)
(define-map staked-balances principal uint)
(define-map reward-claims principal uint)
(define-map reward-cycles principal uint)

;; Private helper: is-admin
(define-private (is-admin)
  (is-eq tx-sender (var-get admin))
)

;; Private helper: ensure not paused
(define-private (ensure-not-paused)
  (asserts! (not (var-get paused)) (err ERR-PAUSED))
)

;; Private helper: check valid amount
(define-private (is-valid-amount (amount uint))
  (and (> amount u0) (<= amount MAX-SUPPLY))
)

;; Private helper: check reward cycle
(define-private (is-reward-cycle-ended)
  (>= block-height (+ (var-get reward-cycle-start) REWARD-CYCLE-BLOCKS))
)

;; Transfer admin rights
(define-public (transfer-admin (new-admin principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq new-admin 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (var-set admin new-admin)
    (ok true)
  )
)

;; Pause/unpause the contract
(define-public (set-paused (pause bool))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set paused pause)
    (ok pause)
  )
)

;; Mint new tokens (admin only)
(define-public (mint (recipient principal) (amount uint))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq recipient 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (asserts! (is-valid-amount amount) (err ERR-INVALID-AMOUNT))
    (let ((new-supply (+ (var-get total-supply) amount)))
      (asserts! (<= new-supply MAX-SUPPLY) (err ERR-MAX-SUPPLY-REACHED))
      (map-set balances recipient (+ amount (default-to u0 (map-get? balances recipient))))
      (var-set total-supply new-supply)
      (ok true)
    )
  )
)

;; Burn tokens
(define-public (burn (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (is-valid-amount amount) (err ERR-INVALID-AMOUNT))
    (let ((balance (default-to u0 (map-get? balances tx-sender))))
      (asserts! (>= balance amount) (err ERR-INSUFFICIENT-BALANCE))
      (map-set balances tx-sender (- balance amount))
      (var-set total-supply (- (var-get total-supply) amount))
      (ok true)
    )
  )
)

;; Transfer tokens
(define-public (transfer (recipient principal) (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-eq recipient 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (asserts! (is-valid-amount amount) (err ERR-INVALID-AMOUNT))
    (let ((sender-balance (default-to u0 (map-get? balances tx-sender))))
      (asserts! (>= sender-balance amount) (err ERR-INSUFFICIENT-BALANCE))
      (map-set balances tx-sender (- sender-balance amount))
      (map-set balances recipient (+ amount (default-to u0 (map-get? balances recipient))))
      (ok true)
    )
  )
)

;; Stake tokens for rewards
(define-public (stake (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (is-valid-amount amount) (err ERR-INVALID-AMOUNT))
    (let ((balance (default-to u0 (map-get? balances tx-sender))))
      (asserts! (>= balance amount) (err ERR-INSUFFICIENT-BALANCE))
      (map-set balances tx-sender (- balance amount))
      (map-set staked-balances tx-sender (+ amount (default-to u0 (map-get? staked-balances tx-sender))))
      (ok true)
    )
  )
)

;; Unstake tokens
(define-public (unstake (amount uint))
  (begin
    (ensure-not-paused)
    (asserts! (is-valid-amount amount) (err ERR-INVALID-AMOUNT))
    (let ((stake-balance (default-to u0 (map-get? staked-balances tx-sender))))
      (asserts! (>= stake-balance amount) (err ERR-INSUFFICIENT-STAKE))
      (map-set staked-balances tx-sender (- stake-balance amount))
      (map-set balances tx-sender (+ amount (default-to u0 (map-get? balances tx-sender))))
      (ok true)
    )
  )
)

;; Claim bandwidth rewards
(define-public (claim-rewards)
  (begin
    (ensure-not-paused)
    (asserts! (is-reward-cycle-ended) (err ERR-REWARD-CYCLE-NOT-ENDED))
    (let ((staked-amount (default-to u0 (map-get? staked-balances tx-sender)))
          (last-claim-cycle (default-to u0 (map-get? reward-cycles tx-sender))))
      (asserts! (> staked-amount u0) (err ERR-NO-REWARDS-AVAILABLE))
      (let ((reward-amount (/ (* staked-amount u10) u100)) ;; 10% of staked amount as reward
            (new-balance (+ (default-to u0 (map-get? balances tx-sender)) reward-amount)))
        (map-set balances tx-sender new-balance)
        (map-set reward-cycles tx-sender block-height)
        (var-set total-rewards-distributed (+ (var-get total-rewards-distributed) reward-amount))
        (ok reward-amount)
      )
    )
  )
)

;; Admin: Start new reward cycle
(define-public (start-reward-cycle)
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set reward-cycle-start block-height)
    (ok true)
  )
)

;; Read-only: Get balance
(define-read-only (get-balance (account principal))
  (ok (default-to u0 (map-get? balances account)))
)

;; Read-only: Get staked balance
(define-read-only (get-staked (account principal))
  (ok (default-to u0 (map-get? staked-balances account)))
)

;; Read-only: Get total supply
(define-read-only (get-total-supply)
  (ok (var-get total-supply))
)

;; Read-only: Get admin
(define-read-only (get-admin)
  (ok (var-get admin))
)

;; Read-only: Check if paused
(define-read-only (is-paused)
  (ok (var-get paused))
)

;; Read-only: Get reward cycle start
(define-read-only (get-reward-cycle-start)
  (ok (var-get reward-cycle-start))
)

;; Read-only: Get total rewards distributed
(define-read-only (get-total-rewards-distributed)
  (ok (var-get total-rewards-distributed))
)