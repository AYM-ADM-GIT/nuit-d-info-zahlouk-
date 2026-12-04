// Signale qu'un rapport rempli attend la connexion.
// Le formulaire peut être démonté pendant la connexion (changement de page) :
// on garde donc la charge utile ici, au niveau du module.
let pending = false
let payload = null

export const setPendingSession = (value, data = null) => {
  pending = Boolean(value)
  if (!value) payload = null
  else if (data) payload = data
}

export const hasPendingSession = () => pending

export const getPendingPayload = () => payload

export const clearPendingSession = () => {
  pending = false
  payload = null
}
