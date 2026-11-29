export const categories = [
  'Flats & Apartments', 'Residential Plots', 'NA Plots', 'Farmhouses',
  'Farms & Agricultural Land', 'Independent Houses', 'Villas', 'Commercial Properties', 'Industrial Properties',
];

// Groups drive which filters and detail fields apply to a category.
export const categoryKind = {
  'Flats & Apartments': 'flat', 'Residential Plots': 'plot', 'NA Plots': 'plot', 'Farmhouses': 'farmhouse',
  'Farms & Agricultural Land': 'agri', 'Independent Houses': 'house', 'Villas': 'house',
  'Commercial Properties': 'commercial', 'Industrial Properties': 'commercial',
};

// Homepage listing tabs.
export const categoryTabs = [
  ['All', []], ['Flats', ['Flats & Apartments']], ['Plots', ['Residential Plots', 'NA Plots']],
  ['Farmhouses', ['Farmhouses']], ['Agricultural Land', ['Farms & Agricultural Land']],
  ['Houses', ['Independent Houses']], ['Villas', ['Villas']], ['Commercial', ['Commercial Properties']],
  ['Industrial', ['Industrial Properties']],
];

export const listings = [
  { id: 'the-courtyard-villa', name: 'The Courtyard Villa', location: 'Wardha Road, Nagpur', state: 'Maharashtra', district: 'Nagpur', taluka: 'Nagpur Rural', category: 'Villas', price: 28500000, area: '3,200 sq ft', areaValue: 3200, areaUnit: 'sq ft', specs: '4 beds · 4 baths', image: 'villa', description: 'A contemporary courtyard home with a private garden, generous living spaces and a covered outdoor terrace.' },
  { id: 'parkview-residence', name: 'Parkview Residence', location: 'Dharampeth, Nagpur', state: 'Maharashtra', district: 'Nagpur', taluka: 'Nagpur Urban', category: 'Flats & Apartments', price: 12500000, area: '1,480 sq ft', areaValue: 1480, areaUnit: 'sq ft', specs: '3 beds · 2 baths', image: 'apartment', description: 'A three-bedroom apartment with an open-plan living area and a balcony overlooking landscaped grounds.', details: { bhk: '3 BHK', furnishing: 'Semi-furnished', parking: '1 covered' } },
  { id: 'the-grove-plot', name: 'The Grove Plot', location: 'Hingna, Nagpur', state: 'Maharashtra', district: 'Nagpur', taluka: 'Hingna', category: 'Residential Plots', price: 6500000, area: '2,400 sq ft', areaValue: 2400, areaUnit: 'sq ft', specs: 'Residential land', image: 'plot', description: 'A residential plot with room for a custom home and garden.' },
];

export const categorySlug = category => category.toLowerCase().replaceAll(' & ', ' and ').replaceAll(' ', '-');

const unitToSqft = { 'sq ft': 1, 'sq m': 10.7639, 'sq yd': 9, 'guntha': 1089, 'acre': 43560, 'hectare': 107639 };
export const areaUnits = Object.keys(unitToSqft);
export const toSqft = (value, unit) => Number(value) * (unitToSqft[unit] || 0);

// Price per acre for land, per sq ft for everything else, when the area is structured.
export function unitPrice(item) {
  const value = Number(item.areaValue);
  if (!value || !unitToSqft[item.areaUnit] || !item.price) return null;
  const land = categoryKind[item.category] === 'agri' || ['acre', 'hectare', 'guntha'].includes(item.areaUnit);
  return land
    ? { amount: item.price / (toSqft(value, item.areaUnit) / 43560), unit: 'acre' }
    : { amount: item.price / toSqft(value, item.areaUnit), unit: 'sq ft' };
}
