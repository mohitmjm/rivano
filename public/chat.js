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
      'Hi! Ask me anything about buying, selling, home loans, EMI, documents, stamp duty or our listings. Replies are written by an AI assistant and are general guidance, not financial or legal advice. Please don’t share personal details here.',
      'नमस्ते! खरीद, बिक्री, होम लोन, EMI, दस्तावेज़, स्टांप ड्यूटी या हमारी लिस्टिंग के बारे में कुछ भी पूछें। जवाब एक AI सहायक देता है और ये सामान्य जानकारी हैं, वित्तीय या कानूनी सलाह नहीं। कृपया यहाँ निजी जानकारी न दें।',
      'Namaste! Buying, selling, home loan, EMI, documents, stamp duty ya hamari listings ke baare mein kuch bhi poochhiye. Jawab ek AI assistant deta hai aur yeh general jaankari hai, financial ya legal advice nahi. Yahan personal details share na karein.',
      'नमस्कार! खरेदी, विक्री, गृहकर्ज, EMI, कागदपत्रे, मुद्रांक शुल्क किंवा आमच्या जाहिरातींबद्दल काहीही विचारा. उत्तरे AI सहाय्यक देतो आणि ती सामान्य माहिती आहे, आर्थिक किंवा कायदेशीर सल्ला नाही. कृपया येथे वैयक्तिक माहिती देऊ नका.',
    ],
    thinking: ['Thinking…', 'सोच रहा हूँ…', 'Soch raha hoon…', 'विचार करत आहे…'],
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
    loan: {
      href: '/#consult',
      label: ['Home loans & EMI', 'होम लोन और EMI', 'Home Loan aur EMI', 'गृहकर्ज आणि EMI'],
      answer: [
        'Banks usually lend up to 75–90% of the property value. EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1), where r is the monthly rate. Typical documents: KYC, income proof, bank statements and property papers. Rates and rules change, so confirm with your bank. Request a call back for help.',
        'बैंक आमतौर पर प्रॉपर्टी मूल्य का 75–90% तक लोन देते हैं। EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1), जहाँ r मासिक ब्याज दर है। सामान्य दस्तावेज़: KYC, आय प्रमाण, बैंक स्टेटमेंट और प्रॉपर्टी के कागज़। दरें और नियम बदलते रहते हैं, अपने बैंक से पुष्टि करें।',
        'Bank aam taur par property value ka 75–90% tak loan dete hain. EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1), jahan r monthly rate hai. Documents: KYC, income proof, bank statements aur property papers. Rates badalte rehte hain, apne bank se confirm karein.',
        'बँका सहसा मालमत्तेच्या किमतीच्या 75–90% पर्यंत कर्ज देतात. EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1), येथे r मासिक दर आहे. सामान्य कागदपत्रे: KYC, उत्पन्नाचा पुरावा, बँक स्टेटमेंट आणि मालमत्तेची कागदपत्रे. दर बदलतात, बँकेकडून खात्री करा.',
      ],
      action: ['Request a call back', 'कॉल बैक का अनुरोध करें', 'Call Back Maangein', 'परत कॉलची विनंती करा'],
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
    ['loan', /\b(loan|emi|interest|bank|finance|mortgage|cibil|lta|ltv)\b|लोन|कर्ज|ईएमआई|ब्याज|बँक|बैंक/iu],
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

  const linkPattern = /(https:\/\/[^\s)<>"]+|\/(?:buy|sell|locations|contact|resources|partner\/login|#consult|category\/[a-z-]+|location\/[a-z-]+|property\/[a-z0-9-]+))/g;
  // Models sometimes answer with Markdown or LaTeX; turn it into readable text.
  function readableText(text) {
    return text
      .replace(/\\[[\]()]/g, '')
      .replace(/\\(?:text|mathrm|mathbf)\{([^}]*)\}/g, '$1')
      .replace(/\^\{([^}]*)\}/g, '^$1')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1) ÷ ($2)')
      .replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\\approx/g, '≈').replace(/\\cdot/g, '·')
      .replace(/\\left|\\right/g, '').replace(/\\[,;!]/g, ' ')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/(^|\s)\*([^*\n]+)\*(?=\s|[.,!?]|$)/g, '$1$2')
      .replace(/ {2,}/g, ' ');
  }

  function richText(text) {
    const fragment = document.createDocumentFragment();
    for (const line of readableText(text).split(/\n+/).map(item => item.trim()).filter(Boolean)) {
      const paragraph = document.createElement('p');
      const bullet = /^[-*•]\s+/.test(line);
      if (bullet) paragraph.className = 'chat-bullet';
      let last = 0;
      const clean = line.replace(/^[-*•]\s+/, '').replace(/^#+\s*/, '');
      for (const match of clean.matchAll(linkPattern)) {
        paragraph.append(clean.slice(last, match.index));
        const link = document.createElement('a');
        link.href = match[0];
        link.textContent = match[0];
        if (match[0].startsWith('https://')) { link.target = '_blank'; link.rel = 'noopener'; }
        paragraph.append(link);
        last = match.index + match[0].length;
      }
      paragraph.append(clean.slice(last));
      fragment.append(paragraph);
    }
    return fragment;
  }

  function message({ intent, input, ai, pending }) {
    const entry = document.createElement('div');
    entry.className = 'chat-message' + (input ? ' chat-message--visitor' : '') + (pending ? ' chat-message--pending' : '');
    if (ai || pending) {
      if (pending) { const p = document.createElement('p'); p.textContent = translated(copy.thinking); entry.append(p); }
      else entry.append(richText(ai));
      return entry;
    }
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
    suggestions.replaceChildren(...['buy', 'loan', 'sell', 'visit'].map(intent => {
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
  // Ask the AI assistant; fall back to the built-in answers if it is unavailable.
  const conversation = [];
  let aiAvailable = true;
  let busy = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const input = question.value.trim().slice(0, 500);
    if (!input || busy) return;
    form.reset();
    const fallback = () => reply(matchers.find(([, pattern]) => pattern.test(input))?.[0] || 'fallback');
    history.push({ input });
    log.append(message({ input }));
    if (!aiAvailable) { fallback(); return; }
    busy = true;
    const waiting = message({ pending: true });
    log.append(waiting);
    log.scrollTop = log.scrollHeight;
    conversation.push({ role: 'user', content: input });
    try {
      const response = await fetch('/chat-api', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: languages[selection], messages: conversation.slice(-10) }),
      });
      const data = await response.json().catch(() => ({}));
      waiting.remove();
      if (response.ok && data.reply) {
        conversation.push({ role: 'assistant', content: data.reply });
        history.push({ ai: data.reply });
        log.append(message({ ai: data.reply }));
      } else {
        if (response.status === 503) aiAvailable = false;
        conversation.pop();
        fallback();
      }
    } catch {
      waiting.remove();
      conversation.pop();
      fallback();
    } finally {
      busy = false;
      log.scrollTop = log.scrollHeight;
    }
  });

  updateLanguage();
  document.addEventListener('rivano:language', updateLanguage);
  widget.hidden = false;
})();
