-- ============================================================================
-- Feature 9: Smart Travel Phrasebook Starter Seed Data (Idempotent)
-- IMPORTANT TRANSLATION QUALITY NOTICE:
-- All starter translations below are intentionally marked:
--   translation_source = 'curated_seed'
--   review_status      = 'unverified'
--   reviewed_by        = NULL
--   last_reviewed_at   = NULL
-- Never fabricate human verification status. Critical medical, allergy, and
-- emergency phrases must undergo explicit native-speaker review before being
-- marked 'reviewed'.
-- ============================================================================

INSERT INTO public.languages (
  code, name, native_name, speech_lang, direction, region_note, popular_destinations, sort_order
)
VALUES
  (
    'ja', 'Japanese', '日本語', 'ja-JP', 'ltr',
    'Polite form (desu/masu) is safest with strangers, staff, and medical personnel.',
    ARRAY['Japan', 'Tokyo', 'Kyoto', 'Osaka', 'Sapporo', 'Fukuoka'],
    1
  ),
  (
    'es', 'Spanish', 'Español', 'es-ES', 'ltr',
    'Widely understood across Spain and Latin America; regional terms vary.',
    ARRAY['Spain', 'Madrid', 'Barcelona', 'Mexico', 'Colombia', 'Argentina', 'Peru'],
    2
  ),
  (
    'fr', 'French', 'Français', 'fr-FR', 'ltr',
    'Opening any conversation with "Bonjour" is an important local courtesy.',
    ARRAY['France', 'Paris', 'Lyon', 'Nice', 'Belgium', 'Quebec', 'Switzerland'],
    3
  ),
  (
    'hi', 'Hindi', 'हिन्दी', 'hi-IN', 'ltr',
    'Uses the respectful "aap" register appropriate for travelers speaking with locals.',
    ARRAY['India', 'Delhi', 'Jaipur', 'Agra', 'Mumbai', 'Varanasi', 'Rishikesh'],
    4
  )
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  native_name = EXCLUDED.native_name,
  speech_lang = EXCLUDED.speech_lang,
  direction = EXCLUDED.direction,
  region_note = EXCLUDED.region_note,
  popular_destinations = EXCLUDED.popular_destinations,
  sort_order = EXCLUDED.sort_order;

