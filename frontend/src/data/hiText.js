// Hindi for whole sentences and names that do not come from a t() key: menu data, form checks, server messages.
// The English text itself is the key, so anything new or changed simply shows English until it is added here.
const TEXT = {
  // flavours
  'Vanilla Bean': 'वनीला बीन', 'Strawberry Swirl': 'स्ट्रॉबेरी स्वर्ल', 'Chocolate Fudge': 'चॉकलेट फ़ज', 'Mint Chip': 'मिंट चिप', 'Mango Sorbet': 'मैंगो सॉर्बे',
  'Blueberry Bliss': 'ब्लूबेरी ब्लिस', 'Pistachio Dream': 'पिस्ता ड्रीम', 'Butterscotch Crunch': 'बटरस्कॉच क्रंच', 'Cookies & Cream': 'कुकीज़ एंड क्रीम', 'Salted Caramel': 'सॉल्टेड कैरेमल',
  'Coconut Cloud': 'कोकोनट क्लाउड', 'Black Currant': 'ब्लैक करंट', 'Rose Kulfi': 'गुलाब कुल्फ़ी', 'Kesar Pista Kulfi': 'केसर पिस्ता कुल्फ़ी', 'Custom Sundae': 'आपका बनाया सन्डे',
  'Madagascan vanilla bean in a silky, slow-churned custard base.': 'मेडागास्कर की वनीला, धीरे-धीरे मथे गए मुलायम कस्टर्ड में।',
  'Fresh strawberry ribbons folded through sweet cream.': 'मीठी क्रीम में ताज़ी स्ट्रॉबेरी की लहरें।',
  'Dark cocoa ice cream with thick, gooey fudge swirls.': 'डार्क कोको आइसक्रीम, गाढ़े चॉकलेट फ़ज के साथ।',
  'Cool mint cream studded with crunchy dark chocolate chips.': 'ठंडी पुदीना क्रीम में कुरकुरे डार्क चॉकलेट चिप्स।',
  'Alphonso mango pulp, nothing else. Dairy-free and sunny.': 'सिर्फ़ हापुस आम का गूदा, और कुछ नहीं। दूध के बिना।',
  'Wild blueberry compote blended into tangy yoghurt cream.': 'हल्की खट्टी दही वाली क्रीम में जंगली ब्लूबेरी।',
  'Roasted pistachios ground fresh for a nutty, earthy scoop.': 'ताज़े पिसे भुने पिस्ते का भरपूर स्वाद।',
  'Buttery caramel cream with crunchy praline brittle.': 'मक्खन वाली कैरेमल क्रीम में कुरकुरी चिक्की।',
  'Chunks of chocolate sandwich cookies in vanilla cream.': 'वनीला क्रीम में चॉकलेट बिस्कुट के टुकड़े।',
  'Burnt-sugar caramel with a pinch of sea salt.': 'भुनी चीनी का कैरेमल, चुटकी भर समुद्री नमक के साथ।',
  'Tender coconut cream with toasted coconut flakes.': 'नारियल की मुलायम क्रीम, ऊपर से भुना नारियल।',
  'Tart and jammy black currant with a purple swirl.': 'खट्टा-मीठा ब्लैक करंट, बैंगनी लहरों के साथ।',
  'Slow-simmered milk kulfi perfumed with rose petals.': 'धीमी आँच पर पके दूध की कुल्फ़ी, गुलाब की ख़ुशबू के साथ।',
  'Saffron-infused kulfi loaded with chopped pistachios.': 'केसर वाली कुल्फ़ी, कटे पिस्तों से भरी हुई।',
  // toppings, opening hours
  'Choose a cone or a cup.': 'कोन या कप चुनें।', 'Waffle cone': 'वॉफ़ल कोन', 'Paper cup': 'पेपर कप', 'Rainbow Sprinkles': 'रंगीन स्प्रिंकल्स', 'Choco Chips': 'चॉको चिप्स', 'Crushed Nuts': 'कुटे मेवे', 'Caramel Drizzle': 'कैरेमल सॉस', 'Whipped Cream': 'व्हिप्ड क्रीम', 'Cherry on Top': 'ऊपर चेरी',
  Closed: 'बंद',
  // page names (browser tab, screen readers)
  Home: 'होम', Menu: 'मेन्यू', 'Build a Sundae': 'अपना सन्डे बनाएँ', 'Your Cart': 'आपका कार्ट', Checkout: 'चेकआउट', 'About Us': 'हमारे बारे में', 'Contact Us': 'संपर्क करें', 'Your Favourites': 'आपके पसंदीदा',
  'Track Order': 'ऑर्डर ट्रैक करें', 'Order Tracking': 'ऑर्डर ट्रैकिंग', 'Log in': 'लॉग इन', 'Sign up': 'साइन अप', 'Your Account': 'आपका खाता', 'Admin Dashboard': 'एडमिन डैशबोर्ड', 'Flavour not found': 'फ्लेवर नहीं मिला', 'Page not found': 'पेज नहीं मिला',
  // pictures
  'An empty basket with a single scoop': 'एक स्कूप वाली ख़ाली टोकरी', 'A magnifying glass over a scoop, nothing found': 'स्कूप पर आवर्धक लेंस, कुछ नहीं मिला', 'A scoop with a heart': 'दिल वाला स्कूप',
  'A dropped, melting scoop next to the number 404': '404 के पास गिरा हुआ, पिघलता स्कूप', 'A scoop in a Santa hat next to the number 404': '404 के पास सांता टोपी वाला स्कूप',
  'A scoop under an umbrella in the rain next to the number 404': '404 के पास बारिश में छाते के नीचे स्कूप', 'A friendly chef scoop': 'मुस्कुराता शेफ़ स्कूप', 'A padlock': 'एक ताला',
  // Scoop, the chef
  'Hi, I’m Scoop! Want to build your own sundae?': 'नमस्ते, मैं हूँ स्कूप! अपना सन्डे बनाना चाहेंगे?', 'Psst… Have you tried the Mango Sorbet?': 'सुनिए… मैंगो सॉर्बे खाकर देखा क्या?',
  'Mix and match any flavours you like!': 'जो फ्लेवर पसंद हों, मिलाकर देखिए!', 'Got a coupon code? Type it in before you check out.': 'कूपन कोड है? चेकआउट से पहले लिख दीजिए।',
  'Almost there! Just your details to go.': 'बस हो ही गया! अब सिर्फ़ आपका विवरण चाहिए।', 'Your favourites are waiting for a scoop.': 'आपके पसंदीदा फ्लेवर आपका इंतज़ार कर रहे हैं।',
  'Your scoops are on the way!': 'आपके स्कूप आ रहे हैं!', 'Great choice! Add some toppings?': 'बढ़िया पसंद! कुछ टॉपिंग भी जोड़ें?',
  'Try the Kesar Pista Kulfi. It’s a classic!': 'केसर पिस्ता कुल्फ़ी चखिए। सदाबहार स्वाद!', 
  'You can tap the hero cone to change its flavours.': 'होम पेज के कोन को दबाकर उसके फ्लेवर बदल सकते हैं।', 'Our look changes with the seasons and festivals. Come back soon!': 'मौसम और त्योहारों के साथ हमारा रूप बदलता है। फिर आइएगा!',
  'Yum! Added to your cart! 🍨': 'वाह! कार्ट में आ गया! 🍨', 'Order placed! Thank you! 🎉': 'ऑर्डर हो गया! धन्यवाद! 🎉',
  'Splash! Added to your cart! ☔': 'छपाक! कार्ट में आ गया! ☔', 'Order placed! Stay cosy! 🌧️': 'ऑर्डर हो गया! आराम से बैठिए! 🌧️',
  'Ho ho ho! Added to your cart! 🎅': 'हो हो हो! कार्ट में आ गया! 🎅', 'Merry Christmas! Order placed! 🎄': 'मेरी क्रिसमस! ऑर्डर हो गया! 🎄',
  'Brrr-illiant choice! Added! ☃️': 'ठंडी-ठंडी पसंद! कार्ट में आ गया! ☃️', 'Order placed! Stay warm! ❄️': 'ऑर्डर हो गया! गरम कपड़ों में रहिए! ❄️',
  'Holi hai! Added to your cart! 🎨': 'होली है! कार्ट में आ गया! 🎨', 'Happy Holi! Order placed! 🎉': 'होली मुबारक! ऑर्डर हो गया! 🎉',
  'Pongalo Pongal! Added! 🌾': 'पोंगलो पोंगल! कार्ट में आ गया! 🌾', 'Happy Sankranti! Order placed! 🪁': 'संक्रांति की शुभकामनाएँ! ऑर्डर हो गया! 🪁',
  'Garba time! Added to your cart! 💃': 'गरबा शुरू! कार्ट में आ गया! 💃', 'Happy Navratri! Order placed! 🪔': 'नवरात्रि की शुभकामनाएँ! ऑर्डर हो गया! 🪔',
  'Ganpati Bappa Morya! Added! 🐘': 'गणपति बप्पा मोरया! कार्ट में आ गया! 🐘', 'Order placed! Blessings! 🌺': 'ऑर्डर हो गया! बप्पा का आशीर्वाद! 🌺',
  'Sweet gift! Added to your cart! 🎁': 'मीठा तोहफ़ा! कार्ट में आ गया! 🎁', 'Happy Rakhi! Order placed! 💖': 'राखी की शुभकामनाएँ! ऑर्डर हो गया! 💖',
  'Eid Mubarak! Added to your cart! 🌙': 'ईद मुबारक! कार्ट में आ गया! 🌙', 'Eid Mubarak! Order placed! ⭐': 'ईद मुबारक! ऑर्डर हो गया! ⭐',
  'Jai Hind! Added to your cart! 🕊️': 'जय हिंद! कार्ट में आ गया! 🕊️', 'Jai Hind! Order placed! 🕊️': 'जय हिंद! ऑर्डर हो गया! 🕊️',
  // form checks (browser and server)
  'Please enter your name.': 'अपना नाम लिखें।', 'Name must be at least 2 characters.': 'नाम कम से कम 2 अक्षर का हो।', 'Name must be 2 to 80 characters.': 'नाम 2 से 80 अक्षर का हो।',
  'This link is no longer valid. Please ask for a new one.': 'यह लिंक अब नहीं चलता। नया लिंक माँगें।', 'We can’t send emails right now. Please contact the shop.': 'हम अभी ईमेल नहीं भेज सकते। दुकान से संपर्क करें।',
  'That date does not exist.': 'यह तारीख़ होती ही नहीं।', 'The gift message can be 200 characters at most.': 'तोहफ़े का संदेश ज़्यादा से ज़्यादा 200 अक्षर का हो सकता है।', Kitchen: 'रसोई', 'Forgot password': 'पासवर्ड भूल गए', 'New password': 'नया पासवर्ड',
  'Please enter your email.': 'अपना ईमेल लिखें।', 'Enter a valid email address.': 'सही ईमेल पता लिखें।',
  'Please enter your password.': 'अपना पासवर्ड लिखें।', 'Please choose a password.': 'एक पासवर्ड चुनें।', 'Use at least 8 characters with a letter and a number.': 'कम से कम 8 अक्षर रखें, जिनमें एक अंग्रेज़ी अक्षर और एक अंक हो।',
  'Password is too long.': 'पासवर्ड बहुत लंबा है।', 'Passwords do not match.': 'दोनों पासवर्ड एक जैसे नहीं हैं।',
  'Please enter your mobile number.': 'अपना मोबाइल नंबर लिखें।', 'Enter a valid 10-digit Indian mobile number (starts with 6-9).': '10 अंकों का सही भारतीय मोबाइल नंबर लिखें (6-9 से शुरू)।',
  'Please enter your delivery address.': 'डिलीवरी का पता लिखें।', 'Address looks too short - add house, street and area.': 'पता बहुत छोटा है - मकान, गली और इलाका लिखें।', 'Address must be 10 to 300 characters.': 'पता 10 से 300 अक्षर का हो।',
  'Please enter your PIN code.': 'अपना पिन कोड लिखें।', 'Enter a valid 6-digit PIN code.': '6 अंकों का सही पिन कोड लिखें।',
  'Give this address a name, like Home.': 'इस पते को एक नाम दें, जैसे घर।', 'Address name can be 30 characters at most.': 'पते का नाम ज़्यादा से ज़्यादा 30 अक्षर का हो।',
  'Please write a message.': 'अपना संदेश लिखें।', 'Message must be at least 10 characters.': 'संदेश कम से कम 10 अक्षर का हो।',
  'Please choose a star rating.': 'स्टार चुनकर रेटिंग दें।', 'Please write at least 10 characters.': 'कम से कम 10 अक्षर लिखें।', 'Please write a few words about this flavour.': 'इस फ्लेवर के बारे में कुछ शब्द लिखें।',
  'Review must be at least 10 characters.': 'रिव्यू कम से कम 10 अक्षर का हो।', 'Review must be 400 characters or fewer.': 'रिव्यू 400 अक्षर से ज़्यादा न हो।', 'Write 10 to 400 characters.': '10 से 400 अक्षर लिखें।', 'Write 10 to 1000 characters.': '10 से 1000 अक्षर लिखें।',
  'Please check the highlighted fields.': 'लाल निशान वाली जानकारी ठीक करें।', 'The text contains a character that is not allowed.': 'इसमें एक ऐसा अक्षर है जो इस्तेमाल नहीं हो सकता।',
  // connection and session
  'We can’t reach the shop right now. Check your connection and try again.': 'अभी दुकान से संपर्क नहीं हो पा रहा। अपना इंटरनेट देखें और फिर कोशिश करें।', 'That did not work.': 'यह नहीं हो पाया।', 'Something went wrong on our side.': 'हमारी तरफ़ कुछ गड़बड़ हो गई।',
  'Too many attempts. Please wait a minute and try again.': 'बहुत बार कोशिश हो गई। एक मिनट रुककर फिर कोशिश करें।', 'Incorrect email or password.': 'ईमेल या पासवर्ड ग़लत है।', 'An account with this email already exists.': 'इस ईमेल से पहले से एक खाता है।',
  'Please log in again.': 'फिर से लॉग इन करें।', 'Your session has ended. Please log in again.': 'आपका लॉग इन समय ख़त्म हो गया। फिर से लॉग इन करें।', 'You are not allowed to do this.': 'आपको यह करने की अनुमति नहीं है।', 'No such account.': 'ऐसा कोई खाता नहीं है।',
  // orders, coupons, points, reviews, addresses
  'Your cart is empty.': 'आपका कार्ट ख़ाली है।', 'Unknown flavour in your cart.': 'आपके कार्ट में एक ऐसा फ्लेवर है जो अब नहीं मिलता।', 'Unknown topping.': 'यह टॉपिंग नहीं मिलती।', 'No such flavour.': 'ऐसा कोई फ्लेवर नहीं है।',
  'That coupon code is not valid.': 'यह कूपन कोड सही नहीं है।', 'This coupon does not work for the items in your cart.': 'यह कूपन आपके कार्ट के आइटम पर नहीं लगता।', 'Only the person who ordered can cancel this order.': 'यह ऑर्डर सिर्फ़ वही रद्द कर सकता है जिसने ऑर्डर किया था।', 'We have already started on this order, so it can no longer be cancelled here.': 'हमने यह ऑर्डर बनाना शुरू कर दिया है, इसलिए अब इसे यहाँ रद्द नहीं किया जा सकता।', 'That coupon has expired.': 'इस कूपन की तारीख़ निकल चुकी है।', 'That coupon has been used up.': 'यह कूपन पूरा इस्तेमाल हो चुका है।', 'Please log in to use your points.': 'पॉइंट लगाने के लिए लॉग इन करें।',
  'That delivery time is no longer available. Please pick another one.': 'डिलीवरी का यह समय अब नहीं मिल सकता। दूसरा समय चुनें।', 'That delivery time just filled up. Please pick another one.': 'डिलीवरी का यह समय अभी-अभी भर गया। दूसरा समय चुनें।',
  'The shop is closed right now and takes no orders. Please come back later.': 'दुकान अभी बंद है और ऑर्डर नहीं ले रही। थोड़ी देर बाद फिर आइए।',
  'The shop is closed right now. Please pick a delivery time.': 'दुकान अभी बंद है। डिलीवरी का समय चुनें।', 'This Idempotency-Key was already used for another order.': 'यह ऑर्डर दोबारा नहीं भेजा जा सका। फिर कोशिश करें।',
  'We could not find that order.': 'हमें यह ऑर्डर नहीं मिला।', 'We could not find that address.': 'हमें यह पता नहीं मिला।', 'You have already reviewed this flavour.': 'आप इस फ्लेवर का रिव्यू पहले ही लिख चुके हैं।', 'No such review.': 'ऐसा कोई रिव्यू नहीं है।',
}

