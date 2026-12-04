// Spot choisi depuis la liste des spots : on le passe au formulaire de rapport
// même si le composant est monté plus tard (changement d'onglet).
let target = null

export const setSpotTarget = (spot) => {
  target = spot
}

export const getSpotTarget = () => target

export const consumeSpotTarget = () => {
  const current = target
  target = null
  return current
}
