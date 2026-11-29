(() => {
  const widget = document.querySelector('[data-chat]');
  if (!widget) return;

  // Order matches the four language choices. The links always use existing site routes.
  const languages = ['en', 'hi', 'hi-Latn', 'mr'];
  const copy = {
    launch: ['Property help', 'प्रॉपर्टी सहायता', 'Property Madad', 'मालमत्ता मदत'],
    title: ['Rivano property assistant', 'रिवानो प्रॉपर्टी सहायक', 'Rivano Property Assistant', 'रिवानो मालमत्ता सहाय्यक'],
    close: ['Close chat', 'चैट बंद करें', 'Chat Band Karein', 'चॅट बंद करा'],
    question: ['Ask a question', 'सवाल पूछें', 'Sawaal Poochhein', 'प्रश्न विचारा'],
    send: ['Send', 'भेजें', 'Bhejein', 'पाठवा'],
    welcome: [
      'Hi! I can help you find properties, submit a listing, or request a visit. This chat stays in your browser. Please keep contact details for the enquiry form.',
      'नमस्ते! मैं प्रॉपर्टी खोजने, लिस्टिंग भेजने या दौरे का अनुरोध करने में मदद कर सकता हूँ। यह चैट आपके ब्राउज़र में रहती है। संपर्क जानकारी पूछताछ फ़ॉर्म में ही दें।',
      'Namaste! Main property dhoondhne, listing bhejne ya site visit request karne mein madad kar sakta hoon. Yeh chat aapke browser mein rehti hai. Contact details enquiry form mein hi dein.',
      'नमस्कार! मालमत्ता शोधण्यासाठी, जाहिरात नोंदवण्यासाठी किंवा भेटीची विनंती करण्यासाठी मी मदत करू शकतो. ही चॅट तुमच्या ब्राउझरमध्येच राहते. संपर्क तपशील चौकशीच्या फॉर्ममध्ये द्या.',
    ],
  };
  const topics = {
    buy: {
      href: '/buy',
      label: ['Browse properties', 'प्रॉपर्टी देखें', 'Properties Dekhein', 'मालमत्ता पहा'],
      answer: [
        'Browse current listings and filter by property type, location, area or budget. Prices and availability are shown on individual listings.',
        'मौजूदा लिस्टिंग देखें और प्रॉपर्टी का प्रकार, इलाका, क्षेत्रफल या बजट चुनें। हर लिस्टिंग पर उसकी कीमत और उपलब्धता देखें।',
        'Current listings dekhein aur property type, location, area ya budget chunein. Price aur availability har listing par milegi.',
        'सध्याच्या जाहिराती पहा आणि मालमत्तेचा प्रकार, परिसर, क्षेत्रफळ किंवा बजेट निवडा. प्रत्येक जाहिरातीत किंमत आणि उपलब्धता दिली आहे.',
      ],
    },
    sell: {
      href: '/sell',
      label: ['List my property', 'अपनी प्रॉपर्टी लिस्ट करें', 'Apni Property List Karein', 'माझी मालमत्ता नोंदवा'],
      answer: [
        'Use the seller form to share the location, area and asking price. The Rivano team reviews submissions before publishing.',
        'विक्रेता फ़ॉर्म में इलाका, क्षेत्रफल और माँगी गई कीमत दें। रिवानो टीम प्रकाशन से पहले आवेदन की समीक्षा करती है।',
        'Seller form mein location, area aur asking price dein. Rivano team listing publish karne se pehle details check karti hai.',
        'विक्रेता फॉर्ममध्ये ठिकाण, क्षेत्रफळ आणि अपेक्षित किंमत भरा. जाहिरात प्रकाशित करण्यापूर्वी रिवानो टीम अर्ज तपासते.',
      ],
    },
    visit: {
      href: '/buy',
      label: ['Request a site visit', 'दौरे का अनुरोध करें', 'Site Visit Request Karein', 'भेटीची विनंती करा'],
      answer: [
        'Open the listing you want to visit and choose Schedule Site Visit. Rivano will confirm the time after checking availability.',
        'जिस प्रॉपर्टी का दौरा करना है, उसकी लिस्टिंग खोलें और दौरे का विकल्प चुनें। उपलब्धता जाँचने के बाद रिवानो समय तय करेगा।',
        'Jis property ko dekhna hai uski listing kholein aur Schedule Site Visit chunein. Rivano availability check karke time confirm karega.',
        'ज्या मालमत्तेला भेट द्यायची आहे तिची जाहिरात उघडा आणि भेट ठरवण्याचा पर्याय निवडा. उपलब्धता पाहून रिवानो वेळ निश्चित करेल.',
      ],
      action: ['Find a listing', 'लिस्टिंग खोजें', 'Listing Dhoondhein', 'जाहिरात शोधा'],
    },
    contact: {
      href: '/contact',
      label: ['Contact Rivano', 'रिवानो से संपर्क करें', 'Rivano Se Baat Karein', 'रिवानोशी संपर्क साधा'],
      answer: [
        'For help from our team, use the Contact page to find the right email address or send an enquiry.',
        'हमारी टीम से मदद के लिए संपर्क पेज पर सही ईमेल पता देखें या पूछताछ भेजें।',
        'Hamari team se madad ke liye Contact page par sahi email address dekhein ya enquiry bhejein.',
        'आमच्या टीमची मदत हवी असल्यास संपर्क पानावर योग्य ईमेल पत्ता पहा किंवा चौकशी पाठवा.',
      ],
    },
    location: {
      href: '/locations',
      label: ['View service areas', 'सेवा क्षेत्र देखें', 'Service Areas Dekhein', 'सेवा क्षेत्रे पहा'],
      answer: [
        'See our Locations page for the areas Rivano serves and the property listings available there.',
        'रिवानो किन इलाकों में काम करता है और वहाँ कौन सी लिस्टिंग हैं, यह जानने के लिए इलाके वाला पेज देखें।',
        'Rivano kin ilaakon mein kaam karta hai aur wahan kaunsi properties hain, yeh Locations page par dekhein.',
        'रिवानो कोणत्या भागांत काम करते आणि तिथे कोणत्या मालमत्ता उपलब्ध आहेत, हे परिसर पानावर पहा.',
      ],
    },
    fallback: {
      href: '/contact',
      label: ['Contact Rivano', 'रिवानो से संपर्क करें', 'Rivano Se Baat Karein', 'रिवानोशी संपर्क साधा'],
      answer: [
        'I can answer basic questions about buying, selling, visits and service areas. For anything specific, please contact the Rivano team.',
        'मैं खरीद, बिक्री, दौरे और सेवा क्षेत्र के सामान्य सवालों में मदद कर सकता हूँ। किसी खास सवाल के लिए रिवानो टीम से संपर्क करें।',
        'Main buying, selling, site visits aur service areas ke basic sawaalon mein madad kar sakta hoon. Kisi specific sawaal ke liye Rivano team se baat karein.',
        'खरेदी, विक्री, मालमत्ता भेटी आणि सेवा क्षेत्रांबद्दलच्या साध्या प्रश्नांत मी मदत करू शकतो. विशिष्ट प्रश्नासाठी रिवानो टीमशी संपर्क साधा.',
      ],
    },
  };
  const matchers = [
    ['sell', /\b(sell|seller|list my|bech(?:na|ni|o|ein)?)\b|बेच|विक्री|विकाय|विकायच|विका/iu],
    ['visit', /\b(visit|viewing|appointment|dekhna|dekhne)\b|दौरा|दौरे|भेट|पाहणी/iu],
    ['contact', /\b(contact|phone|email|call|consult|baat|whatsapp)\b|संपर्क|ईमेल|फोन|कॉल|सल्ला/iu],
    ['buy', /\b(buy|price|budget|flat|plot|villa|farm|bhk|khareed\w*|kharid\w*|ghar)\b|खरीद|खरेदी|किंमत|फ्लैट|फ्लॅट|प्लॉट|भूखंड|शेतजमीन/iu],
    ['location', /\b(location|locations|areas?|nagpur|districts?|ilaak\w*)\b|इलाक|क्षेत्र|नागपुर|नागपूर|परिसर|जिल्हा/iu],
  ];

  const launcher = widget.querySelector('.chat-launch');
  const dialog = widget.querySelector('dialog');
  const close = widget.querySelector('[data-chat-close]');
  const log = widget.querySelector('.chat-log');
  const suggestions = widget.querySelector('.chat-topics');
  const form = widget.querySelector('form');
  const question = form.elements.question;
  const history = [{ intent: 'welcome' }];
  let selection = 0;
  const translated = values => values[selection];

  function message({ intent, input }) {
    const entry = document.createElement('div');
    entry.className = 'chat-message' + (input ? ' chat-message--visitor' : '');
    const paragraph = document.createElement('p');
    const topic = topics[intent];
    paragraph.textContent = input || translated(topic?.answer || copy.welcome);
    entry.append(paragraph);
    if (topic) {
      const link = document.createElement('a');
      link.href = topic.href;
      link.textContent = translated(topic.action || topic.label);
      entry.append(link);
    }
    return entry;
  }

  function updateLanguage() {
    selection = Math.max(0, languages.indexOf(document.documentElement.lang));
    widget.setAttribute('aria-label', translated(copy.title));
    launcher.querySelector('[data-chat-label]').textContent = translated(copy.launch);
    dialog.querySelector('h2').textContent = translated(copy.title);
    close.setAttribute('aria-label', translated(copy.close));
    question.placeholder = translated(copy.question);
    question.setAttribute('aria-label', translated(copy.question));
    form.querySelector('button').textContent = translated(copy.send);
    suggestions.replaceChildren(...['buy', 'sell', 'visit', 'contact'].map(intent => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = translated(topics[intent].label);
      button.addEventListener('click', () => reply(intent));
      return button;
    }));
    log.replaceChildren(...history.map(message));
    log.scrollTop = log.scrollHeight;
  }

  function reply(intent, input) {
    const entries = input ? [{ input }, { intent }] : [{ intent }];
    history.push(...entries);
    log.append(...entries.map(message));
    log.scrollTop = log.scrollHeight;
  }

  launcher.addEventListener('click', () => {
    dialog.showModal();
    log.scrollTop = log.scrollHeight;
    close.focus();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => launcher.focus());
  form.addEventListener('submit', event => {
    event.preventDefault();
    const input = question.value.trim();
    if (!input) return;
    const intent = matchers.find(([, pattern]) => pattern.test(input))?.[0] || 'fallback';
    reply(intent, input.slice(0, 300));
    form.reset();
  });

  updateLanguage();
  document.addEventListener('rivano:language', updateLanguage);
  widget.hidden = false;
})();
