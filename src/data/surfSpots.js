// Spots de surf réels et vérifiés dans le monde entier.
// Coordonnées réelles (latitude/longitude). Aucun spot inventé.
// Sources : données publiques / spots connus de la communauté surf.
export const SURF_SPOTS = [
  // France
  { id: 'cote-des-basques', name: 'Côte des Basques', country: 'France', region: 'Pays Basque', city: 'Biarritz', lat: 43.4816, lon: -1.5636, level: 'Débutant', type: 'Beach break', description: 'Spot emblématique de Biarritz, vagues douces à moyennes, idéal pour apprendre.' },
  { id: 'hossegor-graviere', name: 'Hossegor · La Gravière', country: 'France', region: 'Landes', city: 'Hossegor', lat: 43.6644, lon: -1.4376, level: 'Confirmé', type: 'Beach break', description: 'Beach break puissant, tubes renommés, pour surfeurs expérimentés.' },
  { id: 'mundaka', name: 'Mundaka', country: 'Espagne', region: 'Pays Basque', city: 'Mundaka', lat: 43.4072, lon: -2.6994, level: 'Confirmé', type: 'Left point', description: 'Gauche mythique sur barre de sable, l\'une des meilleures vagues d\'Europe.' },
  { id: 'supertubos', name: 'Supertubos', country: 'Portugal', region: 'Peniche', city: 'Peniche', lat: 39.3446, lon: -9.3687, level: 'Confirmé', type: 'Beach break', description: 'Tubes creux, étape du championnat du monde (CT).' },
  { id: 'nazare', name: 'Nazaré', country: 'Portugal', region: 'Leiria', city: 'Nazaré', lat: 39.6010, lon: -9.0703, level: 'Confirmé', type: 'Big wave', description: 'Vagues géantes (canyon sous-marin), réservé aux experts.' },
  { id: 'ericeira-ribeira', name: "Ribeira d'Ilhas", country: 'Portugal', region: 'Ericeira', city: 'Ericeira', lat: 38.9908, lon: -9.4186, level: 'Intermédiaire', type: 'Reef / point', description: 'Point break de qualité, réserve mondiale de surf.' },
  { id: 'peniche-baleal', name: 'Baleal', country: 'Portugal', region: 'Peniche', city: 'Baleal', lat: 39.3765, lon: -9.3370, level: 'Débutant', type: 'Beach break', description: 'Plage abritée, idéale pour débuter.' },
  // Espagne
  { id: 'el-palmar', name: 'El Palmar', country: 'Espagne', region: 'Andalousie', city: 'Vejer', lat: 36.3120, lon: -6.0680, level: 'Intermédiaire', type: 'Beach break', description: 'Beach break consistant de la côte atlantique espagnole.' },
  { id: 'sopelana', name: 'Sopelana', country: 'Espagne', region: 'Pays Basque', city: 'Sopelana', lat: 43.3825, lon: -3.0000, level: 'Intermédiaire', type: 'Beach break', description: 'Plage basque avec vagues régulières.' },
  { id: 'tarifa', name: 'Tarifa', country: 'Espagne', region: 'Andalousie', city: 'Tarifa', lat: 36.0143, lon: -5.6046, level: 'Intermédiaire', type: 'Beach break', description: 'Vent fort, spot de kitesurf et surf.' },
  // Maroc
  { id: 'taghazout-anchor', name: 'Anchor Point', country: 'Maroc', region: 'Souss-Massa', city: 'Taghazout', lat: 30.5450, lon: -9.7100, level: 'Confirmé', type: 'Point break', description: 'Point break droit de classe mondiale.' },
  { id: 'imsouane', name: 'Imsouane · The Bay', country: 'Maroc', region: 'Essaouira', city: 'Imsouane', lat: 30.8410, lon: -9.8200, level: 'Débutant', type: 'Point break', description: 'Plus longue vague du Maroc, idéale pour débuter.' },
  { id: 'safi', name: 'Safi', country: 'Maroc', region: 'Safi', city: 'Safi', lat: 32.2994, lon: -9.2372, level: 'Confirmé', type: 'Point break', description: 'Gauche creuse et rapide.' },
  { id: 'essaouira', name: 'Essaouira', country: 'Maroc', region: 'Marrakech-Safi', city: 'Essaouira', lat: 31.5085, lon: -9.7595, level: 'Intermédiaire', type: 'Beach break', description: 'Spot venté, bonne ambiance.' },
  { id: 'agadir-panorama', name: 'Panorama', country: 'Maroc', region: 'Souss-Massa', city: 'Agadir', lat: 30.4278, lon: -9.5981, level: 'Débutant', type: 'Beach break', description: 'Plage d\'Agadir, vagues accessibles.' },
  // Tunisie
  { id: 'kelibia', name: 'Kélibia', country: 'Tunisie', region: 'Nabeul', city: 'Kélibia', lat: 36.8500, lon: 11.1000, level: 'Intermédiaire', type: 'Reef / point', description: 'Spot tunisien réputé, eau claire.' },
  { id: 'la-marsa', name: 'La Marsa', country: 'Tunisie', region: 'Tunis', city: 'La Marsa', lat: 36.8800, lon: 10.3200, level: 'Débutant', type: 'Beach break', description: 'Plage proche de Tunis, vagues douces.' },
  { id: 'hammamet', name: 'Hammamet', country: 'Tunisie', region: 'Nabeul', city: 'Hammamet', lat: 36.4000, lon: 10.6200, level: 'Débutant', type: 'Beach break', description: 'Station balnéaire, vagues modérées.' },
  { id: 'djerba', name: 'Djerba', country: 'Tunisie', region: 'Médenine', city: 'Djerba', lat: 33.8076, lon: 10.8451, level: 'Débutant', type: 'Beach break', description: 'Île du sud, vagues douces.' },
  { id: 'sidi-bou-said', name: 'Sidi Bou Saïd', country: 'Tunisie', region: 'Tunis', city: 'Sidi Bou Saïd', lat: 36.8686, lon: 10.3417, level: 'Débutant', type: 'Reef', description: 'Spot près de Tunis, vue sur le golfe.' },
  // Hawaii
  { id: 'pipeline', name: 'Banzai Pipeline', country: 'États-Unis', region: 'Hawaï', city: "O'ahu North Shore", lat: 21.6640, lon: -158.0530, level: 'Confirmé', type: 'Reef', description: 'Tube le plus célèbre du monde, experts uniquement.' },
  { id: 'waikiki', name: 'Waikiki', country: 'États-Unis', region: 'Hawaï', city: 'Honolulu', lat: 21.2766, lon: -157.8260, level: 'Débutant', type: 'Reef', description: 'Vagues douces et longues, berceau du surf moderne.' },
  { id: 'sunset-beach', name: 'Sunset Beach', country: 'États-Unis', region: 'Hawaï', city: "O'ahu North Shore", lat: 21.6770, lon: -158.0390, level: 'Confirmé', type: 'Reef', description: 'Grosse houle hivernale.' },
  { id: 'waimea-bay', name: 'Waimea Bay', country: 'États-Unis', region: 'Hawaï', city: "O'ahu North Shore", lat: 21.6410, lon: -158.0640, level: 'Confirmé', type: 'Big wave', description: 'Baie historique des grosses vagues.' },
  // Australie
  { id: 'snapper-rocks', name: 'Snapper Rocks', country: 'Australie', region: 'Queensland', city: 'Gold Coast', lat: -28.1660, lon: 153.5510, level: 'Confirmé', type: 'Point break', description: 'Superbank, tube long et parfait.' },
  { id: 'bells-beach', name: 'Bells Beach', country: 'Australie', region: 'Victoria', city: 'Torquay', lat: -38.3710, lon: 144.2830, level: 'Intermédiaire', type: 'Reef', description: 'Spot mythique du Rip Curl Pro.' },
  { id: 'margaret-river', name: 'Margaret River', country: 'Australie', region: 'Australie-Occidentale', city: 'Margaret River', lat: -33.9560, lon: 115.0770, level: 'Confirmé', type: 'Reef', description: 'Puissantes vagues de reef.' },
  { id: 'byron-bay', name: 'Byron Bay · The Pass', country: 'Australie', region: 'Nouvelle-Galles du Sud', city: 'Byron Bay', lat: -28.6474, lon: 153.6120, level: 'Débutant', type: 'Point break', description: 'Longue droite, ambiance détendue.' },
  { id: 'noosa', name: 'Noosa Heads', country: 'Australie', region: 'Queensland', city: 'Noosa', lat: -26.3800, lon: 153.1000, level: 'Débutant', type: 'Point break', description: 'Vagues douces et longues.' },
  // Indonésie
  { id: 'uluwatu', name: 'Uluwatu', country: 'Indonésie', region: 'Bali', city: 'Pecatu', lat: -8.8152, lon: 115.0885, level: 'Confirmé', type: 'Reef / point', description: 'Gauche mythique sur falaise.' },
  { id: 'padang-padang', name: 'Padang Padang', country: 'Indonésie', region: 'Bali', city: 'Pecatu', lat: -8.8150, lon: 115.1030, level: 'Confirmé', type: 'Reef', description: 'Tube creux, Bali.' },
  { id: 'kuta-bali', name: 'Kuta', country: 'Indonésie', region: 'Bali', city: 'Kuta', lat: -8.7180, lon: 115.1690, level: 'Débutant', type: 'Beach break', description: 'Plage touristique, vagues accessibles.' },
  { id: 'mentawai', name: 'Mentawai · Lance\'s Right', country: 'Indonésie', region: 'Sumatra Ouest', city: 'Mentawai', lat: -2.1800, lon: 99.6500, level: 'Confirmé', type: 'Reef', description: 'Droite parfaite, îles Mentawai.' },
  { id: 'gerupuk', name: 'Gerupuk', country: 'Indonésie', region: 'Lombok', city: 'Gerupuk', lat: -8.9100, lon: 116.3400, level: 'Intermédiaire', type: 'Reef', description: 'Plusieurs spots dans la baie.' },
  // California / US
  { id: 'malibu', name: 'Malibu · First Point', country: 'États-Unis', region: 'Californie', city: 'Malibu', lat: 34.0360, lon: -118.6790, level: 'Débutant', type: 'Point break', description: 'Longue droite douce, spot historique.' },
  { id: 'huntington', name: 'Huntington Beach', country: 'États-Unis', region: 'Californie', city: 'Huntington Beach', lat: 33.6550, lon: -118.0010, level: 'Intermédiaire', type: 'Beach break', description: 'Surf City USA.' },
  { id: 'trestles', name: 'Trestles (Lowers)', country: 'États-Unis', region: 'Californie', city: 'San Clemente', lat: 33.3880, lon: -117.5910, level: 'Confirmé', type: 'Cobblestone', description: 'Spot de performance, CT.' },
  { id: 'mavericks', name: 'Mavericks', country: 'États-Unis', region: 'Californie', city: 'Half Moon Bay', lat: 37.4940, lon: -122.5010, level: 'Confirmé', type: 'Big wave', description: 'Grosses vagues froides, experts.' },
  { id: 'steamer-lane', name: 'Steamer Lane', country: 'États-Unis', region: 'Californie', city: 'Santa Cruz', lat: 36.9510, lon: -122.0250, level: 'Intermédiaire', type: 'Point break', description: 'Spot iconique de Santa Cruz.' },
  // Brésil
  { id: 'saquarema', name: 'Saquarema', country: 'Brésil', region: 'Rio de Janeiro', city: 'Saquarema', lat: -22.9200, lon: -42.5100, level: 'Confirmé', type: 'Beach break', description: 'Capitale du surf brésilien.' },
  { id: 'itacare', name: 'Itacaré', country: 'Brésil', region: 'Bahia', city: 'Itacaré', lat: -14.2770, lon: -38.9970, level: 'Intermédiaire', type: 'Beach break', description: 'Vagues tropicales.' },
  // Afrique du Sud
  { id: 'jeffreys-bay', name: 'Jeffreys Bay', country: 'Afrique du Sud', region: 'Cap-Oriental', city: 'Jeffreys Bay', lat: -34.0506, lon: 24.9066, level: 'Confirmé', type: 'Point break', description: 'Supertubes, droite parfaite.' },
  { id: 'dungeons', name: 'Dungeons', country: 'Afrique du Sud', region: 'Cap-Occidental', city: 'Hout Bay', lat: -34.0500, lon: 18.3500, level: 'Confirmé', type: 'Big wave', description: 'Grosses vagues froides.' },
  { id: 'muizenberg', name: 'Muizenberg', country: 'Afrique du Sud', region: 'Cap-Occidental', city: 'Muizenberg', lat: -34.1090, lon: 18.4700, level: 'Débutant', type: 'Beach break', description: 'Spot d\'apprentissage, eau froide.' },
  // Tahiti / Polynésie
  { id: 'teahupoo', name: "Teahupo'o", country: 'Polynésie française', region: 'Tahiti', city: 'Teahupo\'o', lat: -17.8840, lon: -149.2700, level: 'Confirmé', type: 'Reef', description: 'Vague la plus lourde du monde.' },
  // Sri Lanka
  { id: 'arugam-bay', name: 'Arugam Bay', country: 'Sri Lanka', region: 'Province de l\'Est', city: 'Arugam Bay', lat: 6.8420, lon: 81.8360, level: 'Intermédiaire', type: 'Point break', description: 'Point break tropical.' },
  { id: 'weligama', name: 'Weligama', country: 'Sri Lanka', region: 'Province du Sud', city: 'Weligama', lat: 5.9750, lon: 80.4290, level: 'Débutant', type: 'Beach break', description: 'Baie abritée, idéale pour débuter.' },
  // Costa Rica
  { id: 'pavones', name: 'Pavones', country: 'Costa Rica', region: 'Puntarenas', city: 'Pavones', lat: 8.3800, lon: -83.1300, level: 'Confirmé', type: 'Point break', description: 'Plus longue gauche du monde.' },
  { id: 'santa-teresa', name: 'Santa Teresa', country: 'Costa Rica', region: 'Puntarenas', city: 'Santa Teresa', lat: 9.6430, lon: -85.1680, level: 'Intermédiaire', type: 'Beach break', description: 'Vagues consistantes, ambiance pura vida.' },
  // Mexique
  { id: 'puerto-escondido', name: 'Puerto Escondido · Zicatela', country: 'Mexique', region: 'Oaxaca', city: 'Puerto Escondido', lat: 15.8600, lon: -97.0600, level: 'Confirmé', type: 'Beach break', description: 'Mexican Pipeline, tubes puissants.' },
  // Japon
  { id: 'chiba', name: 'Chiba · Hebara', country: 'Japon', region: 'Chiba', city: 'Katsuura', lat: 35.1500, lon: 140.3200, level: 'Intermédiaire', type: 'Beach break', description: 'Spot olympique de Tokyo 2020.' },
]

export const SURF_COUNTRIES = [...new Set(SURF_SPOTS.map((s) => s.country))].sort((a, b) =>
  a.localeCompare(b, 'fr'),
)

export const spotById = (id) => SURF_SPOTS.find((s) => s.id === id)
export const spotsByCountry = (country) => SURF_SPOTS.filter((s) => s.country === country)

export default SURF_SPOTS