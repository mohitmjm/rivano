// The English phrases are the fallback copy and stable lookup keys.
(() => {
  const switcher = document.querySelector('.language-menu');
  if (!switcher) return;

  const phrases = new Map(`
Loan available|ऋण उपलब्ध|Loan available hai
Find properties|प्रॉपर्टी खोजें|Property Khojein
Filters|फ़िल्टर|Filters
Apply sort|क्रम लागू करें|Sort Lagayein
Get a shortlist|चुनी हुई प्रॉपर्टी की सूची पाएं|Shortlist Paayein
Request shortlist|सूची का अनुरोध भेजें|Shortlist Maangein
Book a site visit|प्रॉपर्टी देखने का समय लें|Site Visit Book Karein
Preferred date & time (IST)|पसंदीदा तारीख और समय (IST)|Pasand ki Tareekh aur Samay (IST)
I agree to be contacted about this request.|मैं इस अनुरोध के बारे में संपर्क की सहमति देता हूँ।|Is request ke liye contact karne ki meri sahmati hai.
Message (optional)|संदेश (वैकल्पिक)|Message (optional)
Price includes|कीमत में शामिल|Keemat Mein Shaamil
Document status|दस्तावेज़ की स्थिति|Documents ka Status
Confirm with Rivano|रिवानो से पुष्टि करें|Rivano Se Confirm Karein
Choose a future date and time for your visit.|दौरे के लिए आगे की तारीख और समय चुनें।|Visit ke liye aane wali tareekh aur samay chunein.
No properties match these filters.|इन फ़िल्टर से कोई प्रॉपर्टी नहीं मिली।|In filters se koi property nahi mili.
Visit request received. Your visit is awaiting confirmation. The Rivano team will contact you to confirm the time.|दौरे का अनुरोध मिला। रिवानो की टीम समय की पुष्टि के लिए आपसे संपर्क करेगी।|Visit request mil gayi hai. Time confirm karne ke liye Rivano team aapse contact karegi.
Shortlist request received. A Rivano advisor will contact you to discuss suitable properties.|सूची का अनुरोध मिला। रिवानो सलाहकार उपयुक्त प्रॉपर्टी पर चर्चा के लिए संपर्क करेंगे।|Shortlist request mil gayi hai. Rivano advisor suitable properties par baat karne ke liye contact karenge.
Home|मुखपृष्ठ|Home
Properties|प्रॉपर्टी|Properties
Property|प्रॉपर्टी|Property
Services|सेवाएँ|Services
Important Links|ज़रूरी लिंक|Zaroori Links
Locations|इलाके|Ilaake
About Us|हमारे बारे में|Hamare Baare Mein
Contact Us|संपर्क करें|Contact Karein
Partner Login|पार्टनर लॉगिन|Partner Login
Broker login|ब्रोकर लॉगिन|Broker Login
Vendor login|विक्रेता लॉगिन|Vendor Login
Assigned leads & site visits|सौंपी गई लीड और संपत्ति के दौरे|Assigned Leads aur Site Visits
Your listings & enquiries|आपकी लिस्टिंग और पूछताछ|Aapki Listings aur Enquiries
List Your Property|अपनी प्रॉपर्टी लिस्ट करें|Apni Property List Karein
All properties|सभी प्रॉपर्टी|Sabhi Properties
View all properties|सभी प्रॉपर्टी देखें|Sabhi Properties Dekhein
Browse all properties|सभी प्रॉपर्टी देखें|Sabhi Properties Dekhein
All property resources|प्रॉपर्टी के सभी संसाधन|Saare Property Resources
Language|भाषा|Language
Change language|भाषा बदलें|Language Badlein
Choose language|भाषा चुनें|Language Chunein
Skip to content|मुख्य सामग्री पर जाएँ|Main Content Par Jaayein
Open menu|मेनू खोलें|Menu Kholein
Main|मुख्य मेनू|Main Menu
Quick links|त्वरित लिंक|Quick Links
Buy|खरीदें|Khareedein
Sell|बेचें|Bechein
Call|कॉल करें|Call Karein
Call now|अभी कॉल करें|Abhi Call Karein
Contact|संपर्क|Contact
Buying|खरीदारी|Khareedna
Selling|बिक्री|Bechna
Partners|पार्टनर|Partners
Resources|संसाधन|Resources
All resources|सभी संसाधन|Saare Resources
Share your experience|अपना अनुभव साझा करें|Apna Experience Share Karein
Privacy policy|गोपनीयता नीति|Privacy Policy
Terms & conditions|नियम और शर्तें|Niyam aur Shartein
Sitemap|साइटमैप|Sitemap
Report a website issue|वेबसाइट की समस्या बताएँ|Website Ki Problem Batayein
Rivano Realty helps families and investors discover, buy and sell homes, plots, farmhouses and land.|रिवानो रियल्टी परिवारों और निवेशकों को घर, प्लॉट, फार्महाउस और ज़मीन खोजने, खरीदने और बेचने में मदद करती है।|Rivano Realty families aur investors ko ghar, plot, farmhouse aur zameen dhoondhne, khareedne aur bechne mein madad karti hai.
Your Vision.|आपका सपना।|Aapka Sapna.
Your Property.|आपकी प्रॉपर्टी।|Aapki Property.
Your Future.|आपका भविष्य।|Aapka Future.
Discover exceptional homes, plots, farmhouses and investment opportunities with Rivano Realty.|रिवानो रियल्टी के साथ बेहतरीन घर, प्लॉट, फार्महाउस और निवेश के अवसर खोजें।|Rivano Realty ke saath behtareen ghar, plots, farmhouses aur investment ke mauke dhoondhein.
Explore Properties|प्रॉपर्टी देखें|Properties Dekhein
Sell Your Property|अपनी प्रॉपर्टी बेचें|Apni Property Bechein
Speak to a Property Expert|प्रॉपर्टी विशेषज्ञ से बात करें|Property Expert Se Baat Karein
Serving|सेवा क्षेत्र|Service Area
Regions served|सेवा क्षेत्र|Service Areas
Nagpur|नागपुर|Nagpur
Maharashtra|महाराष्ट्र|Maharashtra
Nagpur Urban|नागपुर शहरी|Nagpur Urban
Nagpur Rural|नागपुर ग्रामीण|Nagpur Rural
Hingna|हिंगना|Hingna
Kamptee|कामठी|Kamptee
Kalmeshwar|कलमेश्वर|Kalmeshwar
Katol|काटोल|Katol
Narkhed|नरखेड़|Narkhed
Savner|सावनेर|Savner
Parseoni|पारशिवनी|Parseoni
Ramtek|रामटेक|Ramtek
Mauda|मौदा|Mauda
Kuhi|कुही|Kuhi
Umred|उमरेड|Umred
Bhiwapur|भिवापुर|Bhiwapur
Property types|प्रॉपर्टी के प्रकार|Property Ke Types
Find your kind of place.|अपनी पसंद की जगह खोजें।|Apni Pasand Ki Jagah Dhoondhein.
From city apartments to irrigated farmland — explore by what you are looking for.|शहर के फ्लैट से लेकर सिंचित खेत तक, अपनी ज़रूरत के अनुसार प्रॉपर्टी देखें।|City flats se sinchit kheton tak, apni zaroorat ke hisaab se property dekhein.
Flats & Apartments|फ्लैट और अपार्टमेंट|Flats aur Apartments
Residential Plots|आवासीय भूखंड|Ghar Ke Plots
NA Plots|गैर-कृषि प्लॉट (NA)|NA Plots
Farmhouses|फार्महाउस|Farmhouses
Farms & Agricultural Land|खेत और कृषि भूमि|Khet aur Krishi Zameen
Independent Houses|स्वतंत्र मकान|Independent Ghar
Villas|विला|Villas
Commercial Properties|व्यावसायिक प्रॉपर्टी|Commercial Properties
Industrial Properties|औद्योगिक प्रॉपर्टी|Industrial Properties
Explore|देखें|Dekhein
Property category|प्रॉपर्टी की श्रेणी|Property Ki Category
All categories|सभी श्रेणियाँ|Sabhi Categories
Any category|कोई भी श्रेणी|Koi Bhi Category
Select a category|श्रेणी चुनें|Category Chunein
State|राज्य|Rajya
District|ज़िला|Zila
Taluka|तालुका|Taluka
Any district|कोई भी ज़िला|Koi Bhi Zila
Any taluka|कोई भी तालुका|Koi Bhi Taluka
Village or locality|गाँव या इलाका|Gaon Ya Ilaaka
Budget, area & more filters|बजट, क्षेत्रफल और अन्य फ़िल्टर|Budget, Area aur Filters
Min budget|न्यूनतम बजट|Minimum Budget
Max budget|अधिकतम बजट|Maximum Budget
No minimum|कोई न्यूनतम सीमा नहीं|Koi Minimum Nahi
No maximum|कोई अधिकतम सीमा नहीं|Koi Maximum Nahi
Min area|न्यूनतम क्षेत्रफल|Minimum Area
Max area|अधिकतम क्षेत्रफल|Maximum Area
Area unit|क्षेत्रफल की इकाई|Area Ki Unit
Sort by|क्रम चुनें|Order Chunein
Recommended|सुझाए गए|Recommended
Newest|सबसे नए|Sabse Naye
Price: low to high|कीमत: कम से ज़्यादा|Price: Kam Se Zyada
Price: high to low|कीमत: ज़्यादा से कम|Price: Zyada Se Kam
Any|कोई भी|Koi Bhi
Search properties|प्रॉपर्टी खोजें|Property Dhoondhein
Properties for sale|बिक्री के लिए प्रॉपर्टी|Bikri Ke Liye Properties
No properties match yet.|अभी कोई प्रॉपर्टी नहीं मिली।|Abhi Koi Property Nahi Mili.
Tell us what you are looking for and our team will get in touch when a suitable property becomes available.|अपनी ज़रूरत बताएँ। उपयुक्त प्रॉपर्टी मिलने पर हमारी टीम आपसे संपर्क करेगी।|Apni zaroorat batayein. Sahi property milne par hamari team aapse baat karegi.
Share your requirement|अपनी ज़रूरत बताएँ|Apni Zaroorat Batayein
Clear filters|फ़िल्टर हटाएँ|Filters Hatayein
WhatsApp us|WhatsApp पर बात करें|WhatsApp Par Baat Karein
For owners|मालिकों के लिए|Owners Ke Liye
Every submission reviewed before listing|लिस्टिंग से पहले हर आवेदन की समीक्षा होती है|Listing Se Pehle Har Application Check Hoti Hai
Your property deserves the right buyer.|आपकी प्रॉपर्टी को सही खरीदार मिलना चाहिए।|Aapki Property Ko Sahi Buyer Milna Chahiye.
Share details & photos|जानकारी और तस्वीरें भेजें|Details aur Photos Bhejein
We review & publish|हम जाँचकर प्रकाशित करते हैं|Hum Check Karke Publish Karte Hain
Meet interested buyers|इच्छुक खरीदारों से मिलें|Interested Buyers Se Milein
Real Estate Solutions, Built Around You.|आपकी ज़रूरत के अनुसार रियल एस्टेट सेवाएँ।|Aapki Zaroorat Ke Hisaab Se Real Estate Services.
Buy Property|प्रॉपर्टी खरीदें|Property Khareedein
Sell Property|प्रॉपर्टी बेचें|Property Bechein
Property Consultation|प्रॉपर्टी पर सलाह|Property Ki Salah
Request Consultation|सलाह के लिए अनुरोध करें|Salah Ke Liye Request Karein
Featured Properties|चुनी हुई प्रॉपर्टी|Featured Properties
Curated selection|ख़ास चुनाव|Khaas Selection
Latest Properties|नई प्रॉपर्टी|Nayi Properties
Just listed|हाल में लिस्ट हुई|Abhi List Hui
New listings are on their way.|नई लिस्टिंग जल्द आएँगी।|Nayi Listings Jald Aayengi.
No recent listings in this category.|इस श्रेणी में हाल की कोई लिस्टिंग नहीं है।|Is Category Mein Abhi Koi Nayi Listing Nahi Hai.
Why Rivano|रिवानो क्यों|Rivano Kyun
The Rivano Advantage|रिवानो के साथ क्या ख़ास है|Rivano Ke Saath Kya Khaas Hai
How we work with every buyer, seller and partner.|हम खरीदारों, विक्रेताओं और पार्टनरों के साथ कैसे काम करते हैं।|Hum buyers, sellers aur partners ke saath kaise kaam karte hain.
Personalised assistance|व्यक्तिगत सहायता|Personal Madad
Transparent communication|स्पष्ट जानकारी|Saaf Jankari
Local market knowledge|स्थानीय बाज़ार की समझ|Local Market Ki Samajh
Dedicated broker support|ब्रोकर की सहायता|Broker Ki Madad
Convenient site visits|सुविधाजनक प्रॉपर्टी दौरे|Aasaan Site Visits
Responsible listings|जाँची हुई लिस्टिंग|Jaanch Ke Baad Listing
Support throughout|हर कदम पर सहायता|Har Kadam Par Madad
Regions|क्षेत्र|Ilaake
Regions we serve|हमारे सेवा क्षेत्र|Jahaan Hum Kaam Karte Hain
Explore Properties Near You|अपने पास की प्रॉपर्टी देखें|Apne Paas Ki Properties Dekhein
All locations|सभी इलाके|Sabhi Ilaake
Enquire for properties|प्रॉपर्टी के बारे में पूछें|Property Ke Baare Mein Poochhein
Browse published listings by district and town.|ज़िले और शहर के अनुसार लिस्टिंग देखें।|Zile aur shehar ke hisaab se listings dekhein.
Know before you buy|खरीदने से पहले जानें|Khareedne Se Pehle Jaanein
Important Property Resources|प्रॉपर्टी के ज़रूरी संसाधन|Zaroori Property Resources
Read the guide|गाइड पढ़ें|Guide Padhein
Official portals|आधिकारिक पोर्टल|Official Portals
Understanding property documents|प्रॉपर्टी के दस्तावेज़ समझें|Property Documents Samjhein
Client stories|ग्राहकों के अनुभव|Customers Ke Experiences
Happy Customers. Lasting Relationships.|खुश ग्राहक, लंबे रिश्ते।|Khush Customers, Lambe Rishte.
Reviews from our customers will appear here once they have been shared and approved.|ग्राहकों की समीक्षाएँ मंज़ूरी के बाद यहाँ दिखाई देंगी।|Customer reviews approval ke baad yahan dikhenge.
Consultation|परामर्श|Salah
Let’s Find the Right Property for You.|आइए, आपके लिए सही प्रॉपर्टी खोजें।|Chaliye, Aapke Liye Sahi Property Dhoondhein.
Request a call back|वापस कॉल करने का अनुरोध करें|Call Back Ki Request Karein
Full name|पूरा नाम|Poora Naam
Mobile number|मोबाइल नंबर|Mobile Number
Phone|फ़ोन|Phone
Email|ईमेल|Email
(optional)|(वैकल्पिक)|(optional)
I am interested in|मुझे इसमें रुचि है|Mujhe Ismein Interest Hai
A consultation|सलाह लेने में|Salah Lene Mein
Preferred district|पसंदीदा ज़िला|Pasand Ka Zila
Preferred location|पसंदीदा इलाका|Pasand Ka Ilaaka
Budget|बजट|Budget
Select budget|बजट चुनें|Budget Chunein
Not decided|तय नहीं किया|Abhi Tay Nahi
Additional requirements|अन्य ज़रूरतें|Aur Kya Chahiye
Speak to Rivano Realty|रिवानो रियल्टी से बात करें|Rivano Realty Se Baat Karein
Questions about buying, selling or a listing — we are happy to help.|खरीद, बिक्री या लिस्टिंग के बारे में कोई सवाल है? हम मदद करेंगे।|Khareedne, bechne ya listing ka koi sawaal hai? Hum madad karenge.
General enquiries|सामान्य पूछताछ|General Sawaal
Buying a property|प्रॉपर्टी खरीदना|Property Khareedna
Selling a property|प्रॉपर्टी बेचना|Property Bechna
Broker & vendor partnerships|ब्रोकर और विक्रेता साझेदारी|Broker aur Vendor Partnership
Just saying hello|हमसे जुड़ें|Humse Judein
Website issues|वेबसाइट की समस्याएँ|Website Ki Problems
Get in touch|संपर्क करें|Baat Karein
Message|संदेश|Message
Send enquiry|पूछताछ भेजें|Enquiry Bhejein
About Rivano Realty|रिवानो रियल्टी के बारे में|Rivano Realty Ke Baare Mein
Frequently asked questions|अक्सर पूछे जाने वाले सवाल|Aksar Pooche Jaane Wale Sawaal
For property owners|प्रॉपर्टी मालिकों के लिए|Property Owners Ke Liye
Submit your property in a few minutes. Our team reviews every submission before it is listed.|कुछ मिनटों में प्रॉपर्टी का विवरण भेजें। हमारी टीम लिस्टिंग से पहले हर आवेदन की समीक्षा करती है।|Kuch minutes mein property details bhejein. Listing se pehle hamari team har application check karti hai.
Submit property details|प्रॉपर्टी का विवरण भेजें|Property Details Bhejein
Rivano Realty reviews the submission|रिवानो रियल्टी आवेदन की समीक्षा करती है|Rivano Realty Application Check Karti Hai
Approved property gets listed|मंज़ूरी मिलने पर प्रॉपर्टी लिस्ट होती है|Approval Ke Baad Property List Hoti Hai
Authorised brokers assist interested buyers|अधिकृत ब्रोकर इच्छुक खरीदारों की मदद करते हैं|Approved Brokers Interested Buyers Ki Madad Karte Hain
Rivano Realty coordinates the transaction|रिवानो रियल्टी लेन-देन में सहयोग करती है|Rivano Realty Deal Mein Madad Karti Hai
Your details|आपकी जानकारी|Aapki Details
Property & location|प्रॉपर्टी और स्थान|Property aur Location
Specifications & price|विवरण और कीमत|Details aur Price
Photos & documents|तस्वीरें और दस्तावेज़|Photos aur Documents
Consent|सहमति|Sahmati
You are the|आप हैं|Aap Hain
Owner|मालिक|Owner
Co-owner|सह-मालिक|Co-owner
Family member of owner|मालिक के परिवार के सदस्य|Owner Ke Family Member
Authorised representative|अधिकृत प्रतिनिधि|Approved Representative
Property title|प्रॉपर्टी का शीर्षक|Property Title
Total area|कुल क्षेत्रफल|Kul Area
Expected price (₹)|अपेक्षित कीमत (₹)|Expected Price (₹)
About the property|प्रॉपर्टी के बारे में|Property Ke Baare Mein
Property photographs|प्रॉपर्टी की तस्वीरें|Property Ki Photos
Supporting documents|सहायक दस्तावेज़|Supporting Documents
Back|पीछे|Peechhe
Continue|आगे बढ़ें|Aage Badhein
Submit property|प्रॉपर्टी भेजें|Property Submit Karein
Select|चुनें|Chunein
Area|क्षेत्रफल|Area
Rate|दर|Rate
Price on request|पूछने पर कीमत|Price Poochhein
Featured|चुनिंदा|Featured
Sample|नमूना|Sample
Verified|सत्यापित|Verified
View details|विवरण देखें|Details Dekhein
Request Information|जानकारी माँगें|Jankari Maangein
Schedule Site Visit|प्रॉपर्टी का दौरा तय करें|Site Visit Schedule Karein
Similar properties|मिलती-जुलती प्रॉपर्टी|Milti-julti Properties
You may also like|ये भी पसंद आ सकती हैं|Ye Bhi Pasand Aa Sakti Hain
Your name|आपका नाम|Aapka Naam
City|शहर|Shehar
Email or phone|ईमेल या फ़ोन|Email Ya Phone
Your rating|आपकी रेटिंग|Aapki Rating
Service used|ली गई सेवा|Kaunsi Service Li
Your review|आपकी समीक्षा|Aapka Review
Submit review|समीक्षा भेजें|Review Bhejein
Other|अन्य|Doosra
Close|बंद करें|Band Karein
Previous photo|पिछली तस्वीर|Pichhli Photo
Next photo|अगली तस्वीर|Agli Photo
Previous reviews|पिछली समीक्षाएँ|Pichhle Reviews
Next reviews|अगली समीक्षाएँ|Agle Reviews
Homes, plots, farmhouses & land|घर, प्लॉट, फार्महाउस और ज़मीन|Ghar, Plots, Farmhouses aur Zameen
Location|स्थान|Ilaaka
Breadcrumb|पेज का रास्ता|Page Ka Raasta
Category|श्रेणी|Category
Overview|एक नज़र में|Ek Nazar Mein
Property ID|प्रॉपर्टी आईडी|Property ID
Availability|उपलब्धता|Availability
Available|उपलब्ध|Available
Sold|बिक चुकी|Bik Chuki
Booked|बुक हो चुकी|Booked
Under negotiation|बातचीत जारी है|Baat-cheet Chal Rahi Hai
Village / locality|गाँव या इलाका|Gaon Ya Ilaaka
Asking price|माँगी गई कीमत|Maangi Gayi Price
Price per unit|प्रति इकाई कीमत|Har Unit Ki Price
Verification|सत्यापन|Verification
Verified by Rivano Realty|रिवानो रियल्टी द्वारा सत्यापित|Rivano Realty Ne Verify Kiya
Agricultural land details|कृषि भूमि का विवरण|Kheti Ki Zameen Ki Details
Farmhouse details|फार्महाउस का विवरण|Farmhouse Ki Details
Apartment details|अपार्टमेंट का विवरण|Apartment Ki Details
Plot details|प्लॉट का विवरण|Plot Ki Details
Home details|घर का विवरण|Ghar Ki Details
Property details|प्रॉपर्टी का विवरण|Property Ki Details
Specifications|विशेषताएँ|Specifications
Property highlights|प्रॉपर्टी की ख़ास बातें|Property Ki Khaas Baatein
Investment details|निवेश का विवरण|Investment Ki Details
Distances & connectivity|दूरी और आने-जाने की सुविधा|Doori aur Connectivity
Suitable uses|किस काम के लिए उपयुक्त|Kin Kaamon Ke Liye Sahi
Open in Google Maps|Google Maps में देखें|Google Maps Mein Dekhein
Video walkthrough|वीडियो टूर|Video Tour
Drone footage|ड्रोन वीडियो|Drone Video
Photographs available on request.|अनुरोध करने पर तस्वीरें उपलब्ध हैं।|Maangne Par Photos Mil Sakti Hain.
Property photos|प्रॉपर्टी की तस्वीरें|Property Ki Photos
Enquire about this property|इस प्रॉपर्टी के बारे में पूछें|Is Property Ke Baare Mein Poochhein
Irrigation|सिंचाई|Sinchai
Road access|सड़क की सुविधा|Road Access
Electricity|बिजली|Bijli
Furnishing|फ़र्निशिंग|Furnishing
Unfurnished|बिना फ़र्नीचर|Bina Furniture
Semi-furnished|आंशिक फ़र्नीचर|Thoda Furniture
Furnished|फ़र्नीचर सहित|Furniture Ke Saath
Parking|पार्किंग|Parking
Land-use status|भूमि उपयोग की स्थिति|Zameen Ke Istemaal Ki Sthiti
Dimensions|माप|Maap
Carpet area (sq ft)|कारपेट क्षेत्रफल (वर्ग फ़ुट)|Carpet Area (sq ft)
Min carpet area (sq ft)|न्यूनतम कारपेट क्षेत्रफल (वर्ग फ़ुट)|Minimum Carpet Area (sq ft)
Floor|मंज़िल|Manzil
Bedrooms|बेडरूम|Bedrooms
Bathrooms|बाथरूम|Bathrooms
Garden|बगीचा|Bagicha
Swimming pool|स्विमिंग पूल|Swimming Pool
sq ft|वर्ग फ़ुट|sq ft
acre|एकड़|Acre
guntha|गुंठा|Guntha
sq m|वर्ग मीटर|sq m
Yes|हाँ|Haan
No|नहीं|Nahi
Required|ज़रूरी|Zaroori
Discover homes, plots, farms and investment properties that match your requirements.|अपनी ज़रूरत के अनुसार घर, प्लॉट, खेत और निवेश की प्रॉपर्टी खोजें।|Apni zaroorat ke hisaab se ghar, plots, khet aur investment properties dhoondhein.
Submit your property for review and connect with interested buyers through Rivano Realty.|अपनी प्रॉपर्टी समीक्षा के लिए भेजें और रिवानो रियल्टी के ज़रिए इच्छुक खरीदारों से जुड़ें।|Apni property review ke liye bhejein aur Rivano Realty ke zariye interested buyers se judein.
Understand the options available to you and make informed property decisions.|अपने विकल्प समझें और सही जानकारी के साथ प्रॉपर्टी का फ़ैसला करें।|Apne options samjhein aur poori jankari ke saath property ka faisla karein.
One point of contact who understands your requirement from the first conversation.|पहली बातचीत से आपकी ज़रूरत समझने वाला एक संपर्क।|Pehli baat se aapki zaroorat samajhne wala ek contact.
Clear information about each property, its price and the next steps.|हर प्रॉपर्टी, उसकी कीमत और अगले कदम के बारे में स्पष्ट जानकारी।|Har property, uski price aur agle steps ki saaf jankari.
Grounded in the towns, talukas and villages we serve.|जिन शहरों, तालुकों और गाँवों में हम काम करते हैं, उनकी अच्छी समझ।|Jin shehron, talukon aur gaon mein hum kaam karte hain, unki achhi samajh.
Approved brokers work assigned enquiries through to a decision.|अधिकृत ब्रोकर सौंपी गई पूछताछ में फ़ैसले तक मदद करते हैं।|Approved brokers assigned enquiries par faisle tak madad karte hain.
Request a visit online; our team confirms a time that suits you.|ऑनलाइन दौरे का अनुरोध करें। हमारी टीम आपकी सुविधा का समय तय करेगी।|Online visit request karein. Hamari team aapki suvidha ka time tay karegi.
Seller submissions are reviewed before they are published.|विक्रेताओं के आवेदन प्रकाशित होने से पहले जाँचे जाते हैं।|Sellers ki submissions publish hone se pehle check hoti hain.
Help from first enquiry to the closing of the transaction.|पहली पूछताछ से लेन-देन पूरा होने तक सहायता।|Pehli enquiry se deal poori hone tak madad.
Share your requirement and a Rivano Realty property advisor will contact you.|अपनी ज़रूरत बताएँ। रिवानो रियल्टी का प्रॉपर्टी सलाहकार आपसे संपर्क करेगा।|Apni zaroorat batayein. Rivano Realty ka property advisor aapse baat karega.
I agree to be contacted by Rivano Realty about my enquiry. See our|मैं अपनी पूछताछ के बारे में रिवानो रियल्टी से संपर्क किए जाने के लिए सहमत हूँ। हमारी नीति देखें:|Main apni enquiry ke baare mein Rivano Realty se contact ke liye sahmat hoon. Hamari policy dekhein:
Our team will request photographs and documents after reviewing your submission.|आवेदन की समीक्षा के बाद हमारी टीम तस्वीरें और दस्तावेज़ माँगेगी।|Application review ke baad hamari team photos aur documents maangegi.
Thank you. Your property submission was received and will be reviewed by our team.|धन्यवाद। आपकी प्रॉपर्टी का विवरण मिल गया है। हमारी टीम इसकी समीक्षा करेगी।|Dhanyavaad. Aapki property details mil gayi hain. Hamari team inhe review karegi.
Your site visit request was received. Our team will confirm availability.|दौरे का अनुरोध मिल गया है। हमारी टीम उपलब्धता की पुष्टि करेगी।|Aapki site visit request mil gayi hai. Hamari team availability confirm karegi.
Thank you. Your request was received and a property advisor will contact you.|धन्यवाद। अनुरोध मिल गया है। प्रॉपर्टी सलाहकार आपसे संपर्क करेगा।|Dhanyavaad. Aapki request mil gayi hai. Property advisor aapse baat karega.
Thank you. Your enquiry was received.|धन्यवाद। आपकी पूछताछ मिल गई है।|Dhanyavaad. Aapki enquiry mil gayi hai.
Thank you. Your review was submitted for moderation.|धन्यवाद। आपकी समीक्षा जाँच के लिए भेज दी गई है।|Dhanyavaad. Aapka review approval ke liye bhej diya gaya hai.
Submissions are temporarily unavailable. We could not confirm receipt of your message.|फ़ॉर्म अस्थायी रूप से उपलब्ध नहीं है। संदेश मिलने की पुष्टि नहीं हो सकी।|Form abhi available nahi hai. Message milne ki pushti nahi ho saki.
Too many submissions. Please try again in a few minutes.|बहुत सारे आवेदन भेजे गए हैं। कुछ मिनट बाद फिर कोशिश करें।|Bahut saari submissions hui hain. Kuch minute baad phir koshish karein.
Listing not found.|लिस्टिंग नहीं मिली।|Listing Nahi Mili.
Listings are temporarily unavailable. Please try again.|लिस्टिंग अभी उपलब्ध नहीं हैं। कृपया फिर से कोशिश करें।|Listings abhi available nahi hain. Dobara koshish karein.
Something went wrong. Please try again.|कुछ गड़बड़ हुई। कृपया फिर से कोशिश करें।|Kuch gadbad hui. Dobara koshish karein.
Listings are temporarily unavailable. Please check back soon.|लिस्टिंग अभी उपलब्ध नहीं हैं। कुछ समय बाद फिर देखें।|Listings abhi available nahi hain. Thodi der baad phir dekhein.
Beyond Properties.|प्रॉपर्टी से आगे।|Property Se Aage.
Discover Possibilities.|संभावनाएँ खोजें।|Sambhavnayein Khojein.
Discover exceptional homes, valuable land and investment opportunities with Rivano Realty.|रिवानो रियल्टी के साथ बेहतरीन घर, कीमती ज़मीन और निवेश के अवसर खोजें।|Rivano Realty ke saath behtareen ghar, keemti zameen aur investment ke mauke khojein.
I want to|मैं चाहता/चाहती हूँ|Main chahta/chahti hoon
District, taluka or locality|ज़िला, तालुका या इलाका|District, taluka ya ilaaka
Any budget|कोई भी बजट|Koi bhi budget
Under ₹20 Lakh|₹20 लाख से कम|₹20 Lakh se kam
₹20 Lakh – ₹50 Lakh|₹20 लाख – ₹50 लाख|₹20 Lakh – ₹50 Lakh
₹50 Lakh – ₹1 Cr|₹50 लाख – ₹1 करोड़|₹50 Lakh – ₹1 Crore
₹1 Cr – ₹5 Cr|₹1 करोड़ – ₹5 करोड़|₹1 Crore – ₹5 Crore
Above ₹5 Cr|₹5 करोड़ से अधिक|₹5 Crore se zyada
Search|खोजें|Search Karein
Scroll|नीचे देखें|Neeche Dekhein
A world of properties.|प्रॉपर्टी की एक पूरी दुनिया।|Properties ki ek poori duniya.
Homes, land and workplaces across the region — choose where your story begins.|पूरे क्षेत्र में घर, ज़मीन और कार्यस्थल — चुनें आपकी कहानी कहाँ से शुरू हो।|Poore ilaake mein ghar, zameen aur workplaces — chuniye aapki kahani kahan se shuru ho.
Discover|खोजें|Discover Karein
Exceptional opportunities.|बेहतरीन अवसर।|Behtareen Mauke.
Handpicked homes, land and investments — saved, shared and visited at your pace.|चुने हुए घर, ज़मीन और निवेश — अपनी सुविधा से सेव करें, शेयर करें और देखें।|Chune hue ghar, zameen aur investments — apni suvidha se save, share aur visit karein.
Our next listings are being prepared. Tell us what you need and we will find it for you.|हमारी अगली लिस्टिंग तैयार हो रही हैं। बताइए आपको क्या चाहिए, हम आपके लिए खोजेंगे।|Hamari agli listings taiyaar ho rahi hain. Bataiye aapko kya chahiye, hum aapke liye khojenge.
Latest|नवीनतम|Latest
Land & investment|ज़मीन और निवेश|Zameen aur Investment
By location|इलाके के अनुसार|Location ke hisaab se
Saved|सेव की गई|Saved
Layout|लेआउट|Layout
Grid view|ग्रिड व्यू|Grid View
List view|सूची व्यू|List View
No saved properties yet. Tap the heart on any property to keep it here.|अभी कोई सेव की गई प्रॉपर्टी नहीं है। किसी भी प्रॉपर्टी पर दिल का निशान दबाएँ।|Abhi koi saved property nahi hai. Kisi bhi property par heart dabaiye.
Request details|जानकारी माँगें|Details Maangein
Schedule a site visit|साइट विज़िट तय करें|Site Visit Fix Karein
Status|स्थिति|Status
Water|पानी|Paani
Tell us what you are looking for|बताइए आप क्या खोज रहे हैं|Bataiye aap kya dhoondh rahe hain
Share your budget, preferred location and property type. A Rivano advisor will contact you with suitable options as they become available.|अपना बजट, पसंदीदा इलाका और प्रॉपर्टी का प्रकार बताएँ। उपयुक्त विकल्प मिलते ही रिवानो सलाहकार आपसे संपर्क करेंगे।|Apna budget, pasandida location aur property type batayein. Sahi options milte hi Rivano advisor aapse contact karenge.
Share my requirement|मेरी ज़रूरत भेजें|Meri Requirement Bhejein
The Rivano experience|रिवानो अनुभव|Rivano Experience
Real Estate.|रियल एस्टेट।|Real Estate.
Real Relationships.|सच्चे रिश्ते।|Sacche Rishte.
How we work with every buyer, seller and partner — from the first conversation to the final signature.|हर खरीदार, विक्रेता और पार्टनर के साथ हम कैसे काम करते हैं — पहली बातचीत से अंतिम हस्ताक्षर तक।|Har buyer, seller aur partner ke saath hum kaise kaam karte hain — pehli baat se aakhri signature tak.
Understand your requirements|आपकी ज़रूरतें समझना|Aapki zarooratein samajhna
We listen first — budget, location, purpose and timeline.|हम पहले सुनते हैं — बजट, इलाका, उद्देश्य और समय-सीमा।|Hum pehle sunte hain — budget, location, purpose aur timeline.
Discover suitable properties|उपयुक्त प्रॉपर्टी खोजना|Sahi properties dhoondhna
A shortlist of reviewed listings that genuinely fit.|जाँची गई लिस्टिंग की छोटी सूची जो सच में फिट हो।|Reviewed listings ki shortlist jo sach mein fit ho.
Arrange site visits|साइट विज़िट की व्यवस्था|Site visits arrange karna
In person or by video call, at a time that suits you.|व्यक्तिगत रूप से या वीडियो कॉल पर, आपकी सुविधा के समय।|Khud aakar ya video call par, aapke suvidha ke time par.
Coordinate documentation & due diligence|दस्तावेज़ और जाँच-पड़ताल का समन्वय|Documents aur due diligence coordinate karna
We organise the paperwork and connect you with the right professionals.|हम कागज़ी काम व्यवस्थित करते हैं और सही विशेषज्ञों से जोड़ते हैं।|Hum paperwork sambhalte hain aur sahi professionals se jodte hain.
Support transaction completion|सौदा पूरा होने तक सहयोग|Deal poori hone tak support
Through negotiation, agreement and registration.|मोलभाव, समझौते और रजिस्ट्रेशन तक।|Negotiation, agreement aur registration tak.
Real estate solutions, built around you.|आपके लिए बनाए गए रियल एस्टेट समाधान।|Aapke liye bane real estate solutions.
Questions|सवाल|Sawaal
Frequently asked questions.|अक्सर पूछे जाने वाले सवाल।|Aksar pooche jaane wale sawaal.
How do I list my property with Rivano Realty?|रिवानो रियल्टी पर अपनी प्रॉपर्टी कैसे लिस्ट करूँ?|Rivano Realty par apni property kaise list karun?
Use “List Your Property” to share the details, location and photographs. Our team reviews every submission before it is published.|“अपनी प्रॉपर्टी लिस्ट करें” से जानकारी, इलाका और फ़ोटो भेजें। प्रकाशित करने से पहले हमारी टीम हर सबमिशन जाँचती है।|“List Your Property” se details, location aur photos bhejein. Publish karne se pehle hamari team har submission check karti hai.
Can I visit a property before deciding?|क्या मैं फ़ैसला करने से पहले प्रॉपर्टी देख सकता हूँ?|Kya main decide karne se pehle property dekh sakta hoon?
Yes. Request a site visit from any property page. Our team confirms a time that suits you, in person or by video call.|हाँ। किसी भी प्रॉपर्टी पेज से साइट विज़िट माँगें। हमारी टीम आपकी सुविधा का समय तय करेगी, व्यक्तिगत रूप से या वीडियो कॉल पर।|Haan. Kisi bhi property page se site visit request karein. Hamari team aapke suvidha ka time confirm karegi, khud aakar ya video call par.
Which areas do you serve?|आप किन इलाकों में सेवा देते हैं?|Aap kin ilaakon mein service dete hain?
We currently focus on Nagpur and the surrounding talukas. Tell us your requirement if you are looking elsewhere.|फ़िलहाल हम नागपुर और आसपास के तालुकों पर ध्यान देते हैं। कहीं और खोज रहे हों तो अपनी ज़रूरत बताएँ।|Abhi hum Nagpur aur aas-paas ke talukon par focus karte hain. Kahin aur dhoondh rahe hain to apni requirement batayein.
Do you help with documents?|क्या आप दस्तावेज़ों में मदद करते हैं?|Kya aap documents mein help karte hain?
We coordinate the documents involved in a transaction and point you to the official land-record portals. Title verification should be done by a qualified advocate.|हम सौदे से जुड़े दस्तावेज़ों का समन्वय करते हैं और आधिकारिक भूमि-अभिलेख पोर्टल बताते हैं। मालिकाना हक़ की जाँच योग्य वकील से कराएँ।|Hum deal ke documents coordinate karte hain aur official land-record portals batate hain. Title verification qualified advocate se karwayein.
Happy Customers, Happy Homes.|खुश ग्राहक, खुशहाल घर।|Khush Customers, Khushhaal Ghar.
Your next chapter|आपका अगला अध्याय|Aapka Agla Chapter
Your Next Chapter|आपका अगला अध्याय|Aapka Agla Chapter
Begins Here.|यहीं से शुरू होता है।|Yahin Se Shuru Hota Hai.
Whether you are buying, selling or simply exploring, we are ready when you are.|आप खरीद रहे हों, बेच रहे हों या बस देख रहे हों, हम तैयार हैं।|Aap khareed rahe hon, bech rahe hon ya bas dekh rahe hon, hum taiyaar hain.
Find Your Property|अपनी प्रॉपर्टी खोजें|Apni Property Khojein
Speak With Our Team|हमारी टीम से बात करें|Hamari Team Se Baat Karein
Residential|आवासीय|Residential
Land & farms|ज़मीन और खेत|Zameen aur Khet
Commercial|व्यावसायिक|Commercial
Government resources|सरकारी संसाधन|Sarkari Resources
Browse|देखें|Dekhein
Menu|मेनू|Menu
Properties · People · Possibilities|प्रॉपर्टी · लोग · संभावनाएँ|Properties · People · Possibilities
Review & submit|जाँचें और भेजें|Check karke Bhejein
Please check your details before submitting.|भेजने से पहले अपनी जानकारी जाँच लें।|Bhejne se pehle apni details check kar lein.
`.trim().split('\n').map(line => {
    const [english, hindi, hinglish] = line.split('|');
    return [english.toLowerCase(), { hi: hindi, 'hi-Latn': hinglish }];
  }));

  const marathi = new Map(`
Home|मुखपृष्ठ
Properties|मालमत्ता
Property|मालमत्ता
Services|सेवा
Important Links|महत्त्वाचे दुवे
Locations|परिसर
About Us|आमच्याबद्दल
Contact Us|संपर्क साधा
Partner Login|भागीदार लॉगिन
Broker login|दलाल लॉगिन
Vendor login|विक्रेता लॉगिन
Assigned leads & site visits|सोपवलेल्या चौकशा आणि मालमत्ता भेटी
Your listings & enquiries|तुमच्या जाहिराती आणि चौकशा
List Your Property|तुमची मालमत्ता नोंदवा
All properties|सर्व मालमत्ता
View all properties|सर्व मालमत्ता पहा
Browse all properties|सर्व मालमत्ता पहा
All property resources|मालमत्तेसंबंधी सर्व साधने
Language|भाषा
Change language|भाषा बदला
Choose language|भाषा निवडा
Skip to content|मुख्य मजकुरावर जा
Open menu|मेनू उघडा
Main|मुख्य मेनू
Quick links|जलद दुवे
Buy|खरेदी
Sell|विक्री
Call|फोन करा
Call now|आता फोन करा
Contact|संपर्क
Buying|खरेदी
Selling|विक्री
Partners|भागीदार
Resources|उपयुक्त साधने
All resources|सर्व साधने
Share your experience|तुमचा अनुभव सांगा
Privacy policy|गोपनीयता धोरण
Terms & conditions|अटी व शर्ती
Sitemap|साइट नकाशा
Report a website issue|वेबसाइटची समस्या कळवा
Rivano Realty helps families and investors discover, buy and sell homes, plots, farmhouses and land.|रिवानो रियल्टी कुटुंबांना आणि गुंतवणूकदारांना घरे, भूखंड, फार्महाऊस आणि जमीन शोधण्यात, खरेदी करण्यात आणि विकण्यात मदत करते.
Your Vision.|तुमचे स्वप्न.
Your Property.|तुमची मालमत्ता.
Your Future.|तुमचे भविष्य.
Homes, plots, farmhouses & land|घरे, भूखंड, फार्महाऊस आणि जमीन
Discover exceptional homes, plots, farmhouses and investment opportunities with Rivano Realty.|रिवानो रियल्टीसोबत उत्तम घरे, भूखंड, फार्महाऊस आणि गुंतवणुकीच्या संधी शोधा.
Explore Properties|मालमत्ता पहा
Sell Your Property|तुमची मालमत्ता विका
Speak to a Property Expert|मालमत्ता तज्ज्ञाशी बोला
Serving|सेवा क्षेत्र
Regions served|सेवा देत असलेले भाग
Nagpur|नागपूर
Maharashtra|महाराष्ट्र
Nagpur Urban|नागपूर शहर
Nagpur Rural|नागपूर ग्रामीण
Hingna|हिंगणा
Kamptee|कामठी
Kalmeshwar|कळमेश्वर
Katol|काटोल
Narkhed|नरखेड
Savner|सावनेर
Parseoni|पारशिवनी
Ramtek|रामटेक
Mauda|मौदा
Kuhi|कुही
Umred|उमरेड
Bhiwapur|भिवापूर
Property types|मालमत्तेचे प्रकार
Find your kind of place.|तुमच्या पसंतीची जागा शोधा.
From city apartments to irrigated farmland — explore by what you are looking for.|शहरातील सदनिकांपासून सिंचन असलेल्या शेतजमिनीपर्यंत, तुमच्या गरजेनुसार मालमत्ता शोधा.
Flats & Apartments|फ्लॅट आणि सदनिका
Residential Plots|निवासी भूखंड
NA Plots|बिगरशेती भूखंड (NA)
Farmhouses|फार्महाऊस
Farms & Agricultural Land|शेती आणि शेतजमीन
Independent Houses|स्वतंत्र घरे
Villas|व्हिला
Commercial Properties|व्यावसायिक मालमत्ता
Industrial Properties|औद्योगिक मालमत्ता
Explore|पहा
Property category|मालमत्तेचा प्रकार
All categories|सर्व प्रकार
Any category|कोणताही प्रकार
Select a category|प्रकार निवडा
State|राज्य
District|जिल्हा
Taluka|तालुका
Any district|कोणताही जिल्हा
Any taluka|कोणताही तालुका
Village or locality|गाव किंवा परिसर
Budget, area & more filters|बजेट, क्षेत्रफळ आणि इतर निकष
Min budget|किमान बजेट
Max budget|कमाल बजेट
No minimum|किमान मर्यादा नाही
No maximum|कमाल मर्यादा नाही
Min area|किमान क्षेत्रफळ
Max area|कमाल क्षेत्रफळ
Area unit|क्षेत्रफळाचे एकक
Sort by|क्रम लावा
Recommended|शिफारस केलेले
Newest|सर्वांत नवीन
Price: low to high|किंमत: कमी ते जास्त
Price: high to low|किंमत: जास्त ते कमी
Any|कोणतेही
Search properties|मालमत्ता शोधा
Properties for sale|विक्रीसाठी मालमत्ता
No properties match yet.|सध्या जुळणारी मालमत्ता नाही.
Tell us what you are looking for and our team will get in touch when a suitable property becomes available.|तुमची गरज सांगा. योग्य मालमत्ता उपलब्ध झाल्यावर आमची टीम तुमच्याशी संपर्क साधेल.
Share your requirement|तुमची गरज सांगा
Clear filters|निकष काढा
WhatsApp us|WhatsApp वर संपर्क करा
For owners|मालकांसाठी
Every submission reviewed before listing|प्रत्येक अर्जाची जाहिरात करण्यापूर्वी पडताळणी केली जाते
Your property deserves the right buyer.|तुमच्या मालमत्तेला योग्य खरेदीदार मिळायला हवा.
List your home, plot or farmland with Rivano Realty. We review it, present it beautifully and work with approved brokers to find serious buyers.|तुमचे घर, भूखंड किंवा शेतजमीन रिवानो रियल्टीकडे नोंदवा. आम्ही माहितीची पडताळणी करतो, मालमत्ता नीट सादर करतो आणि इच्छुक खरेदीदार शोधण्यासाठी मान्यताप्राप्त दलालांसोबत काम करतो.
Share details & photos|माहिती आणि फोटो पाठवा
We review & publish|तपासून जाहिरात प्रकाशित करतो
Meet interested buyers|इच्छुक खरेदीदारांना भेटा
Real Estate Solutions, Built Around You.|तुमच्या गरजेनुसार मालमत्ता सेवा.
Buy Property|मालमत्ता खरेदी करा
Sell Property|मालमत्ता विका
Property Consultation|मालमत्तेबाबत सल्ला
Request Consultation|सल्ल्यासाठी विनंती करा
Featured Properties|निवडक मालमत्ता
Curated selection|निवडक पर्याय
Latest Properties|नवीन मालमत्ता
Just listed|नुकत्याच नोंदवलेल्या
New listings are on their way.|नवीन जाहिराती लवकरच येतील.
Why Rivano|रिवानो का निवडावे
The Rivano Advantage|रिवानोची खासियत
How we work with every buyer, seller and partner.|खरेदीदार, विक्रेते आणि भागीदारांसोबत आम्ही कसे काम करतो.
Personalised assistance|वैयक्तिक मदत
Transparent communication|स्पष्ट संवाद
Local market knowledge|स्थानिक बाजारपेठेची माहिती
Dedicated broker support|दलालाची मदत
Convenient site visits|सोयीच्या मालमत्ता भेटी
Responsible listings|पडताळलेल्या जाहिराती
Support throughout|प्रत्येक टप्प्यावर मदत
Regions|भाग
Regions we serve|आमची सेवा क्षेत्रे
Explore Properties Near You|तुमच्या जवळच्या मालमत्ता पहा
All locations|सर्व परिसर
Enquire for properties|मालमत्तेबाबत चौकशी करा
Browse published listings by district and town.|जिल्हा आणि शहरानुसार प्रकाशित जाहिराती पहा.
Know before you buy|खरेदीपूर्वी जाणून घ्या
Important Property Resources|मालमत्तेसंबंधी महत्त्वाचे दुवे
Read the guide|मार्गदर्शिका वाचा
Official portals|अधिकृत संकेतस्थळे
Understanding property documents|मालमत्तेची कागदपत्रे समजून घ्या
Client stories|ग्राहकांचे अनुभव
Happy Customers. Lasting Relationships.|समाधानी ग्राहक, टिकणारी नाती.
Reviews from our customers will appear here once they have been shared and approved.|ग्राहकांचे अभिप्राय मंजूर झाल्यानंतर येथे दिसतील.
Consultation|सल्लामसलत
Let’s Find the Right Property for You.|चला, तुमच्यासाठी योग्य मालमत्ता शोधूया.
Request a call back|परत फोन करण्याची विनंती करा
Full name|पूर्ण नाव
Mobile number|मोबाइल क्रमांक
Phone|फोन
Email|ईमेल
(optional)|(ऐच्छिक)
I am interested in|मला यात रस आहे
A consultation|सल्ला घेणे
Preferred district|पसंतीचा जिल्हा
Preferred location|पसंतीचा परिसर
Budget|बजेट
Select budget|बजेट निवडा
Not decided|अजून ठरले नाही
Additional requirements|इतर गरजा
Speak to Rivano Realty|रिवानो रियल्टीशी बोला
Questions about buying, selling or a listing — we are happy to help.|खरेदी, विक्री किंवा जाहिरातीबद्दल प्रश्न आहेत? आम्ही मदतीसाठी आहोत.
General enquiries|सर्वसाधारण चौकशी
Buying a property|मालमत्ता खरेदी
Selling a property|मालमत्ता विक्री
Broker & vendor partnerships|दलाल आणि विक्रेता भागीदारी
Just saying hello|आमच्याशी बोला
Website issues|वेबसाइटच्या समस्या
Get in touch|संपर्क साधा
Message|संदेश
Send enquiry|चौकशी पाठवा
About Rivano Realty|रिवानो रियल्टीबद्दल
Frequently asked questions|नेहमी विचारले जाणारे प्रश्न
For property owners|मालमत्ता मालकांसाठी
Submit your property in a few minutes. Our team reviews every submission before it is listed.|काही मिनिटांत मालमत्तेची माहिती पाठवा. जाहिरात प्रकाशित करण्यापूर्वी आमची टीम प्रत्येक अर्ज तपासते.
Submit property details|मालमत्तेची माहिती पाठवा
Rivano Realty reviews the submission|रिवानो रियल्टी अर्ज तपासते
Approved property gets listed|मंजूर मालमत्तेची जाहिरात प्रकाशित होते
Authorised brokers assist interested buyers|अधिकृत दलाल इच्छुक खरेदीदारांना मदत करतात
Rivano Realty coordinates the transaction|रिवानो रियल्टी व्यवहारात समन्वय साधते
Your details|तुमची माहिती
Property & location|मालमत्ता आणि ठिकाण
Specifications & price|तपशील आणि किंमत
Photos & documents|फोटो आणि कागदपत्रे
Consent|संमती
You are the|तुम्ही आहात
Owner|मालक
Co-owner|सहमालक
Family member of owner|मालकाच्या कुटुंबातील सदस्य
Authorised representative|अधिकृत प्रतिनिधी
Property title|मालमत्तेचे शीर्षक
Total area|एकूण क्षेत्रफळ
Expected price (₹)|अपेक्षित किंमत (₹)
About the property|मालमत्तेबद्दल
Property photographs|मालमत्तेचे फोटो
Supporting documents|पूरक कागदपत्रे
Our team will request photographs and documents after reviewing your submission.|अर्ज तपासल्यानंतर आमची टीम फोटो आणि कागदपत्रे मागवेल.
Back|मागे
Continue|पुढे
Submit property|मालमत्तेची माहिती पाठवा
Select|निवडा
Area|क्षेत्रफळ
Rate|दर
Price on request|किंमत विचारल्यावर कळेल
Featured|निवडक
Sample|नमुना
Verified|पडताळलेले
View details|तपशील पहा
Request Information|माहिती मागवा
Schedule Site Visit|मालमत्ता भेट ठरवा
Similar properties|सारख्या मालमत्ता
You may also like|हे पर्यायही आवडू शकतात
Your name|तुमचे नाव
City|शहर
Email or phone|ईमेल किंवा फोन
Your rating|तुमचे रेटिंग
Service used|घेतलेली सेवा
Your review|तुमचा अभिप्राय
Submit review|अभिप्राय पाठवा
Other|इतर
Close|बंद करा
Previous photo|मागील फोटो
Next photo|पुढील फोटो
Previous reviews|मागील अभिप्राय
Next reviews|पुढील अभिप्राय
Location|ठिकाण
Category|प्रकार
Overview|थोडक्यात
Property ID|मालमत्ता क्रमांक
Availability|उपलब्धता
Available|उपलब्ध
Sold|विकलेली
Booked|आरक्षित
Under negotiation|वाटाघाटी सुरू
Village / locality|गाव किंवा परिसर
Asking price|मागितलेली किंमत
Price per unit|प्रति एकक किंमत
Verification|पडताळणी
Verified by Rivano Realty|रिवानो रियल्टीने पडताळलेले
Agricultural land details|शेतजमिनीचा तपशील
Farmhouse details|फार्महाऊसचा तपशील
Apartment details|सदनिकेचा तपशील
Plot details|भूखंडाचा तपशील
Home details|घराचा तपशील
Property details|मालमत्तेचा तपशील
Specifications|वैशिष्ट्ये
Property highlights|मालमत्तेची ठळक वैशिष्ट्ये
Investment details|गुंतवणुकीचा तपशील
Distances & connectivity|अंतर आणि दळणवळण
Suitable uses|योग्य वापर
Open in Google Maps|Google Maps मध्ये उघडा
Video walkthrough|व्हिडिओद्वारे पाहणी
Drone footage|ड्रोन व्हिडिओ
Photographs available on request.|विनंती केल्यावर फोटो मिळतील.
Property photos|मालमत्तेचे फोटो
Enquire about this property|या मालमत्तेबद्दल चौकशी करा
Irrigation|सिंचन
Road access|रस्त्याची सोय
Electricity|वीज
Furnishing|फर्निचर
Parking|पार्किंग
Land-use status|जमीन वापराचा प्रकार
Dimensions|माप
Floor|मजला
Bedrooms|शयनकक्ष
Bathrooms|स्नानगृहे
Garden|बाग
Swimming pool|जलतरण तलाव
sq ft|चौरस फूट
acre|एकर
guntha|गुंठा
sq m|चौरस मीटर
Yes|होय
No|नाही
Required|आवश्यक
Thank you. Your property submission was received and will be reviewed by our team.|धन्यवाद. तुमची मालमत्ता माहिती मिळाली आहे. आमची टीम ती तपासेल.
Your site visit request was received. Our team will confirm availability.|तुमची भेटीची विनंती मिळाली आहे. आमची टीम वेळ निश्चित करेल.
Thank you. Your request was received and a property advisor will contact you.|धन्यवाद. विनंती मिळाली आहे. मालमत्ता सल्लागार तुमच्याशी संपर्क साधेल.
Thank you. Your enquiry was received.|धन्यवाद. तुमची चौकशी मिळाली आहे.
Thank you. Your review was submitted for moderation.|धन्यवाद. तुमचा अभिप्राय पडताळणीसाठी पाठवला आहे.
Submissions are temporarily unavailable. We could not confirm receipt of your message.|फॉर्म तात्पुरता उपलब्ध नाही. तुमचा संदेश मिळाल्याची खात्री करता आली नाही.
Listing not found.|मालमत्तेची जाहिरात सापडली नाही.
Listings are temporarily unavailable. Please try again.|मालमत्तेच्या जाहिराती तात्पुरत्या उपलब्ध नाहीत. पुन्हा प्रयत्न करा.
Listings are temporarily unavailable. Please check back soon.|मालमत्तेच्या जाहिराती तात्पुरत्या उपलब्ध नाहीत. थोड्या वेळाने पुन्हा पहा.
Something went wrong. Please try again.|काहीतरी चुकले. कृपया पुन्हा प्रयत्न करा.
Beyond Properties.|मालमत्तेच्या पलीकडे.
Discover Possibilities.|शक्यता शोधा.
Discover exceptional homes, valuable land and investment opportunities with Rivano Realty.|रिवानो रियल्टीसोबत उत्तम घरे, मौल्यवान जमीन आणि गुंतवणुकीच्या संधी शोधा.
I want to|मला हवे आहे
District, taluka or locality|जिल्हा, तालुका किंवा परिसर
Any budget|कोणतेही बजेट
Under ₹20 Lakh|₹20 लाखांपेक्षा कमी
₹20 Lakh – ₹50 Lakh|₹20 लाख – ₹50 लाख
₹50 Lakh – ₹1 Cr|₹50 लाख – ₹1 कोटी
₹1 Cr – ₹5 Cr|₹1 कोटी – ₹5 कोटी
Above ₹5 Cr|₹5 कोटींपेक्षा जास्त
Search|शोधा
Scroll|खाली पहा
A world of properties.|मालमत्तांचे एक संपूर्ण विश्व.
Homes, land and workplaces across the region — choose where your story begins.|परिसरातील घरे, जमीन आणि कार्यालये — तुमची कहाणी कुठून सुरू होईल ते निवडा.
Discover|शोधा
Exceptional opportunities.|उत्तम संधी.
Handpicked homes, land and investments — saved, shared and visited at your pace.|निवडक घरे, जमीन आणि गुंतवणूक — तुमच्या सोयीने जतन करा, शेअर करा आणि पाहा.
Our next listings are being prepared. Tell us what you need and we will find it for you.|आमच्या पुढील जाहिराती तयार होत आहेत. तुम्हाला काय हवे ते सांगा, आम्ही शोधून देऊ.
Latest|नवीन
Land & investment|जमीन आणि गुंतवणूक
By location|ठिकाणानुसार
Saved|जतन केलेल्या
Layout|मांडणी
Grid view|ग्रिड दृश्य
List view|यादी दृश्य
No saved properties yet. Tap the heart on any property to keep it here.|अजून कोणतीही मालमत्ता जतन केलेली नाही. कोणत्याही मालमत्तेवरील हृदय चिन्ह दाबा.
Request details|माहिती मागवा
Schedule a site visit|भेटीची वेळ ठरवा
Status|स्थिती
Water|पाणी
Tell us what you are looking for|तुम्ही काय शोधत आहात ते सांगा
Share your budget, preferred location and property type. A Rivano advisor will contact you with suitable options as they become available.|तुमचे बजेट, पसंतीचे ठिकाण आणि मालमत्तेचा प्रकार सांगा. योग्य पर्याय मिळताच रिवानो सल्लागार संपर्क साधेल.
Share my requirement|माझी गरज पाठवा
The Rivano experience|रिवानो अनुभव
Real Estate.|रिअल इस्टेट.
Real Relationships.|खरी नाती.
How we work with every buyer, seller and partner — from the first conversation to the final signature.|प्रत्येक खरेदीदार, विक्रेता आणि भागीदारासोबत आम्ही कसे काम करतो — पहिल्या संवादापासून अंतिम सहीपर्यंत.
Understand your requirements|तुमच्या गरजा समजून घेणे
We listen first — budget, location, purpose and timeline.|आम्ही आधी ऐकतो — बजेट, ठिकाण, उद्देश आणि कालावधी.
Discover suitable properties|योग्य मालमत्ता शोधणे
A shortlist of reviewed listings that genuinely fit.|तपासलेल्या, खरोखर योग्य जाहिरातींची निवडक यादी.
Arrange site visits|भेटींचे नियोजन
In person or by video call, at a time that suits you.|प्रत्यक्ष किंवा व्हिडिओ कॉलद्वारे, तुमच्या सोयीच्या वेळी.
Coordinate documentation & due diligence|कागदपत्रे आणि पडताळणीचे समन्वय
We organise the paperwork and connect you with the right professionals.|आम्ही कागदपत्रे व्यवस्थित करतो आणि योग्य तज्ज्ञांशी जोडून देतो.
Support transaction completion|व्यवहार पूर्ण होईपर्यंत साथ
Through negotiation, agreement and registration.|वाटाघाटी, करार आणि नोंदणीपर्यंत.
Real estate solutions, built around you.|तुमच्यासाठी घडवलेले रिअल इस्टेट उपाय.
Questions|प्रश्न
Frequently asked questions.|वारंवार विचारले जाणारे प्रश्न.
How do I list my property with Rivano Realty?|रिवानो रियल्टीवर माझी मालमत्ता कशी नोंदवू?
Use “List Your Property” to share the details, location and photographs. Our team reviews every submission before it is published.|“मालमत्ता नोंदवा” वापरून माहिती, ठिकाण आणि फोटो पाठवा. प्रसिद्ध करण्यापूर्वी आमची टीम प्रत्येक माहिती तपासते.
Can I visit a property before deciding?|निर्णय घेण्यापूर्वी मी मालमत्ता पाहू शकतो का?
Yes. Request a site visit from any property page. Our team confirms a time that suits you, in person or by video call.|होय. कोणत्याही मालमत्तेच्या पानावरून भेटीची विनंती करा. आमची टीम सोयीची वेळ निश्चित करेल, प्रत्यक्ष किंवा व्हिडिओ कॉलद्वारे.
Which areas do you serve?|तुम्ही कोणत्या भागांत सेवा देता?
We currently focus on Nagpur and the surrounding talukas. Tell us your requirement if you are looking elsewhere.|सध्या आम्ही नागपूर आणि आसपासच्या तालुक्यांवर लक्ष देतो. इतरत्र शोधत असाल तर तुमची गरज सांगा.
Do you help with documents?|तुम्ही कागदपत्रांमध्ये मदत करता का?
We coordinate the documents involved in a transaction and point you to the official land-record portals. Title verification should be done by a qualified advocate.|आम्ही व्यवहारातील कागदपत्रांचे समन्वय करतो आणि अधिकृत भूमी-अभिलेख पोर्टल सांगतो. मालकी हक्काची पडताळणी पात्र वकिलाकडून करून घ्या.
Happy Customers, Happy Homes.|आनंदी ग्राहक, आनंदी घरे.
Your next chapter|तुमचा पुढचा अध्याय
Your Next Chapter|तुमचा पुढचा अध्याय
Begins Here.|इथून सुरू होतो.
Whether you are buying, selling or simply exploring, we are ready when you are.|तुम्ही खरेदी करत असाल, विक्री करत असाल किंवा फक्त पाहत असाल, आम्ही तयार आहोत.
Find Your Property|तुमची मालमत्ता शोधा
Speak With Our Team|आमच्या टीमशी बोला
Residential|निवासी
Loan available|कर्ज उपलब्ध
Find properties|मालमत्ता शोधा
Filters|फिल्टर
Apply sort|क्रम लागू करा
Get a shortlist|निवडक मालमत्तांची यादी मिळवा
Request shortlist|यादीची विनंती करा
Book a site visit|मालमत्ता पाहण्याची वेळ ठरवा
Preferred date & time (IST)|पसंतीची तारीख आणि वेळ (IST)
I agree to be contacted about this request.|या विनंतीबाबत संपर्क साधण्यास माझी संमती आहे.
Message (optional)|संदेश (ऐच्छिक)
Price includes|किमतीत समाविष्ट
Document status|कागदपत्रांची स्थिती
Confirm with Rivano|रिवानोकडून खात्री करा
Choose a future date and time for your visit.|भेटीसाठी पुढील तारीख आणि वेळ निवडा.
No properties match these filters.|या फिल्टरनुसार मालमत्ता सापडली नाही.
Visit request received. Your visit is awaiting confirmation. The Rivano team will contact you to confirm the time.|भेटीची विनंती मिळाली. वेळ निश्चित करण्यासाठी रिवानोची टीम तुमच्याशी संपर्क साधेल.
Shortlist request received. A Rivano advisor will contact you to discuss suitable properties.|यादीची विनंती मिळाली. योग्य मालमत्तांबाबत रिवानोचा सल्लागार संपर्क साधेल.
Land & farms|जमीन आणि शेती
Commercial|व्यावसायिक
Government resources|सरकारी संसाधने
Browse|पाहा
Menu|मेनू
Properties · People · Possibilities|मालमत्ता · माणसे · शक्यता
Review & submit|तपासा आणि पाठवा
Please check your details before submitting.|पाठवण्यापूर्वी तुमची माहिती तपासा.
`.trim().split('\n').map(line => {
    const [english, translated] = line.split('|');
    return [english.toLowerCase(), translated];
  }));

  const modes = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', 'hi-Latn': 'Hinglish' };
  const key = 'rivano.language';
  const buttons = [...switcher.querySelectorAll('[data-language]')];
  const title = document.title;
  const titleSuffix = ' | Rivano Realty';
  const pageTitle = title.endsWith(titleSuffix) ? title.slice(0, -titleSuffix.length) : title;
  const label = switcher.querySelector('.language-label');
  const summary = switcher.querySelector('summary');

  function translate(value, language) {
    if (language === 'en') return value;
    const trimmed = value.trim();
    const prefix = trimmed.match(/^(\d+\.\s+)(.+)$/);
    const count = trimmed.match(/^(\d+) (?:property|properties) found$/);
    const key = (prefix?.[2] || trimmed).toLowerCase();
    const direct = language === 'mr' ? marathi.get(key) : phrases.get(key)?.[language];
    let output = direct && (prefix?.[1] || '') + direct;
    if (count) output = count[1] + ({ hi: ' प्रॉपर्टी मिलीं', mr: ' मालमत्ता सापडल्या', 'hi-Latn': ' properties mili' }[language]);
    return output ? value.replace(trimmed, () => output) : value;
  }

  const text = [];
  const attributes = [];
  const excluded = 'script, style, textarea, [contenteditable], [data-chat], [data-language], .language-label, .workspace, .testimonial blockquote, .card h3';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.nodeValue.trim() && !node.parentElement.closest(excluded)
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  while (walker.nextNode()) text.push([walker.currentNode, walker.currentNode.nodeValue]);
  for (const element of document.querySelectorAll('[aria-label], [placeholder], [title]')) {
    if (element === summary || element.closest(excluded)) continue;
    for (const attribute of ['aria-label', 'placeholder', 'title']) {
      if (element.hasAttribute(attribute)) attributes.push([element, attribute, element.getAttribute(attribute)]);
    }
  }

  function applyLanguage(language, persist = false) {
    document.documentElement.lang = language === 'en' ? 'en-IN' : language;
    document.title = translate(pageTitle, language) + (pageTitle === title ? '' : titleSuffix);
    for (const [node, original] of text) {
      const translated = translate(original, language);
      if (node.nodeValue !== translated) node.nodeValue = translated;
    }
    for (const [element, attribute, original] of attributes) {
      element.setAttribute(attribute, translate(original, language));
    }
    label.textContent = language === 'en' ? 'Language' : modes[language];
    label.lang = language;
    summary.setAttribute('aria-label', translate('Change language', language));
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.language === language));
    document.dispatchEvent(new CustomEvent('rivano:language', { detail: language }));
    if (persist) {
      try { localStorage.setItem(key, language); } catch { /* Preference applies on this page. */ }
    }
  }

  let preference;
  try { preference = localStorage.getItem(key); } catch { /* English is the default. */ }
  applyLanguage(Object.hasOwn(modes, preference) ? preference : 'en');
  switcher.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      applyLanguage(button.dataset.language, true);
      switcher.open = false;
      summary.focus();
    });
  }
})();