-- ----------------------------------------------------------------------------
-- Canonical English phrases across all 9 categories, 6 emergency types,
-- allergy/medical communication, and context-aware travel tags.
-- ----------------------------------------------------------------------------
INSERT INTO public.phrases (
  category, english_text, context_tags, severity, emergency_type, is_allergy_related, formality, notes
)
VALUES
  -- Greetings
  ('greetings', 'Hello, nice to meet you', ARRAY['hotel', 'general'], 'normal', NULL, FALSE, 'polite', 'Standard friendly greeting.'),
  ('greetings', 'Excuse me / Pardon me', ARRAY['public_transport', 'restaurant', 'market'], 'normal', NULL, FALSE, 'polite', 'Useful for getting attention politely.'),
  ('greetings', 'Thank you very much', ARRAY['hotel', 'restaurant', 'shopping'], 'normal', NULL, FALSE, 'polite', 'General expression of gratitude.'),

  -- General Conversation
  ('general', 'Do you speak English?', ARRAY['airport', 'hotel', 'hospital', 'public_transport'], 'normal', NULL, FALSE, 'polite', 'Ask before switching to English.'),
  ('general', 'Please speak more slowly', ARRAY['airport', 'public_transport', 'market', 'hospital'], 'normal', NULL, FALSE, 'polite', 'Helps clarify directions or instructions.'),

  -- Food (including allergies & dietary restrictions)
  ('food', 'A table for two, please', ARRAY['restaurant'], 'normal', NULL, FALSE, 'polite', 'Adjust the number as needed.'),
  ('food', 'May I have the bill, please?', ARRAY['restaurant'], 'normal', NULL, FALSE, 'polite', 'Ask politely when ready to pay.'),
  ('food', 'I have a severe food allergy', ARRAY['restaurant', 'hospital'], 'critical', 'medical', TRUE, 'polite', 'Always pair with the specific allergen card or photo.'),
  ('food', 'Does this dish contain peanuts or tree nuts?', ARRAY['restaurant'], 'critical', NULL, TRUE, 'polite', 'Requires human review before medical reliance.'),
  ('food', 'I am vegetarian and do not eat meat or fish', ARRAY['restaurant'], 'important', NULL, TRUE, 'polite', 'Clarify broth/stock ingredients where relevant.'),

  -- Transport
  ('transport', 'Please use the meter', ARRAY['airport', 'public_transport'], 'important', NULL, FALSE, 'polite', 'Confirm before a taxi ride begins.'),
  ('transport', 'Where is the airport train / bus?', ARRAY['airport', 'public_transport'], 'normal', NULL, FALSE, 'polite', 'Useful when exiting arrivals.'),

  -- Accommodation
  ('accommodation', 'I have a reservation under my name', ARRAY['hotel'], 'normal', NULL, FALSE, 'polite', 'Have booking confirmation or ID ready.'),
  ('accommodation', 'Could you store my luggage until check-in?', ARRAY['hotel'], 'normal', NULL, FALSE, 'polite', 'Common request on early arrivals.'),

  -- Shopping
  ('shopping', 'How much does this cost?', ARRAY['market', 'shopping'], 'normal', NULL, FALSE, 'polite', 'Verify whether taxes or fees are included.'),
  ('shopping', 'Can I pay by credit card?', ARRAY['restaurant', 'market', 'hotel', 'shopping'], 'normal', NULL, FALSE, 'polite', 'Many small stalls remain cash-only.'),

  -- Directions
  ('directions', 'Where is the nearest subway or train station?', ARRAY['public_transport', 'hotel'], 'normal', NULL, FALSE, 'polite', 'Helpful when navigating on foot.'),
  ('directions', 'Please show me on this map', ARRAY['airport', 'public_transport', 'hotel'], 'normal', NULL, FALSE, 'polite', 'Pair with an offline map if possible.'),

  -- Medical
  ('medical', 'I need a doctor right away', ARRAY['hospital', 'hotel'], 'critical', 'medical', FALSE, 'polite', 'Use in urgent medical situations.'),
  ('medical', 'I need to go to a pharmacy for medicine', ARRAY['hospital', 'hotel'], 'important', NULL, FALSE, 'polite', 'Carry generic names of regular prescriptions.'),
  ('medical', 'I am allergic to penicillin', ARRAY['hospital'], 'critical', 'medical', TRUE, 'polite', 'Show alongside written medical ID card.'),

  -- Emergency (covering all 6 required emergency types)
  ('emergency', 'Please help me! Call an ambulance', ARRAY['hospital', 'public_transport', 'hotel'], 'critical', 'medical', FALSE, 'polite', 'Know the local emergency number for your destination.'),
  ('emergency', 'There has been an accident; people need help', ARRAY['public_transport', 'airport'], 'critical', 'accident', FALSE, 'polite', 'Share exact location landmark or street name.'),
  ('emergency', 'I lost my passport and need to report it', ARRAY['airport', 'hotel'], 'critical', 'lost_passport', FALSE, 'polite', 'Request a written police report for your embassy.'),
  ('emergency', 'Please call the police immediately', ARRAY['public_transport', 'hotel', 'market'], 'critical', 'police', FALSE, 'polite', 'Show directly via Show-to-Local mode if stressed.'),
  ('emergency', 'My bag and belongings were stolen or lost', ARRAY['airport', 'public_transport', 'hotel'], 'critical', 'lost_belongings', FALSE, 'polite', 'Obtain an official report for travel insurance claims.'),
  ('emergency', 'I need safe emergency accommodation for tonight', ARRAY['hotel', 'airport'], 'critical', 'emergency_accommodation', FALSE, 'polite', 'Useful during severe disruptions or cancellations.')
