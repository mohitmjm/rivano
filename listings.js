export const categories = [
  'Flats & Apartments', 'Residential Plots', 'Farmhouses',
  'Farms & Agricultural Land', 'Independent Houses', 'Villas', 'Commercial Properties',
];

export const listings = [
  { id: 'the-courtyard-villa', name: 'The Courtyard Villa', location: 'Whitefield, Bengaluru', category: 'Villas', price: 28500000, area: '3,200 sq ft', specs: '4 beds · 4 baths', image: 'villa', description: 'A contemporary courtyard home with a private garden, generous living spaces and a covered outdoor terrace.' },
  { id: 'parkview-residence', name: 'Parkview Residence', location: 'Kondapur, Hyderabad', category: 'Flats & Apartments', price: 12500000, area: '1,480 sq ft', specs: '3 beds · 2 baths', image: 'apartment', description: 'A three-bedroom apartment with an open-plan living area and a balcony overlooking landscaped grounds.' },
  { id: 'the-grove-plot', name: 'The Grove Plot', location: 'Devanahalli, Bengaluru', category: 'Residential Plots', price: 6500000, area: '2,400 sq ft', specs: 'Residential land', image: 'plot', description: 'A residential plot with room for a custom home and garden.' },
];

export const categorySlug = category => category.toLowerCase().replaceAll(' & ', ' and ').replaceAll(' ', '-');