/** 10:00 PM -> रात 10:00: Hindi names the part of the day. */
const hindiTime = (hour, minutes, half) => {
  const h = (hour % 12) + (half === 'PM' ? 12 : 0)
  return `${h >= 4 && h < 12 ? 'सुबह' : h >= 12 && h < 16 ? 'दोपहर' : h >= 16 && h < 20 ? 'शाम' : 'रात'} ${hour}:${minutes}`
}

/** Texts with a number or a name inside. */
const PATTERNS = [
  [/^(\d+):(\d\d) (AM|PM) – (\d+):(\d\d) (AM|PM)$/, (m) => `${hindiTime(m[1], m[2], m[3])} – ${hindiTime(m[4], m[5], m[6])}`],
  [/^Free delivery on orders above (₹\d+)!$/, (m) => `${m[1]} से ऊपर के ऑर्डर पर डिलीवरी मुफ़्त!`],
  [/^Toppings are just (₹\d+) each\. Go wild!$/, (m) => `हर टॉपिंग सिर्फ़ ${m[1]} की। दिल खोलकर डालिए!`],
  [/^This coupon needs items worth (₹[\d,]+) or more\.$/, (m) => `यह कूपन ${m[1]} या उससे ज़्यादा के आइटम पर लगता है।`],
  [/^Sorry, we do not deliver to PIN code (\d+)\.$/, (m) => `माफ़ कीजिए, हम पिन कोड ${m[1]} पर डिलीवरी नहीं करते।`],
  [/^Prices changed: your total is now (₹[\d,]+)\. Please check and order again\.$/, (m) => `कीमतें बदल गई हैं: अब कुल ${m[1]} है। देखकर फिर से ऑर्डर करें।`],
  [/^Sorry, we do not have enough (.+) left\. Please update your cart\.$/, (m) => `माफ़ कीजिए, ${toHindi(m[1])} इतना नहीं बचा है। अपना कार्ट बदलें।`],
  [/^You can save up to (\d+) addresses\. Please delete one first\.$/, (m) => `आप ${m[1]} पते तक सेव कर सकते हैं। पहले एक पता हटाएँ।`],
  [/^A (small|medium|large) sundae needs (\d) scoop\(s\)\.$/, (m) => `इस साइज़ के सन्डे में ${m[2]} स्कूप चाहिए।`],
  [/^Unknown size: .*$/, () => 'यह साइज़ नहीं मिलता।'],
]

const LEARNED = new Map() // from the server: the Hindi names and descriptions that the admin wrote
export const learnHindi = (english, hindi) => { if (hindi) LEARNED.set(english, hindi); else LEARNED.delete(english) }

/** Hindi for an English text, or the same text when there is none. */
export function toHindi(text) {
  if (typeof text !== 'string') return text
  if (LEARNED.has(text)) return LEARNED.get(text)
  if (Object.hasOwn(TEXT, text)) return TEXT[text]
  for (const [re, say] of PATTERNS) { const m = text.match(re); if (m) return say(m) }
  return text
}
