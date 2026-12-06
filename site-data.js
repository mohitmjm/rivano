// Static catalogue for the public website. Everything here can be hidden or
// overridden from Admin → Content; nothing here is a business claim.

export const regions = {
  Maharashtra: {
    Nagpur: ['Nagpur Urban', 'Nagpur Rural', 'Hingna', 'Kamptee', 'Kalmeshwar', 'Katol', 'Narkhed', 'Savner', 'Parseoni', 'Ramtek', 'Mauda', 'Kuhi', 'Umred', 'Bhiwapur'],
    Wardha: ['Wardha', 'Deoli', 'Seloo', 'Arvi', 'Ashti', 'Karanja', 'Hinganghat', 'Samudrapur'],
    Amravati: ['Amravati', 'Bhatkuli', 'Nandgaon Khandeshwar', 'Teosa', 'Chandur Railway', 'Dhamangaon Railway', 'Morshi', 'Warud', 'Chandur Bazar', 'Achalpur', 'Anjangaon Surji', 'Daryapur', 'Chikhaldara', 'Dharni'],
    Chandrapur: ['Chandrapur', 'Ballarpur', 'Bhadravati', 'Warora', 'Chimur', 'Nagbhid', 'Brahmapuri', 'Sindewahi', 'Mul', 'Saoli', 'Gondpipri', 'Pombhurna', 'Rajura', 'Korpana', 'Jiwati'],
    Yavatmal: ['Yavatmal', 'Babhulgaon', 'Kalamb', 'Darwha', 'Digras', 'Ner', 'Pusad', 'Umarkhed', 'Mahagaon', 'Arni', 'Ghatanji', 'Kelapur', 'Ralegaon', 'Maregaon', 'Zari Jamani', 'Wani'],
    Bhandara: ['Bhandara', 'Tumsar', 'Mohadi', 'Sakoli', 'Lakhani', 'Lakhandur', 'Pauni'],
    Gondia: ['Gondia', 'Tirora', 'Goregaon', 'Arjuni Morgaon', 'Amgaon', 'Salekasa', 'Sadak Arjuni', 'Deori'],
  },
};

// Districts offered in public search and forms. Add more as Rivano expands.
export const activeDistricts = ['Nagpur'];

export const defaultLocations = ['Nagpur'];

export const services = [
  { key: 'buy', title: 'Buy Property', text: 'Discover homes, plots, farms and investment properties that match your requirements.', button: 'Explore Properties', href: '/buy', on: true },
  { key: 'sell', title: 'Sell Property', text: 'Submit your property for review and connect with interested buyers through Rivano Realty.', button: 'List Your Property', href: '/sell', on: true },
  { key: 'consult', title: 'Property Consultation', text: 'Understand the options available to you and make informed property decisions.', button: 'Request Consultation', href: '/#consult', on: true },
  { key: 'docs', title: 'Documentation Assistance', text: 'Guidance on the documents typically involved in a property transaction.', button: 'Explore Assistance', href: '/resources', on: false },
  { key: 'loan', title: 'Home Loan Assistance', text: 'Get help comparing bank and housing finance options, preparing your documents and understanding the application process.', button: 'Explore loan assistance', href: '/consult?topic=finance', on: true },
];

export const advantages = [
  ['Personalised assistance', 'One point of contact who understands your requirement from the first conversation.'],
  ['Transparent communication', 'Clear information about each property, its price and the next steps.'],
  ['Local market knowledge', 'Grounded in the towns, talukas and villages we serve.'],
  ['Dedicated broker support', 'Approved brokers work assigned enquiries through to a decision.'],
  ['Convenient site visits', 'Request a visit online; our team confirms a time that suits you.'],
  ['Responsible listings', 'Seller submissions are reviewed before they are published.'],
  ['Support throughout', 'Help from first enquiry to the closing of the transaction.'],
];

export const resources = [
  { title: 'Mahabhulekh', url: 'https://bhulekh.mahabhumi.gov.in/', text: 'View 7/12 and 8A land record extracts published by the Maharashtra Revenue Department.' },
  { title: 'Digital Satbara (Mahabhumi)', url: 'https://digitalsatbara.mahabhumi.gov.in/', text: 'Download digitally signed 7/12, 8A and property card extracts.' },
  { title: 'Mahabhumi', url: 'https://mahabhumi.gov.in/', text: 'Maharashtra Land Records portal with links to land-record and mutation services.' },
  { title: 'BhuNaksha (Mahabhunakasha)', url: 'https://mahabhunakasha.mahabhumi.gov.in/', text: 'View cadastral maps and plot boundaries by village and survey number.' },
  { title: 'MahaRERA', url: 'https://maharera.maharashtra.gov.in/', text: 'Check registration details of real estate projects and agents in Maharashtra.' },
  { title: 'IGR Maharashtra', url: 'https://igrmaharashtra.gov.in/', text: 'Registration and Stamps Department: stamp duty, ready reckoner rates and registration services.' },
  { title: 'Google Maps', url: 'https://www.google.com/maps', text: 'Check access roads, distances and nearby facilities.' },
  { title: 'Google Earth', url: 'https://earth.google.com/web/', text: 'View satellite imagery of land and surroundings.' },
];

