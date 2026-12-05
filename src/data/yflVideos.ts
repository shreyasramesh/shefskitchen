/**
 * Your Food Lab (Chef Sanjyot Keer, youtube.com/@YourFoodLab) videos matched to our recipes.
 * Each match was verified via YouTube oEmbed (author = "Your Food Lab") and reviewed by eye.
 * Photos are the official video thumbnails served from YouTube's CDN and always link back to the video.
 *
 * crop = square crop of the 16:9 thumbnail that keeps the dish and hides title text / chef photo:
 *   x, y = crop centre as % of width/height, z = zoom (1 = full height).
 */
export interface YflVideo {
  videoId: string;
  title: string;
  crop: { x: number; y: number; z: number };
}

export const YFL_CHANNEL = { name: 'Your Food Lab', url: 'https://www.youtube.com/@YourFoodLab' };

export const YFL_VIDEOS: Record<string, YflVideo> = {
  'aloo-gobi': { videoId: 'lqcAEuwtm0A', title: 'Homestyle Aloo Gobi ki Sabzi | NO ONION, GARLIC & TOMATO Recipe | सूखे आलू गोबी | Chef Sanjyot Keer', crop: { x: 62, y: 70, z: 1.3 } },
  'aloo-paratha': { videoId: 'Yi-vqDG6x4k', title: 'Aloo Paratha Recipe | My Home Style Aloo Paratha | Chef Sanjyot Keer', crop: { x: 55, y: 75, z: 1.3 } },
  'batatyache-kaap': { videoId: '-jLx4BXVYQ4', title: 'SUPER CRISPY Batatyache Kaap |  Maharashtrian FRIED POTATO Recipe! बटाट्याचे काप | Chef Sanjyot Keer', crop: { x: 38, y: 40, z: 1.18 } },
  'besan-laddu': { videoId: 'QtwGA3l_Jc0', title: 'Besan Ke Laddu Recipe | दानेदार बेसन के लड्डू बनाने का आसान तरीका | Chef Sanjyot Keer', crop: { x: 72, y: 30, z: 1.18 } },
  'bhindi-masala': { videoId: 'I7-_bD0wI40', title: 'Bhindi Masala Recipe | भिंडी मसाला | Chef Sanjyot Keer', crop: { x: 40, y: 75, z: 1.35 } },
  'burrito-bowl': { videoId: 'v3FGarkITTQ', title: 'Paneer Burrito Recipe | Veg Mexican Burrito Bowl | Easy & Healthy | मेक्सिकन बुर्रिटो | Sanjyot Keer', crop: { x: 78, y: 35, z: 1.18 } },
  'cheesy-mushroom-basil-momo-pockets': { videoId: '16_Wdo_QVfM', title: 'CHEESY Mushroom Basil Momo Pockets | SPICY MOMO CHUTNEY Recipe | मशरुम चीज़ मोमो | Chef Sanjyot Keer', crop: { x: 40, y: 75, z: 1.45 } },
  'chole': { videoId: 'RXZsDHKlVGw', title: 'Chana Masala Recipe | Dhaba Style Easy Chole | ढाबे जैसा मसालेदार चना मसाला | Chef Sanjyot Keer', crop: { x: 55, y: 30, z: 1.18 } },
  'chuppi-masala-dosa': { videoId: 'PFG1aeYgi7c', title: 'Masala Dosa Recipe | Perfect Dosa Atta Tips | परफेक्ट मसाला दोसा बनानेका तरीका | Chef Sanjyot Keer', crop: { x: 52, y: 35, z: 1.18 } },
  'creamy-tomato-soup': { videoId: 'W88m7LKFR9s', title: 'Tomato Basil Soup Recipe | Chef Sanjyot Keer', crop: { x: 42, y: 80, z: 1.3 } },
  'crispy-paneer-sandwich': { videoId: 'WZW_iUjykBQ', title: 'Paneer Tikka Sandwich | Quick & Easy Sandwich Recipe | पनीर टिक्का सैंडविच | Chef Sanjyot Keer', crop: { x: 80, y: 35, z: 1.18 } },
  'curd-rice': { videoId: 'NlWYgpINpfw', title: 'Curd Rice Recipe | South Indian Curd Rice | तड़के वाले दही चावल | Chef Sanjyot Keer', crop: { x: 45, y: 30, z: 1.18 } },
  'dahi-bhalla-papdi-chaat': { videoId: '9WLUpILFYH4', title: 'SOFTEST Dahi Bhalla Recipe with TIPS & Papdi Chaat! सबसे नरम दही भल्ला बनाने का तरीका | Sanjyot Keer', crop: { x: 42, y: 40, z: 1.18 } },
  'dal-khichdi': { videoId: 'nBvlmriTucQ', title: 'Restaurant Style Dal Khichdi | रेस्टोरेंट स्टाइल दाल खिचड़ी | Chef Sanjyot Keer', crop: { x: 45, y: 85, z: 1.4 } },
  'dal-makhani': { videoId: 'f1lpCi_70sQ', title: 'Dal Makhani Recipe | Restaurant Style Recipe | दाल मख्नी होटल जैसी | Chef Sanjyot Keer', crop: { x: 45, y: 60, z: 1.18 } },
  'dal-tadka': { videoId: 'yHLSvkxrKg0', title: 'Dal Tadka Recipe | Restaurant Style Double Dal Tadka | Chef Sanjyot Keer', crop: { x: 58, y: 55, z: 1.18 } },
  'dhokla': { videoId: 'EfGsh2cXJzQ', title: 'Khaman Dhokla in Microwave Oven | Soft & Spongy | Chef Sanjyot Keer #CookWithATwist #MorphyRichards', crop: { x: 55, y: 60, z: 1.18 } },
  'egg-fried-rice': { videoId: '7pXcHAYuP4o', title: 'Egg Fried Rice Recipe | Chef Sanjyot Keer', crop: { x: 40, y: 68, z: 1.4 } },
  'eggless-triple-chocolate-cheesecake': { videoId: 'Ufd9btEHefk', title: 'EGGLESS TRIPLE CHOCOLATE Cheesecake Recipe WITHOUT OVEN & MICROWAVE | चॉकलेट चीज़केक | Sanjyot Keer', crop: { x: 42, y: 85, z: 1.5 } },
  'falafel-bowl': { videoId: 'AIczG0gl1-I', title: 'Falafel Recipe | Falafel Shawarma | Hummus | Falafel Wrap | Home-Made Tahini | Chef Sanjyot Keer', crop: { x: 76, y: 25, z: 1.3 } },
  'freezer-aisle-fried-rice': { videoId: '1WQVzQBNk_Q', title: 'Veg Fried Rice Recipe | Restaurant Style Quick Recipe | Chef Sanjyot Keer', crop: { x: 42, y: 70, z: 1.4 } },
  'gajar-ka-halwa': { videoId: 'zMZL_7HlcQc', title: 'Gajar Ka Halwa | Gajrela Recipe | Punjabi Home Style Gajar Ka Halwa | Chef Sanjyot Keer', crop: { x: 72, y: 70, z: 1.4 } },
  'garlic-naan': { videoId: 'TQv8-iBUars', title: 'Butter & Garlic Naan Recipe | Chef Sanjyot Keer', crop: { x: 55, y: 80, z: 1.3 } },
  'ghee-mysore-pak': { videoId: 'SEFRoZfYzMs', title: 'The Softest GHEE MYSORE PAK Recipe with TIPS | मुँह में घुलने वाला घी मिसरे पाक | Chef Sanjyot Keer', crop: { x: 40, y: 75, z: 1.3 } },
  'gyoza-soup': { videoId: '3Oc77S7Dr0k', title: 'Vegetable Wonton Clear Soup Recipe | Veg wontons | Chef Sanjyot Keer', crop: { x: 40, y: 30, z: 1.3 } },
  'hara-bhara-kebab': { videoId: '3sDQ5MrNO0Y', title: 'Hara Bhara Kebab Recipe | Chef Sanjyot Keer', crop: { x: 50, y: 80, z: 1.3 } },
  'hummus': { videoId: 'yyG0RccfNJU', title: 'Hummus & Lavash recipe by Chef Sanjyot Keer', crop: { x: 40, y: 85, z: 1.45 } },
  'hyderabadi-paneer-masala': { videoId: 'hlHTYSBdC4A', title: 'Hyderabadi Paneer Masala Recipe | हैदराबादी पनीर मसाला | Chef Sanjyot Keer', crop: { x: 42, y: 80, z: 1.3 } },
  'idli': { videoId: '_QLLo1b5Zcw', title: 'Idli Sambar Recipe | Hotel Sambar Secret Recipe | होटल जैसा इडली सांभर | Chef Sanjyot Keer', crop: { x: 50, y: 15, z: 1.3 } },
  'instant-sabudana-vada': { videoId: '7hGqt200-iA', title: 'INSTANT Sabudana Vada Recipe | NAVRATRI SPECIAL | बिना भिगोये बनाइये साबूदाना वादा | Sanjyot Keer', crop: { x: 35, y: 75, z: 1.3 } },
  'instant-sponge-dosa': { videoId: '3DFWkNqSn1M', title: 'Instant Sponge Dosa | 2 Min Dosa Batter | 2 मिनिट में बनाइएं दोसा | Chef Sanjyot Keer', crop: { x: 78, y: 35, z: 1.18 } },
  'kadai-paneer': { videoId: 'gBnHovVnNwo', title: 'Kadhai Paneer Recipe | स्वादिष्ट कढ़ाई पनीर | Restaurant Style | Chef Sanjyot Keer', crop: { x: 58, y: 35, z: 1.18 } },
  'khatti-meethi-kaddu-ki-sabzi': { videoId: 'X9WvI6SsBPk', title: 'KHATTI-MEETHI Kaddu Ki Sabzi | NO ONION NO GARLIC Recipe | भंडारे वाली कद्दू की सब्ज़ी | Sanjyot Keer', crop: { x: 35, y: 25, z: 1.45 } },
  'lasooni-corn-palak': { videoId: '9KOLMpUUo0w', title: 'Lasooni Corn Palak Recipe | DHABA-STYLE Spinach Sabzi | ढाबे जैसा लसुनी कॉर्न पालक | Sanjyot Keer', crop: { x: 32, y: 30, z: 1.6 } },
  'maddur-vada': { videoId: 'eC7a8e1v0ps', title: 'KARNATAKA SPECIAL Maddur Vada Recipe | TIPS For CRISPY VADE | कुरकुरे मद्दुर वाड़े | Sanjyot Keer', crop: { x: 32, y: 35, z: 1.3 } },
  'maharashtrian-baingan': { videoId: 'F2YwQ-P0vZ8', title: 'Stuffed BAINGAN MASALA Recipe | BHARLI VANGI | महाराष्ट्रियन भरवां बैगन की सब्ज़ी | Chef Sanjyot Keer', crop: { x: 45, y: 80, z: 1.3 } },
  'malai-kofta': { videoId: 'RSpzmG2Ja5M', title: 'Malai kofta Recipe | Restaurant Style | बाज़ार जैसा मलाई कोफ्ता | Chef Sanjyot Keer', crop: { x: 55, y: 30, z: 1.18 } },
  'matar-paneer': { videoId: 'f2oVTs-bRGg', title: 'Matar Paneer Recipe | Dhaba Style Matar Paneer | ढाबे वाला मटर पनीर | Chef Sanjyot Keer', crop: { x: 35, y: 35, z: 1.3 } },
  'medu-vada': { videoId: 'kbA6oksGIXo', title: 'Medu Vada Sambar Recipe | Secret Hotel Sambar Masala | होटल जैसा मेदू वडा साम्बर | Chef Sanjyot Keer', crop: { x: 55, y: 30, z: 1.18 } },
  'mint-coriander-chutney': { videoId: 'pC5sZ8-mFr4', title: 'Green Chutney - 6 Ways | Bright Green Chutney Secret | हरी चटनी बनाने के 6 तरीके | Chef Sanjyot Keer', crop: { x: 55, y: 30, z: 1.18 } },
  'misal-pav': { videoId: 'gJXeu2Eih60', title: 'Misal Pav Recipe | मिसल पाव | Chef Sanjyot Keer', crop: { x: 55, y: 45, z: 1.18 } },
  'moong-dal-khichdi': { videoId: '2V2n1UK3LLA', title: 'Restaurant Style Dal Khichdi | होटल जैसी दाल खिचड़ी घर पर बनाइये | Chef Sanjyot Keer', crop: { x: 50, y: 35, z: 1.18 } },
  'moong-dal-pakode-ki-chaat': { videoId: 'Pd-vr1gtFN0', title: 'CRISPY Moong Dal Pakode Ki Chaat Recipe | SPECIAL CHUTNEYS | मूंग दाल पकोड़े की चाट | Sanjyot Keer', crop: { x: 50, y: 80, z: 1.3 } },
  'mushroom-masala': { videoId: '3UC7hyRyV-I', title: 'Mushroom Masala Recipe | Restaurant Style Recipe | रेस्टोरेंट जैसा मशरूम मसाला | Chef Sanjyot Keer', crop: { x: 45, y: 30, z: 1.18 } },
  'palak-paneer': { videoId: '-rPNmeRkNSE', title: 'Pefect Punjabi Style Palak Paneer Recipe | Dhaba Style Palak Paneer | Chef Sanjyot Keer', crop: { x: 35, y: 70, z: 1.3 } },
  'paneer-afghani': { videoId: 'l665KaSEws4', title: 'Afghani Paneer Tikka Recipe | No Oven No Tandoor | बिना ओवन अफगानी पनीर टिक्का | Chef Sanjyot Keer', crop: { x: 62, y: 30, z: 1.18 } },
  'paneer-butter-masala': { videoId: 'nbGVg2j0xc4', title: 'Paneer Butter Masala Recipe | Paneer Butter Masala Restaurant Style | Chef Sanjyot Keer', crop: { x: 45, y: 90, z: 1.45 } },
  'paneer-ghee-roast': { videoId: '4T2PnIXFtWI', title: 'PANEER Ghee Roast | INSTANT Sponge Dosa Recipe | पनीर घी रोस्ट इंस्टेट स्पंज दोसा | Sanjyot Keer', crop: { x: 35, y: 30, z: 1.5 } },
  'paneer-tikka': { videoId: 'GiD9ZlG4IC8', title: 'Paneer Tikka Restaurant Style | Chef Sanjyot Keer', crop: { x: 40, y: 88, z: 1.45 } },
  'pepper-rasam': { videoId: 'YIWBthqArCM', title: 'Tomato Rasam Recipe | उडुपी रसम | Homemade Rasam Powder Recipe | Chef Sanjyot Keer', crop: { x: 48, y: 35, z: 1.18 } },
  'pesto-pasta': { videoId: '-WXdkJEJ4kE', title: 'Pesto Pasta | How to boil Pasta |  पेस्तो पास्ता | Chef Sanjyot Keer', crop: { x: 72, y: 35, z: 1.18 } },
  'poha': { videoId: 'H4Iwwxs6evw', title: 'Kande Pohe Recipe | कांदे पोहे | Chef Sanjyot Keer', crop: { x: 35, y: 75, z: 1.3 } },
  'quesadillas': { videoId: '7RntUF6ZbyA', title: 'Cheesy Veg Quesadilla recipe by Chef Sanjyot Keer', crop: { x: 30, y: 95, z: 1.6 } },
  'rajma': { videoId: 'ROTwTz7Vm88', title: 'Authentic Punjabi Rajma Recipe | Punjabi Style Rajma | Chef Sanjyot Keer', crop: { x: 40, y: 75, z: 1.45 } },
  'rava-upma': { videoId: 'CTEs7hS99Ws', title: 'Upma Recipe | उपमा | Chef Sanjyot Keer', crop: { x: 40, y: 60, z: 1.18 } },
  'regular-dosa': { videoId: '1dCguTWLiJ4', title: 'Perfect Dosa Recipe | Dosa Tawa Seasoning Tips, Dosa Atta | घर पर बनाइये परफेक्ट दोसा | Sanjyot Keer', crop: { x: 55, y: 35, z: 1.18 } },
  'rice-kheer': { videoId: '9jTkpeXLm8E', title: 'Quick Pressure Cooker KHEER Recipe with JAGGERY PUDA (Malpua) | पंजाबी खीर पुडे़ | Sanjyot Keer', crop: { x: 48, y: 30, z: 1.18 } },
  'roasted-tomato-pasta': { videoId: 'MIl1KsipRic', title: 'PASTA IN ROASTED TOMATO SAUCE | EASY Orange Sauce Recipe! रोस्टेड टमॅटो सॉस पास्ता | Sanjyot Keer', crop: { x: 45, y: 40, z: 1.18 } },
  'sabudana-khichdi': { videoId: '9zSoII4rYS0', title: 'Sabudana Khichdi Recipe | साबूदाना खिचड़ी बनाने का आसान तरीका | Chef Sanjyot Keer', crop: { x: 45, y: 30, z: 1.18 } },
  'sambar': { videoId: 'peF9ha21rP4', title: 'Hotel Sambar Secret Recipe | Easy Sambar for Idli Dosa | होटल सांबार की विधि | Chef Sanjyot Keer', crop: { x: 50, y: 30, z: 1.18 } },
  'samosa': { videoId: '_eEgrPnqTPQ', title: 'Khasta Samosa Recipe with imli Aur pyaaz ki chutney | Chef Sanjyot Keer', crop: { x: 35, y: 55, z: 1.18 } },
  'shakshuka': { videoId: '4_NjuSgOV6Y', title: 'Indian Egg Shakshuka | QUICK & EASY Breakfast Recipe | नाश्ते वाला आसान अंडा मसाला | Sanjyot Keer', crop: { x: 40, y: 25, z: 1.3 } },
  'shaved-paneer-sandwich': { videoId: '9LOKBZ7X-DM', title: 'Paneer Club Sandwich | पनीर क्लब सैंडविच | Chef Sanjyot Keer', crop: { x: 62, y: 60, z: 1.18 } },
  'shrikhand': { videoId: 'bmCh2VN9x9c', title: 'Amrakhand Recipe | Mango Shrikhand Recipe | आमराखंड बनाने का आसान तरीका | Chef Sanjyot Keer', crop: { x: 55, y: 30, z: 1.18 } },
  'soba-noodle-salad': { videoId: 'ZpbPrBV3o9I', title: 'Asian Noodle Salad recipe by Chef Sanjyot Keer', crop: { x: 55, y: 0, z: 1.6 } },
  'sweet-potato-fries': { videoId: '42ySS8yd7QU', title: 'Sweet Potato Fries Recipe | Perfect Fries Tips | शकरकंद के कुरकुरे फ्राइज | Chef Sanjyot Keer', crop: { x: 55, y: 30, z: 1.18 } },
  'tender-coconut-pulao': { videoId: 'Go5wTznxK1M', title: 'Tender Coconut Pulao Recipe | UNIQUE & EASY Veg Pulao | नारियल की मलाई का पुलाओ | Chef Sanjyot Keer', crop: { x: 42, y: 45, z: 1.18 } },
  'thai-green-curry': { videoId: '-zeV6vSS0mk', title: 'Veg Green Thai Curry | Home-made Thai Curry Paste | वेज ग्रीन थाई करी | Chef Sanjyot Keer', crop: { x: 45, y: 25, z: 1.18 } },
  'veg-crispy-honey-chilli-noodles': { videoId: '5AvVhZo98Tc', title: 'Veg Crispy Honey Chilli Noodles Recipe | SWEET & SOUR Gravy! क्रिस्पी हनी चिली नूडल्स | Sanjyot Keer', crop: { x: 38, y: 40, z: 1.3 } },
  'vegetable-biryani': { videoId: 'eKVFofyojmQ', title: 'BEST VEG Dum Biryani Recipe | Easy Tips & Tricks | आसान वेज दम बिरयानी | Chef Sanjyot Keer', crop: { x: 72, y: 80, z: 1.3 } },
  'vegetable-dumplings': { videoId: 'pXyX4K1xYzU', title: 'Veg Wontons - 2 ways | Crispy Fried, Steamed with Chilli Oil | वेग वॉन्टन की रेसिपी | Sanjyot Keer', crop: { x: 38, y: 35, z: 1.18 } },
  'vegetable-pad-thai': { videoId: 'EJHOHkus_K0', title: 'Quickie Pad Thai by Chef Sanjyot Keer #SavourTheFlavour', crop: { x: 76, y: 80, z: 1.35 } },
  'vegetable-pakora': { videoId: 'mcSX6FO8IBo', title: 'Oil Free Pakora with Red Garlic Chutney Recipe | ऑइल फ्री पकोड़ा | Chef Sanjyot Keer', crop: { x: 60, y: 80, z: 1.3 } },
  'vegetable-pulao': { videoId: 'nPi2GD2SqfQ', title: 'Veg Pulao Recipe | Easy One Pot Pulao Recipe | वेज पुलाओ बनाने का तरीका | Chef Sanjyot Keer', crop: { x: 42, y: 35, z: 1.18 } },
  'vegetable-tom-kha-soup': { videoId: 'Derx_3C7fsc', title: 'VEGETABLE & PANEER Tom Kha Soup | THAI CURRY Style Recipe | थाई करी जैसा आसान वेज सूप | Sanjyot Keer', crop: { x: 42, y: 85, z: 1.35 } },
};