ON CONFLICT (category, english_text) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Helper insert for translations (honestly unverified starter entries)
-- ----------------------------------------------------------------------------
WITH seed_rows (category, english_text, language_code, translated_text, transliteration, usage_note) AS (
  VALUES
    -- Japanese (ja)
    ('greetings', 'Hello, nice to meet you', 'ja', 'こんにちは、はじめまして', 'kon-ni-chi-wa, ha-ji-me-ma-shi-te', 'Polite first meeting greeting.'),
    ('greetings', 'Excuse me / Pardon me', 'ja', 'すみません', 'su-mi-ma-sen', 'Versatile phrase to get staff attention or apologize lightly.'),
    ('greetings', 'Thank you very much', 'ja', 'ありがとうございます', 'a-ri-ga-tō go-zai-ma-su', 'Polite standard gratitude.'),
    ('general', 'Do you speak English?', 'ja', '英語を話せますか？', 'ei-go o ha-na-se-ma-su ka?', 'Lead with sumimasen for courtesy.'),
    ('general', 'Please speak more slowly', 'ja', 'もう少しゆっくり話してください', 'mō su-ko-shi yuk-ku-ri ha-na-shi-te ku-da-sai', 'Polite request to slow speech.'),
    ('food', 'A table for two, please', 'ja', '二人です。席はありますか？', 'fu-ta-ri de-su. se-ki wa a-ri-ma-su ka?', 'Hold up two fingers if noisy.'),
    ('food', 'May I have the bill, please?', 'ja', 'お会計お願いします', 'o-kai-kei o-ne-gai shi-ma-su', 'Many venues take payment at the front register.'),
    ('food', 'I have a severe food allergy', 'ja', '重い食物アレルギーがあります', 'o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su', 'CRITICAL: unverified starter phrase — review before medical reliance.'),
    ('food', 'Does this dish contain peanuts or tree nuts?', 'ja', 'この料理にピーナッツやナッツ類は入っていますか？', 'ko-no ryō-ri ni pī-nat-tsu ya nat-tsu-rui wa hait-te i-ma-su ka?', 'Check broth and garnish oils as well.'),
    ('food', 'I am vegetarian and do not eat meat or fish', 'ja', 'ベジタリアンなので、肉と魚は食べられません', 'be-ji-ta-ri-an na-no-de, ni-ku to sa-ka-na wa ta-be-ra-re-ma-sen', 'Mention dashi fish stock if strict.'),
    ('transport', 'Please use the meter', 'ja', 'メーターを使ってください', 'mē-tā o tsu-kat-te ku-da-sai', 'Most Japanese taxis run meters automatically.'),
    ('transport', 'Where is the airport train / bus?', 'ja', '空港行きの電車やバスはどこですか？', 'kū-kō yu-ki no den-sha ya ba-su wa do-ko de-su ka?', 'Useful around major rail hubs.'),
    ('accommodation', 'I have a reservation under my name', 'ja', '予約しています', 'yo-ya-ku shi-te i-ma-su', 'Present passport and booking code.'),
    ('accommodation', 'Could you store my luggage until check-in?', 'ja', 'チェックインまで荷物を預かっていただけますか？', 'chek-ku-in ma-de ni-mo-tsu o a-zu-kat-te i-ta-da-ke-ma-su ka?', 'Widely accommodated at hotel desks.'),
    ('shopping', 'How much does this cost?', 'ja', 'これはいくらですか？', 'ko-re wa i-ku-ra de-su ka?', 'Prices may be listed tax-excluded or tax-included.'),
    ('shopping', 'Can I pay by credit card?', 'ja', 'クレジットカードは使えますか？', 'ku-re-jit-to kā-do wa tsu-ka-e-ma-su ka?', 'Carry yen cash for smaller shops.'),
    ('directions', 'Where is the nearest subway or train station?', 'ja', '一番近い駅はどこですか？', 'i-chi-ban chi-kai e-ki wa do-ko de-su ka?', 'Works for JR and metro stations.'),
    ('directions', 'Please show me on this map', 'ja', 'この地図で教えてください', 'ko-no chi-zu de o-shi-e-te ku-da-sai', 'Helpful with offline map screenshots.'),
    ('medical', 'I need a doctor right away', 'ja', '今すぐ医者が必要です', 'i-ma su-gu i-sha ga hi-tsu-yō de-su', 'Japan medical emergency: 119.'),
    ('medical', 'I need to go to a pharmacy for medicine', 'ja', '薬局で薬を買いたいです', 'yak-kyo-ku de ku-su-ri o kai-tai de-su', 'Bring original packaging if possible.'),
    ('medical', 'I am allergic to penicillin', 'ja', 'ペニシリンにアレルギーがあります', 'pe-ni-shi-rin ni a-re-ru-gī ga a-ri-ma-su', 'CRITICAL: verify with medical interpreter when possible.'),
    ('emergency', 'Please help me! Call an ambulance', 'ja', '助けてください！救急車を呼んでください', 'ta-su-ke-te ku-da-sai! kyū-kyū-sha o yon-de ku-da-sai', 'Japan ambulance: 119.'),
    ('emergency', 'There has been an accident; people need help', 'ja', '事故がありました。助けが必要です', 'ji-ko ga a-ri-ma-shi-ta. ta-su-ke ga hi-tsu-yō de-su', 'Police: 110, Ambulance/Fire: 119.'),
    ('emergency', 'I lost my passport and need to report it', 'ja', 'パスポートをなくしたので届け出たいです', 'pa-su-pō-to o na-ku-shi-ta no-de to-do-ke-de-tai de-su', 'Visit nearest Koban (police box).'),
    ('emergency', 'Please call the police immediately', 'ja', 'すぐに警察を呼んでください', 'su-gu ni kei-sa-tsu o yon-de ku-da-sai', 'Japan police: 110.'),
    ('emergency', 'My bag and belongings were stolen or lost', 'ja', 'カバンと持ち物を盗まれたかなくしました', 'ka-ban to mo-chi-mo-no o nu-su-ma-re-ta ka na-ku-shi-ma-shi-ta', 'Ask for a lost/theft report slip.'),
    ('emergency', 'I need safe emergency accommodation for tonight', 'ja', '今夜泊まれる安全な宿が必要です', 'kon-ya to-ma-re-ru an-zen na ya-do ga hi-tsu-yō de-su', 'Use Show-to-Local mode at station info desks.'),

    -- Spanish (es)
    ('greetings', 'Hello, nice to meet you', 'es', 'Hola, mucho gusto', 'o-la, mu-cho gus-to', 'Friendly everyday greeting.'),
    ('greetings', 'Excuse me / Pardon me', 'es', 'Disculpe / Perdone', 'dis-kul-pe / per-do-ne', 'Polite way to get attention.'),
    ('greetings', 'Thank you very much', 'es', 'Muchas gracias', 'mu-chas gra-syas', 'Understood everywhere.'),
    ('general', 'Do you speak English?', 'es', '¿Habla inglés?', 'a-bla in-gles?', 'Formal polite form.'),
    ('general', 'Please speak more slowly', 'es', 'Por favor, hable más despacio', 'por fa-vor, a-ble mas des-pa-syo', 'Useful for directions and prices.'),
    ('food', 'A table for two, please', 'es', 'Una mesa para dos, por favor', 'u-na me-sa pa-ra dos, por fa-vor', 'Standard restaurant request.'),
    ('food', 'May I have the bill, please?', 'es', 'La cuenta, por favor', 'la kwen-ta, por fa-vor', 'Usually brought on request.'),
    ('food', 'I have a severe food allergy', 'es', 'Tengo una alergia alimentaria grave', 'ten-go u-na a-ler-hya a-li-men-ta-rya gra-ve', 'CRITICAL: confirm exact allergens with staff.'),
    ('food', 'Does this dish contain peanuts or tree nuts?', 'es', '¿Este plato contiene cacahuetes o frutos secos?', 'es-te pla-to kon-tye-ne ka-ka-we-tes o fru-tos se-kos?', 'In Mexico "maní/cacahuate" is commonly used.'),
    ('food', 'I am vegetarian and do not eat meat or fish', 'es', 'Soy vegetariano/a y no como carne ni pescado', 'soy ve-he-ta-rya-no/a y no ko-mo kar-ne ni pes-ka-do', 'Use -o (male) or -a (female).'),
    ('transport', 'Please use the meter', 'es', 'Por favor, ponga el taxímetro', 'por fa-vor, pon-ga el tak-sī-me-tro', 'Ask before starting the ride.'),
    ('transport', 'Where is the airport train / bus?', 'es', '¿Dónde está el tren o autobús al aeropuerto?', 'don-de es-ta el tren o au-to-bus al a-e-ro-pwer-to?', 'Regional alternatives: colectivo, camión.'),
    ('accommodation', 'I have a reservation under my name', 'es', 'Tengo una reserva a mi nombre', 'ten-go u-na re-ser-va a mi nom-bre', 'Keep passport or booking code handy.'),
    ('accommodation', 'Could you store my luggage until check-in?', 'es', '¿Pueden guardar mi equipaje hasta el check-in?', 'pwe-den gwar-dar mi e-ki-pa-he as-ta el chek-in?', 'Useful for early arrival days.'),
    ('shopping', 'How much does this cost?', 'es', '¿Cuánto cuesta esto?', 'kwan-to kwes-ta es-to?', 'Ask if tax (IVA) is included.'),
    ('shopping', 'Can I pay by credit card?', 'es', '¿Puedo pagar con tarjeta?', 'pwe-do pa-gar kon tar-he-ta?', 'Confirm minimum card spend if any.'),
    ('directions', 'Where is the nearest subway or train station?', 'es', '¿Dónde está la estación de metro o tren más cercana?', 'don-de es-ta la es-ta-syon de me-tro o tren mas ser-ka-na?', 'Clear universal wording.'),
    ('directions', 'Please show me on this map', 'es', 'Por favor, indíqueme en este mapa', 'por fa-vor, in-dī-ke-me en es-te ma-pa', 'Polite formal phrasing.'),
    ('medical', 'I need a doctor right away', 'es', 'Necesito un médico de inmediato', 'ne-se-si-to un me-di-ko de in-me-dya-to', 'Spain/EU emergency: 112; many LatAm countries: 911.'),
    ('medical', 'I need to go to a pharmacy for medicine', 'es', 'Necesito ir a una farmacia para comprar medicina', 'ne-se-si-to ir a u-na far-ma-sya pa-ra kom-prar me-di-si-na', 'Ask for farmacia de guardia for 24-hour locations.'),
    ('medical', 'I am allergic to penicillin', 'es', 'Soy alérgico/a a la penicilina', 'soy a-ler-hi-ko/a a la pe-ni-si-li-na', 'CRITICAL: verify with a medical professional.'),
    ('emergency', 'Please help me! Call an ambulance', 'es', '¡Ayúdeme, por favor! Llame a una ambulancia', 'a-yu-de-me, por fa-vor! ya-me a u-na am-bu-lan-sya', 'Show full screen if needed.'),
    ('emergency', 'There has been an accident; people need help', 'es', 'Ha habido un accidente; hay personas que necesitan ayuda', 'a a-bi-do un ak-si-den-te; ai per-so-nas ke ne-se-si-tan a-yu-da', 'Provide nearby street or landmark.'),
    ('emergency', 'I lost my passport and need to report it', 'es', 'Perdí mi pasaporte y necesito denunciarlo', 'per-dī mi pa-sa-por-te y ne-se-si-to de-nun-syar-lo', 'Keep copy of police report (denuncia).'),
    ('emergency', 'Please call the police immediately', 'es', 'Llame a la policía inmediatamente, por favor', 'ya-me a la po-li-sī-a in-me-dya-ta-men-te, por fa-vor', 'Clear urgent phrasing.'),
    ('emergency', 'My bag and belongings were stolen or lost', 'es', 'Me robaron o perdí mi bolso y pertenencias', 'me ro-ba-ron o per-dī mi bol-so y per-te-nen-syas', 'Useful at police desks or transit offices.'),
    ('emergency', 'I need safe emergency accommodation for tonight', 'es', 'Necesito alojamiento seguro de emergencia para esta noche', 'ne-se-si-to a-lo-ha-myen-to se-gu-ro de e-mer-hen-sya pa-ra es-ta no-che', 'Useful during disruptions or late emergencies.'),

    -- French (fr)
    ('greetings', 'Hello, nice to meet you', 'fr', 'Bonjour, enchanté(e)', 'bon-zhoor, ahn-shahn-tay', 'Always start interactions with Bonjour.'),
    ('greetings', 'Excuse me / Pardon me', 'fr', 'Excusez-moi', 'eks-kew-zay mwah', 'Polite formal phrasing.'),
    ('greetings', 'Thank you very much', 'fr', 'Merci beaucoup', 'mair-see boh-koo', 'Standard polite gratitude.'),
    ('general', 'Do you speak English?', 'fr', 'Parlez-vous anglais ?', 'par-lay voo ahn-glay?', 'Polite opening question.'),
    ('general', 'Please speak more slowly', 'fr', 'Parlez plus lentement, s’il vous plaît', 'par-lay plew lahnt-mahn, seel voo play', 'Helpful in transit and shops.'),
    ('food', 'A table for two, please', 'fr', 'Une table pour deux, s’il vous plaît', 'ewn tah-bluh poor duh, seel voo play', 'Wait to be seated unless sign indicates otherwise.'),
    ('food', 'May I have the bill, please?', 'fr', 'L’addition, s’il vous plaît', 'lah-dee-syohn, seel voo play', 'Service charge is usually included.'),
    ('food', 'I have a severe food allergy', 'fr', 'J’ai une allergie alimentaire grave', 'zhay ewn ah-lair-zhee ah-lee-mahn-tair grahv', 'CRITICAL: confirm allergens directly.'),
    ('food', 'Does this dish contain peanuts or tree nuts?', 'fr', 'Ce plat contient-il des arachides ou des fruits à coque ?', 'suh plah kohn-tyen-teel day ah-rah-sheed oo day frwee ah kohk?', 'Standard allergen terminology in France.'),
    ('food', 'I am vegetarian and do not eat meat or fish', 'fr', 'Je suis végétarien(ne) et je ne mange ni viande ni poisson', 'zhuh swee vay-zhay-tah-ryen ay zhuh nuh mahnzh nee vyahnd nee pwah-sohn', 'Verify sauces and stocks.'),
    ('transport', 'Please use the meter', 'fr', 'Veuillez utiliser le compteur, s’il vous plaît', 'vuh-yay ew-tee-lee-zay luh kohm-tur, seel voo play', 'Official Parisian airport rides also have fixed rates.'),
    ('transport', 'Where is the airport train / bus?', 'fr', 'Où est le train ou le bus pour l’aéroport ?', 'oo ay luh tran oo luh bews poor lah-ay-roh-por?', 'Works across major stations.'),
    ('accommodation', 'I have a reservation under my name', 'fr', 'J’ai une réservation à mon nom', 'zhay ewn ray-zair-vah-syohn ah mohn nohm', 'Have ID ready for check-in.'),
    ('accommodation', 'Could you store my luggage until check-in?', 'fr', 'Pouvez-vous garder mes bagages jusqu’à l’enregistrement ?', 'poo-vay voo gar-day may bah-gahzh zhews-kah lahn-ruh-zhees-truh-mahn?', 'Ask for luggage ticket.'),
    ('shopping', 'How much does this cost?', 'fr', 'Combien ça coûte ?', 'kohm-byen sah koot?', 'Polite everyday phrasing.'),
    ('shopping', 'Can I pay by credit card?', 'fr', 'Puis-je payer par carte bancaire ?', 'pweezh pay-yay par kart bahn-kair?', 'Contactless is widely accepted.'),
    ('directions', 'Where is the nearest subway or train station?', 'fr', 'Où est la station de métro ou la gare la plus proche ?', 'oo ay lah stah-syohn duh may-troh oo lah gar lah plew prohsh?', 'Gare = rail station; métro = subway.'),
    ('directions', 'Please show me on this map', 'fr', 'Pouvez-vous me montrer sur cette carte ?', 'poo-vay voo muh mohn-tray sewr set kart?', 'Polite direction helper.'),
    ('medical', 'I need a doctor right away', 'fr', 'J’ai besoin d’un médecin immédiatement', 'zhay buh-zwan duhn mayd-san ee-may-dyat-mahn', 'EU emergency: 112; SAMU: 15.'),
    ('medical', 'I need to go to a pharmacy for medicine', 'fr', 'Je dois aller à la pharmacie pour des médicaments', 'zhuh dwah ah-lay ah lah far-mah-see poor day may-dee-kah-mahn', 'Green cross sign marks pharmacies.'),
    ('medical', 'I am allergic to penicillin', 'fr', 'Je suis allergique à la pénicilline', 'zhuh swee ah-lair-zheek ah lah pay-nee-see-leen', 'CRITICAL: confirm with doctor.'),
    ('emergency', 'Please help me! Call an ambulance', 'fr', 'À l’aide ! Appelez une ambulance, s’il vous plaît', 'ah lehd! ah-play ewn ahm-bew-lahns, seel voo play', 'SAMU medical line: 15; EU: 112.'),
    ('emergency', 'There has been an accident; people need help', 'fr', 'Il y a eu un accident ; des personnes ont besoin d’aide', 'eel yah ew uhn ahk-see-dahn; day pair-sohn ohn buh-zwan dehd', 'Share street or station name.'),
    ('emergency', 'I lost my passport and need to report it', 'fr', 'J’ai perdu mon passeport et je dois le déclarer', 'zhay pair-dew mohn pas-por ay zhuh dwah luh day-klah-ray', 'Visit local commissariat (police station).'),
    ('emergency', 'Please call the police immediately', 'fr', 'Appelez la police immédiatement, s’il vous plaît', 'ah-play lah poh-lees ee-may-dyat-mahn, seel voo play', 'Police: 17; EU: 112.'),
    ('emergency', 'My bag and belongings were stolen or lost', 'fr', 'On m’a volé ou j’ai perdu mon sac et mes affaires', 'ohn mah voh-lay oo zhay pair-dew mohn sahk ay may ah-fair', 'Keep written plainte for insurance.'),
    ('emergency', 'I need safe emergency accommodation for tonight', 'fr', 'J’ai besoin d’un hébergement sûr d’urgence pour ce soir', 'zhay buh-zwan duhn ay-bairzh-mahn sewr dewr-zhahns poor suh swar', 'Useful during urgent disruptions.'),

    -- Hindi (hi)
    ('greetings', 'Hello, nice to meet you', 'hi', 'नमस्ते, आपसे मिलकर अच्छा लगा', 'na-mas-tay, aap-say mil-kar ach-chhaa la-gaa', 'Respectful greeting for all ages.'),
    ('greetings', 'Excuse me / Pardon me', 'hi', 'माफ़ कीजिए', 'maaf kee-ji-ye', 'Polite way to get attention or apologize.'),
    ('greetings', 'Thank you very much', 'hi', 'बहुत धन्यवाद', 'ba-hut dhan-ya-vaad', 'Shukriya is also widely understood.'),
    ('general', 'Do you speak English?', 'hi', 'क्या आप अंग्रेज़ी बोलते हैं?', 'kyaa aap an-gray-zee bol-tay hain?', 'Respectful phrasing using aap.'),
    ('general', 'Please speak more slowly', 'hi', 'कृपया धीरे बोलिए', 'kri-pa-yaa dhee-ray bo-li-ye', 'Useful in busy markets or stations.'),
    ('food', 'A table for two, please', 'hi', 'कृपया दो लोगों के लिए टेबल दीजिए', 'kri-pa-yaa do lo-gon kay li-ye tay-bal dee-ji-ye', 'Change "do" (two) as needed.'),
    ('food', 'May I have the bill, please?', 'hi', 'कृपया बिल ला दीजिए', 'kri-pa-yaa bil laa dee-ji-ye', 'Standard restaurant phrasing.'),
    ('food', 'I have a severe food allergy', 'hi', 'मुझे गंभीर फूड एलर्जी है', 'mu-jhay gam-bheer food a-ler-jee hai', 'CRITICAL: specify exact allergen clearly.'),
    ('food', 'Does this dish contain peanuts or tree nuts?', 'hi', 'क्या इसमें मूंगफली या सूखे मेवे हैं?', 'kyaa is-may moong-pha-lee yaa soo-khay may-vay hain?', 'Important for curries and gravies.'),
    ('food', 'I am vegetarian and do not eat meat or fish', 'hi', 'मैं शाकाहारी हूँ और मांस या मछली नहीं खाता/खाती', 'main shaa-kaa-haa-ree hoon aur maans yaa machh-lee na-heen khaa-taa/khaa-tee', 'Use khaa-taa (male) or khaa-tee (female).'),
    ('transport', 'Please use the meter', 'hi', 'कृपया मीटर से चलिए', 'kri-pa-yaa mee-tar say cha-li-ye', 'Useful for autos and taxis.'),
    ('transport', 'Where is the airport train / bus?', 'hi', 'एयरपोर्ट जाने वाली ट्रेन या बस कहाँ है?', 'air-port jaa-nay waa-lee train yaa bus ka-haan hai?', 'Clear everyday phrasing.'),
    ('accommodation', 'I have a reservation under my name', 'hi', 'मेरे नाम पर बुकिंग है', 'may-ray naam par bu-king hai', 'Show booking ID or photo ID.'),
    ('accommodation', 'Could you store my luggage until check-in?', 'hi', 'क्या चेक-इन तक मेरा सामान रख सकते हैं?', 'kyaa check-in tak may-raa saa-maan rakh sak-tay hain?', 'Ask for a baggage token.'),
    ('shopping', 'How much does this cost?', 'hi', 'यह कितने का है?', 'yah kit-nay kaa hai?', 'Helpful in local markets.'),
    ('shopping', 'Can I pay by credit card?', 'hi', 'क्या मैं कार्ड से भुगतान कर सकता/सकती हूँ?', 'kyaa main card say bhug-taan kar sak-taa/sak-tee hoon?', 'Many stalls accept UPI or cash.'),
    ('directions', 'Where is the nearest subway or train station?', 'hi', 'सबसे नज़दीकी मेट्रो या रेलवे स्टेशन कहाँ है?', 'sab-say naz-dee-kee metro yaa railway sta-tion ka-haan hai?', 'Widely understood across cities.'),
    ('directions', 'Please show me on this map', 'hi', 'कृपया इस नक्शे पर दिखा दीजिए', 'kri-pa-yaa is nak-shay par di-khaa dee-ji-ye', 'Great with offline map.'),
    ('medical', 'I need a doctor right away', 'hi', 'मुझे तुरंत डॉक्टर की ज़रूरत है', 'mu-jhay tu-rant doctor kee za-roo-rat hai', 'India emergency: 112; Ambulance: 108.'),
    ('medical', 'I need to go to a pharmacy for medicine', 'hi', 'मुझे दवाई के लिए मेडिकल स्टोर जाना है', 'mu-jhay da-waa-ee kay li-ye medical store jaa-naa hai', 'Chemists are often called medical stores.'),
    ('medical', 'I am allergic to penicillin', 'hi', 'मुझे पेनिसिलिन से एलर्जी है', 'mu-jhay pe-ni-ci-llin say a-ler-jee hai', 'CRITICAL: confirm with doctor.'),
    ('emergency', 'Please help me! Call an ambulance', 'hi', 'कृपया मदद कीजिए! एम्बुलेंस बुलाइए', 'kri-pa-yaa ma-dad kee-ji-ye! ambulance bu-laa-i-ye', 'India emergency: 112 / Ambulance: 108.'),
    ('emergency', 'There has been an accident; people need help', 'hi', 'यहाँ दुर्घटना हुई है; लोगों को मदद चाहिए', 'ya-haan dur-gha-ta-naa hu-ee hai; lo-gon ko ma-dad chaa-hi-ye', 'Provide landmark immediately.'),
    ('emergency', 'I lost my passport and need to report it', 'hi', 'मेरा पासपोर्ट खो गया है, रिपोर्ट लिखवानी है', 'may-raa pass-port kho ga-yaa hai, report likh-waa-nee hai', 'File FIR/lost report at nearest police station.'),
    ('emergency', 'Please call the police immediately', 'hi', 'कृपया तुरंत पुलिस को बुलाइए', 'kri-pa-yaa tu-rant pu-lis ko bu-laa-i-ye', 'India police: 100 / Emergency: 112.'),
    ('emergency', 'My bag and belongings were stolen or lost', 'hi', 'मेरा बैग और सामान चोरी हो गया या खो गया है', 'may-raa bag aur saa-maan cho-ree ho ga-yaa yaa kho ga-yaa hai', 'Keep copy of written report.'),
    ('emergency', 'I need safe emergency accommodation for tonight', 'hi', 'मुझे आज रात के लिए सुरक्षित जगह चाहिए', 'mu-jhay aaj raat kay li-ye su-rak-shit ja-gah chaa-hi-ye', 'Ask at official tourist help desk or station.')
)
INSERT INTO public.phrase_translations (
  phrase_id,
  language_code,
  translated_text,
  transliteration,
  usage_note,
  translation_source,
  review_status,
  reviewed_by,
  last_reviewed_at
)
SELECT
  p.id,
  s.language_code,
  s.translated_text,
  s.transliteration,
  s.usage_note,
  'curated_seed',
  'unverified',
  NULL,
  NULL
FROM seed_rows s
JOIN public.phrases p
  ON p.category = s.category
 AND p.english_text = s.english_text
ON CONFLICT (phrase_id, language_code) DO UPDATE SET
  translated_text = EXCLUDED.translated_text,
  transliteration = EXCLUDED.transliteration,
  usage_note = EXCLUDED.usage_note
WHERE public.phrase_translations.review_status <> 'reviewed';