export const glossary = [
  ['7/12 extract (Satbara Utara)', 'A land record extract showing survey number, area, holders, cultivation and recorded rights for agricultural land in Maharashtra.'],
  ['8A extract', 'A holding statement listing all land held by a person in a village, with survey numbers and assessed area.'],
  ['Property mutation (Ferfar)', 'The update of revenue records after a transfer, inheritance or other change of ownership, recorded through a mutation entry.'],
  ['NA land status', 'Non-agricultural permission allows land to be used for residential, commercial or industrial purposes. Check the order and its conditions.'],
  ['Land ownership records', 'Revenue records, property cards and mutation entries together show the recorded history of a property.'],
  ['Sale deed', 'The registered document that transfers ownership from seller to buyer once stamp duty is paid.'],
  ['Property registration', 'Execution and registration of documents at the Sub-Registrar office, with stamp duty and registration fees.'],
  ['Title verification', 'A review of ownership history, encumbrances and approvals, normally carried out by a qualified advocate.'],
];

// Public email addresses by purpose: [key, admin label, default, where it appears].
// All @rivanorealty.in addresses forward to one inbox; change any in Admin → Content.
export const emailDefinitions = [
  ['contact', 'Main contact', 'contact@rivanorealty.in', 'Contact page, footer, structured data'],
  ['hello', 'General questions', 'hello@rivanorealty.in', 'About page, Contact page'],
  ['sales', 'Buying & sales', 'sales@rivanorealty.in', 'Property pages, consultation section, Contact page'],
  ['listings', 'Selling / listing a property', 'listings@rivanorealty.in', 'Sell page, Contact page, footer'],
  ['partners', 'Broker & vendor partners', 'partners@rivanorealty.in', 'Footer, Contact page'],
  ['support', 'Website issues & bugs', 'admin@rivanorealty.in', 'Footer “Report a website issue”, error pages'],
  ['privacy', 'Privacy & data requests', 'privacy@rivanorealty.in', 'Privacy policy'],
];

export const statDefinitions = [
  ['customers', 'Happy Customers', false], ['sold', 'Properties Sold', true], ['acres', 'Acres of Land Sold', false],
  ['active', 'Active Property Listings', true], ['locations', 'Locations Served', true], ['years', 'Years of Experience', false],
];

// Homepage blocks. Their order is fixed by the five chapters; untick to hide a block.
export const homeSections = [
  ['search', 'Chapter 1 · Hero property search'], ['categories', 'Chapter 2 · Property categories'],
  ['featured', 'Chapter 3 · Featured properties'], ['latest', 'Chapter 3 · Latest properties'], ['locations', 'Chapter 3 · By location tab'],
  ['journey', 'Chapter 4 · Journey timeline'], ['stats', 'Chapter 4 · Business statistics'], ['advantage', 'Chapter 4 · The Rivano Advantage'],
  ['services', 'Chapter 4 · Services'], ['reviews', 'Chapter 4 · Customer stories'], ['faq', 'Chapter 4 · FAQ'],
  ['videos', 'Chapter 4 · Property videos'], ['resources', 'Chapter 4 · Property resources'],
  ['closing', 'Chapter 5 · Closing banner'], ['consult', 'Chapter 5 · Consultation form'],
];

// Structured property fields, by category kind. [key, label, kinds, options?]
export const detailFields = [
  ['availability', 'Availability', ['*'], ['Available', 'Under negotiation', 'Booked']],
  ['possession', 'Possession or handover', ['*']],
  ['priceIncludes', 'What the price includes', ['*']],
  ['documentStatus', 'Document status', ['*']],
  ['bhk', 'BHK', ['flat'], ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5+ BHK']],
  ['carpetArea', 'Carpet area (sq ft)', ['flat']],
  ['floor', 'Floor', ['flat']],
  ['furnishing', 'Furnishing', ['flat', 'house', 'farmhouse'], ['Unfurnished', 'Semi-furnished', 'Furnished']],
  ['parking', 'Parking', ['flat', 'house', 'farmhouse', 'commercial']],
  ['dimensions', 'Plot dimensions', ['plot', 'house', 'commercial']],
  ['landUse', 'Land-use status', ['plot', 'agri', 'commercial'], ['NA (Residential)', 'NA (Commercial)', 'NA (Industrial)', 'Agricultural', 'Gunthewari', 'Layout approved', 'Other']],
  ['builtUp', 'Built-up area (sq ft)', ['farmhouse', 'house', 'commercial']],
  ['bedrooms', 'Bedrooms', ['farmhouse', 'house']],
  ['bathrooms', 'Bathrooms', ['farmhouse', 'house']],
  ['garden', 'Garden', ['farmhouse', 'house']],
  ['pool', 'Swimming pool', ['farmhouse', 'house'], ['Yes', 'No']],
  ['roadFrontage', 'Road frontage', ['agri', 'plot', 'commercial']],
  ['approachRoad', 'Approach road', ['agri', 'farmhouse', 'plot']],
  ['roadAccess', 'Road access', ['agri', 'farmhouse'], ['Tar road', 'Concrete road', 'Murum road', 'Kaccha road', 'No direct road']],
  ['waterSource', 'Water source', ['agri', 'farmhouse'], ['Well', 'Borewell', 'Canal', 'River / nala', 'Municipal', 'None']],
  ['irrigation', 'Irrigation', ['agri'], ['Irrigated', 'Partly irrigated', 'Rain-fed']],
  ['electricity', 'Electricity', ['agri', 'farmhouse'], ['Available', 'Nearby', 'Not available']],
  ['landClass', 'Land classification', ['agri'], ['Class I (Bhogvatdar Varg 1)', 'Class II (Bhogvatdar Varg 2)', 'Other']],
  ['nearbyVillages', 'Nearby villages', ['agri', 'farmhouse']],
  ['highwayDistance', 'Distance from highway', ['agri', 'farmhouse', 'plot', 'commercial']],
  ['townDistance', 'Distance from major town', ['agri', 'farmhouse', 'plot']],
  ['amenities', 'Amenities', ['flat', 'farmhouse', 'house', 'commercial']],
];
